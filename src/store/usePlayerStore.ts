import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ACHIEVEMENTS, DAILY_MISSIONS } from '../assets/missions';
import { SHIPS } from '../assets/ships';
import { apiClient, isBackendConfigured } from '../services/api';
import type {
  AbilityId,
  AchievementId,
  DailyMissionType,
  MissionProgress,
  ShipId,
  UpgradeType,
} from '../types/game';
import { UPGRADE_DEFINITIONS } from '../utils/constants';
import { calculateLevelFromXp, getUpgradeCost } from '../utils/progression';

function todayDateStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function createInitialMissions(): Record<DailyMissionType, MissionProgress> {
  const today = todayDateStr();
  return {
    destroy_20_enemies: {
      missionType: 'destroy_20_enemies',
      progress: 0,
      completed: false,
      claimed: false,
      resetDate: today,
    },
    survive_5_waves: {
      missionType: 'survive_5_waves',
      progress: 0,
      completed: false,
      claimed: false,
      resetDate: today,
    },
    destroy_3_elites: {
      missionType: 'destroy_3_elites',
      progress: 0,
      completed: false,
      claimed: false,
      resetDate: today,
    },
    collect_500_credits: {
      missionType: 'collect_500_credits',
      progress: 0,
      completed: false,
      claimed: false,
      resetDate: today,
    },
  };
}

interface PlayerState {
  username: string;
  avatar: string;
  totalXp: number;
  playerLevel: number;
  credits: number;
  unlockedShips: ShipId[];
  selectedShip: ShipId;
  selectedAbility: AbilityId;
  upgrades: Partial<Record<UpgradeType, number>>;
  missions: Record<DailyMissionType, MissionProgress>;
  unlockedAchievements: AchievementId[];
  lifetimeKills: number;
  lifetimeAsteroids: number;
  lifetimeBosses: number;
  highScore: number;
  bestWave: number;
  syncing: boolean;
  lastSyncError: string | null;

  setUsername: (username: string) => Promise<void>;
  setAvatar: (avatar: string) => Promise<void>;
  selectShip: (shipId: ShipId) => Promise<{ ok: boolean; error?: string }>;
  selectAbility: (abilityId: AbilityId) => void;
  purchaseShip: (shipId: ShipId) => Promise<{ ok: boolean; error?: string }>;
  purchaseUpgrade: (type: UpgradeType) => Promise<{ ok: boolean; error?: string }>;
  claimMission: (type: DailyMissionType) => Promise<{ ok: boolean; error?: string }>;
  applyLocalSessionRewards: (stats: {
    score: number;
    wave: number;
    enemiesDestroyed: number;
    elitesDestroyed: number;
    bossesDefeated: number;
    asteroidsDestroyed: number;
    creditsEarned: number;
    xpEarned: number;
    isTraining: boolean;
  }) => AchievementId[];
  syncFromBackend: () => Promise<void>;
  resetDailyMissionsIfNeeded: () => void;
}

