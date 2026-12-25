import { create } from 'zustand';
import type {
  AbilityId,
  BossId,
  GameMode,
  KillFeedItem,
  WeaponId,
} from '../types/game';

export type GameStatus = 'idle' | 'playing' | 'paused' | 'gameover' | 'victory';

export interface ActiveBossHud {
  id: BossId;
  name: string;
  health: number;
  maxHealth: number;
  phase: number;
}

interface GameHudState {
  status: GameStatus;
  mode: GameMode;
  sessionId: string | null;
  health: number;
  maxHealth: number;
  shield: number;
  maxShield: number;
  boostEnergy: number;
  maxBoostEnergy: number;
  score: number;
  creditsRun: number;
  xpRun: number;
  wave: number;
  enemiesRemaining: number;
  enemiesDestroyed: number;
  elitesDestroyed: number;
  bossesDefeated: number;
  asteroidsDestroyed: number;
  combo: number;
  comboTimer: number;
  elapsedSeconds: number;
  timeRemaining: number;
  activeWeapon: WeaponId;
  weaponCooldownProgress: number; // 0 = ready, 1 = on full cooldown
  activeAbility: AbilityId;
  abilityCooldownRemaining: number;
  abilityCooldownTotal: number;
  abilityActiveRemaining: number;
  weaponLevelBonus: number;
  activeBoss: ActiveBossHud | null;
  waveBanner: string | null;
  damageFlash: number;
  killFeed: KillFeedItem[];

  // Actions
  initRun: (mode: GameMode, maxHealth: number, maxShield: number, maxBoostEnergy: number, ability: AbilityId, sessionId?: string | null) => void;
  setStatus: (status: GameStatus) => void;
  setActiveWeapon: (weapon: WeaponId) => void;
  setWaveBanner: (banner: string | null) => void;
  pushKillFeed: (label: string, color: string, sublabel?: string) => void;
  syncHudSnapshot: (snapshot: Partial<GameHudState>) => void;
  resetHud: () => void;
}

export const useGameStore = create<GameHudState>((set) => ({
  status: 'idle',
  mode: 'survival',
  sessionId: null,
  health: 120,
  maxHealth: 120,
  shield: 80,
  maxShield: 80,
  boostEnergy: 100,
  maxBoostEnergy: 100,
  score: 0,
  creditsRun: 0,
  xpRun: 0,
  wave: 1,
  enemiesRemaining: 0,
  enemiesDestroyed: 0,
  elitesDestroyed: 0,
  bossesDefeated: 0,
  asteroidsDestroyed: 0,
  combo: 0,
  comboTimer: 0,
  elapsedSeconds: 0,
  timeRemaining: 0,
  activeWeapon: 'plasma_cannon',
  weaponCooldownProgress: 0,
  activeAbility: 'energy_shield',
  abilityCooldownRemaining: 0,
  abilityCooldownTotal: 10,
  abilityActiveRemaining: 0,
  weaponLevelBonus: 0,
  activeBoss: null,
  waveBanner: null,
  damageFlash: 0,
  killFeed: [],

  initRun: (mode, maxHealth, maxShield, maxBoostEnergy, ability, sessionId = null) =>
    set({
      status: 'playing',
      mode,
      sessionId,
      health: maxHealth,
      maxHealth,
      shield: maxShield,
      maxShield,
      boostEnergy: maxBoostEnergy,
      maxBoostEnergy,
      score: 0,
      creditsRun: 0,
      xpRun: 0,
      wave: 1,
      enemiesRemaining: 0,
      enemiesDestroyed: 0,
      elitesDestroyed: 0,
      bossesDefeated: 0,
      asteroidsDestroyed: 0,
      combo: 0,
      comboTimer: 0,
      elapsedSeconds: 0,
      timeRemaining: mode === 'time_attack' ? 180 : 0,
      activeWeapon: 'plasma_cannon',
      weaponCooldownProgress: 0,
      activeAbility: ability,
      abilityCooldownRemaining: 0,
      abilityCooldownTotal: 10,
      abilityActiveRemaining: 0,
      weaponLevelBonus: 0,
      activeBoss: null,
      waveBanner: mode === 'training' ? 'TRAINING SECTOR' : 'WAVE 1',
      damageFlash: 0,
      killFeed: [],
    }),

  setStatus: (status) => set({ status }),
  setActiveWeapon: (activeWeapon) => set({ activeWeapon }),
  setWaveBanner: (waveBanner) => set({ waveBanner }),

  pushKillFeed: (label, color, sublabel) =>
    set((state) => ({
      killFeed: [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          label,
          sublabel,
          color,
          timestamp: Date.now(),
        },
        ...state.killFeed,
      ].slice(0, 5),
    })),

  syncHudSnapshot: (snapshot) => set(snapshot),

  resetHud: () =>
    set({
      status: 'idle',
      sessionId: null,
      activeBoss: null,
      waveBanner: null,
      killFeed: [],
    }),
}));