export const usePlayerStore = create<PlayerState>()(
  persist(
    (set, get) => ({
      username: 'Pilot-01',
      avatar: 'astronaut',
      totalXp: 0,
      playerLevel: 1,
      credits: 450,
      unlockedShips: ['falcon'],
      selectedShip: 'falcon',
      selectedAbility: 'energy_shield',
      upgrades: {},
      missions: createInitialMissions(),
      unlockedAchievements: [],
      lifetimeKills: 0,
      lifetimeAsteroids: 0,
      lifetimeBosses: 0,
      highScore: 0,
      bestWave: 0,
      syncing: false,
      lastSyncError: null,

      resetDailyMissionsIfNeeded: () => {
        const today = todayDateStr();
        const current = get().missions;
        const first = Object.values(current)[0];
        if (!first || first.resetDate !== today) {
          set({ missions: createInitialMissions() });
        }
      },

      setUsername: async (username) => {
        const trimmed = username.trim().slice(0, 24);
        if (trimmed.length < 2) return;
        set({ username: trimmed });
        if (isBackendConfigured) {
          try {
            await apiClient.updateProfile({ username: trimmed });
          } catch {
            // Keep local change if guest or offline
          }
        }
      },

      setAvatar: async (avatar) => {
        set({ avatar });
        if (isBackendConfigured) {
          try {
            await apiClient.updateProfile({ avatar });
          } catch {
            // Ignore offline errors
          }
        }
      },

      selectShip: async (shipId) => {
        const state = get();
        if (!state.unlockedShips.includes(shipId)) {
          return { ok: false, error: 'Ship is locked.' };
        }
        const ship = SHIPS[shipId];
        set({
          selectedShip: shipId,
          selectedAbility: ship.signatureAbility,
        });
        if (isBackendConfigured) {
          try {
            await apiClient.selectShip(shipId);
          } catch {
            // Offline/guest fallback already updated
          }
        }
        return { ok: true };
      },

      selectAbility: (selectedAbility) => set({ selectedAbility }),

      purchaseShip: async (shipId) => {
        const state = get();
        const ship = SHIPS[shipId];
        if (!ship) return { ok: false, error: 'Invalid ship.' };
        if (state.unlockedShips.includes(shipId)) {
          return { ok: false, error: 'Ship already unlocked.' };
        }
        if (state.credits < ship.cost) {
          return { ok: false, error: 'Insufficient credits.' };
        }

        if (isBackendConfigured) {
          try {
            const remote = await apiClient.purchaseShip(shipId);
            set({
              credits: remote.profile.credits,
              unlockedShips: remote.ships.filter((s) => s.unlocked).map((s) => s.ship_id),
              selectedShip: shipId,
              selectedAbility: ship.signatureAbility,
            });
            return { ok: true };
          } catch (err) {
            const msg = err instanceof Error ? err.message : 'Purchase failed';
            if (!msg.includes('Unauthorized') && !msg.includes('not configured')) {
              return { ok: false, error: msg };
            }
          }
        }

        set({
          credits: Math.max(0, state.credits - ship.cost),
          unlockedShips: [...state.unlockedShips, shipId],
          selectedShip: shipId,
          selectedAbility: ship.signatureAbility,
        });
        return { ok: true };
      },

      purchaseUpgrade: async (type) => {
        const state = get();
        const def = UPGRADE_DEFINITIONS.find((u) => u.type === type);
        if (!def) return { ok: false, error: 'Unknown upgrade.' };

        const currentLevel = state.upgrades[type] ?? 0;
        if (currentLevel >= def.maxLevel) {
          return { ok: false, error: 'Upgrade already at max level.' };
        }

        const cost = getUpgradeCost(type, currentLevel);
        if (state.credits < cost) {
          return { ok: false, error: 'Insufficient credits.' };
        }

        if (isBackendConfigured) {
          try {
            const remote = await apiClient.purchaseUpgrade(type);
            const nextUpgrades: Partial<Record<UpgradeType, number>> = {};
            remote.upgrades.forEach((u) => {
              nextUpgrades[u.upgrade_type] = u.upgrade_level;
            });
            set({
              credits: remote.profile.credits,
              upgrades: nextUpgrades,
            });
            return { ok: true };
          } catch (err) {
            const msg = err instanceof Error ? err.message : 'Upgrade failed';
            if (!msg.includes('Unauthorized') && !msg.includes('not configured')) {
              return { ok: false, error: msg };
            }
          }
        }

        set({
          credits: Math.max(0, state.credits - cost),
          upgrades: {
            ...state.upgrades,
            [type]: currentLevel + 1,
          },
        });
        return { ok: true };
      },

      claimMission: async (type) => {
        const state = get();
        const mission = state.missions[type];
        const def = DAILY_MISSIONS.find((m) => m.type === type);
        if (!mission || !def) return { ok: false, error: 'Mission not found.' };
        if (!mission.completed) return { ok: false, error: 'Mission not completed yet.' };
        if (mission.claimed) return { ok: false, error: 'Reward already claimed.' };

        if (isBackendConfigured) {
          try {
            const remote = await apiClient.claimMission(type);
            set({
              credits: remote.profile.credits,
              totalXp: remote.profile.total_xp,
              playerLevel: remote.profile.player_level,
              missions: {
                ...state.missions,
                [type]: { ...mission, claimed: true },
              },
            });
            return { ok: true };
          } catch (err) {
            const msg = err instanceof Error ? err.message : 'Claim failed';
            if (!msg.includes('Unauthorized') && !msg.includes('not configured')) {
              return { ok: false, error: msg };
            }
          }
        }

        const nextXp = state.totalXp + def.rewardXp;
        const lvl = calculateLevelFromXp(nextXp).level;
        set({
          credits: state.credits + def.rewardCredits,
          totalXp: nextXp,
          playerLevel: lvl,
          missions: {
            ...state.missions,
            [type]: { ...mission, claimed: true },
          },
        });
        return { ok: true };
      },

      applyLocalSessionRewards: (stats) => {
        get().resetDailyMissionsIfNeeded();
        const state = get();
        if (stats.isTraining) {
          return [];
        }

        const nextKills = state.lifetimeKills + stats.enemiesDestroyed;
        const nextAsteroids = state.lifetimeAsteroids + stats.asteroidsDestroyed;
        const nextBosses = state.lifetimeBosses + stats.bossesDefeated;
        const nextBestWave = Math.max(state.bestWave, stats.wave);
        const nextHighScore = Math.max(state.highScore, stats.score);

        // Update daily missions
        const nextMissions = { ...state.missions };
        const addMissionProgress = (type: DailyMissionType, delta: number, absolute = false) => {
          const def = DAILY_MISSIONS.find((m) => m.type === type)!;
          const cur = nextMissions[type];
          const updatedVal = absolute ? Math.max(cur.progress, delta) : cur.progress + delta;
          const clamped = Math.min(def.target, updatedVal);
          nextMissions[type] = {
            ...cur,
            progress: clamped,
            completed: cur.completed || clamped >= def.target,
          };
        };

        addMissionProgress('destroy_20_enemies', stats.enemiesDestroyed);
        addMissionProgress('survive_5_waves', stats.wave, true);
        addMissionProgress('destroy_3_elites', stats.elitesDestroyed);
        addMissionProgress('collect_500_credits', stats.creditsEarned);

        // Check newly unlocked achievements
        const unlocked = new Set<AchievementId>(state.unlockedAchievements);
        const newlyUnlocked: AchievementId[] = [];
        const checkAch = (id: AchievementId, cond: boolean) => {
          if (cond && !unlocked.has(id)) {
            unlocked.add(id);
            newlyUnlocked.push(id);
          }
        };

        checkAch('first_blood', nextKills >= 1);
        checkAch('asteroid_breaker', nextAsteroids >= 25);
        checkAch('survivor', nextBestWave >= 5);
        checkAch('boss_slayer', nextBosses >= 1);
        checkAch('space_veteran', nextKills >= 150);
        checkAch('legendary_pilot', nextBestWave >= 10 || nextBosses >= 3);

        let bonusCredits = 0;
        let bonusXp = 0;
        for (const id of newlyUnlocked) {
          const ach = ACHIEVEMENTS.find((a) => a.id === id);
          if (ach) {
            bonusCredits += ach.rewardCredits;
            bonusXp += ach.rewardXp;
          }
        }

        const nextXp = state.totalXp + stats.xpEarned + bonusXp;
        const nextLevel = calculateLevelFromXp(nextXp).level;

        set({
          credits: state.credits + stats.creditsEarned + bonusCredits,
          totalXp: nextXp,
          playerLevel: nextLevel,
          missions: nextMissions,
          unlockedAchievements: Array.from(unlocked),
          lifetimeKills: nextKills,
          lifetimeAsteroids: nextAsteroids,
          lifetimeBosses: nextBosses,
          bestWave: nextBestWave,
          highScore: nextHighScore,
        });

        return newlyUnlocked;
      },

      syncFromBackend: async () => {
        if (!isBackendConfigured) return;
        set({ syncing: true, lastSyncError: null });
        try {
          const data = await apiClient.getPlayerState();
          const upgradesMap: Partial<Record<UpgradeType, number>> = {};
          data.upgrades.forEach((u) => {
            upgradesMap[u.upgrade_type] = u.upgrade_level;
          });

          const selected = data.ships.find((s) => s.selected)?.ship_id ?? 'falcon';
          const unlockedShips = data.ships.filter((s) => s.unlocked).map((s) => s.ship_id);
          const missionsMap = createInitialMissions();
          data.missions.forEach((m) => {
            missionsMap[m.mission_type] = {
              missionType: m.mission_type,
              progress: m.progress,
              completed: m.completed,
              claimed: m.claimed,
              resetDate: m.reset_date,
            };
          });

          set({
            username: data.profile.username,
            avatar: data.profile.avatar,
            playerLevel: data.profile.player_level,
            totalXp: data.profile.total_xp,
            credits: data.profile.credits,
            unlockedShips: unlockedShips.length > 0 ? unlockedShips : ['falcon'],
            selectedShip: selected,
            selectedAbility: SHIPS[selected].signatureAbility,
            upgrades: upgradesMap,
            missions: missionsMap,
            unlockedAchievements: data.achievements.map((a) => a.achievement_id),
            syncing: false,
          });
        } catch (err) {
          set({
            syncing: false,
            lastSyncError: err instanceof Error ? err.message : 'Sync failed',
          });
        }
      },
    }),
    {
      name: 'starfall-player-v1',
      partialize: (state) => ({
        username: state.username,
        avatar: state.avatar,
        totalXp: state.totalXp,
        playerLevel: state.playerLevel,
        credits: state.credits,
        unlockedShips: state.unlockedShips,
        selectedShip: state.selectedShip,
        selectedAbility: state.selectedAbility,
        upgrades: state.upgrades,
        missions: state.missions,
        unlockedAchievements: state.unlockedAchievements,
        lifetimeKills: state.lifetimeKills,
        lifetimeAsteroids: state.lifetimeAsteroids,
        lifetimeBosses: state.lifetimeBosses,
        highScore: state.highScore,
        bestWave: state.bestWave,
      }),
    }
  )
);
