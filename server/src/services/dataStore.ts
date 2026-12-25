import type { SupabaseClient } from '@supabase/supabase-js';
import { HttpError } from '../middleware/errorHandler.js';
import {
  MISSION_CATALOG,
  SHIP_COSTS,
  UPGRADE_CATALOG,
  type AchievementId,
  type DailyMissionType,
  type GameMode,
  type GameSessionRecord,
  type LeaderboardRecord,
  type PlayerAchievementRecord,
  type PlayerMissionRecord,
  type PlayerShipRecord,
  type PlayerUpgradeRecord,
  type ProfileRecord,
  type ShipId,
  type UpgradeType,
} from '../types/index.js';
import { calculateLevelFromXp, getUpgradeCost } from '../utils/progression.js';

export interface PlayerStateBundle {
  profile: ProfileRecord;
  ships: PlayerShipRecord[];
  upgrades: PlayerUpgradeRecord[];
  missions: PlayerMissionRecord[];
  achievements: PlayerAchievementRecord[];
}

export interface LeaderboardQuery {
  category: 'score' | 'wave' | 'enemies' | 'boss_rush';
  timeframe: 'all_time' | 'weekly';
  page: number;
  pageSize: number;
}

export interface StarfallDataStore {
  getPlayerState(userId: string): Promise<PlayerStateBundle>;
  updateProfile(userId: string, data: { username?: string; avatar?: string }): Promise<ProfileRecord>;
  purchaseShip(userId: string, shipId: ShipId): Promise<PlayerStateBundle>;
  selectShip(userId: string, shipId: ShipId): Promise<PlayerStateBundle>;
  purchaseUpgrade(userId: string, upgradeType: UpgradeType): Promise<PlayerStateBundle>;
  claimMission(userId: string, missionType: DailyMissionType): Promise<PlayerStateBundle>;
  startSession(userId: string, gameMode: GameMode, shipId: ShipId): Promise<GameSessionRecord>;
  getSession(sessionId: string): Promise<GameSessionRecord | null>;
  markSessionStatus(
    sessionId: string,
    status: 'completed' | 'rejected'
  ): Promise<void>;
  applyVerifiedRunRewards(params: {
    userId: string;
    sessionId: string;
    gameMode: GameMode;
    shipId: ShipId;
    score: number;
    wave: number;
    enemiesDestroyed: number;
    elitesDestroyed: number;
    bossesDefeated: number;
    asteroidsDestroyed: number;
    creditsAwarded: number;
    xpAwarded: number;
  }): Promise<{
    newTotalXp: number;
    newLevel: number;
    newCredits: number;
    unlockedAchievements: AchievementId[];
  }>;
  getLeaderboard(query: LeaderboardQuery): Promise<{ entries: LeaderboardRecord[]; total: number }>;
}

function todayDateStr(): string {
  return new Date().toISOString().slice(0, 10);
}

export class SupabaseDataStore implements StarfallDataStore {
  constructor(private db: SupabaseClient) {}

  private async ensureProfileExists(userId: string): Promise<ProfileRecord> {
    const { data, error } = await this.db
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error) throw new HttpError(500, error.message);
    if (data) return data as ProfileRecord;

    const fallbackName = `Pilot-${userId.slice(0, 6)}`;
    const { data: inserted, error: insertErr } = await this.db
      .from('profiles')
      .insert({ id: userId, username: fallbackName, avatar: 'astronaut', player_level: 1, total_xp: 0, credits: 450 })
      .select('*')
      .single();

    if (insertErr) throw new HttpError(500, insertErr.message);

    await this.db.from('player_ships').upsert(
      { player_id: userId, ship_id: 'falcon', unlocked: true, selected: true, purchased_at: new Date().toISOString() },
      { onConflict: 'player_id,ship_id' }
    );

    return inserted as ProfileRecord;
  }

  async getPlayerState(userId: string): Promise<PlayerStateBundle> {
    const profile = await this.ensureProfileExists(userId);
    const today = todayDateStr();

    const [shipsRes, upgradesRes, missionsRes, achRes] = await Promise.all([
      this.db.from('player_ships').select('ship_id, unlocked, selected, purchased_at').eq('player_id', userId),
      this.db.from('player_upgrades').select('upgrade_type, upgrade_level').eq('player_id', userId),
      this.db
        .from('missions')
        .select('mission_type, progress, completed, claimed, reset_date')
        .eq('player_id', userId)
        .eq('reset_date', today),
      this.db.from('achievements').select('achievement_id, unlocked_at').eq('player_id', userId),
    ]);

    if (shipsRes.error) throw new HttpError(500, shipsRes.error.message);
    if (upgradesRes.error) throw new HttpError(500, upgradesRes.error.message);
    if (missionsRes.error) throw new HttpError(500, missionsRes.error.message);
    if (achRes.error) throw new HttpError(500, achRes.error.message);

    return {
      profile,
      ships: (shipsRes.data ?? []) as PlayerShipRecord[],
      upgrades: (upgradesRes.data ?? []) as PlayerUpgradeRecord[],
      missions: (missionsRes.data ?? []) as PlayerMissionRecord[],
      achievements: (achRes.data ?? []) as PlayerAchievementRecord[],
    };
  }

  async updateProfile(userId: string, data: { username?: string; avatar?: string }): Promise<ProfileRecord> {
    await this.ensureProfileExists(userId);
    const patch: Record<string, string> = {};
    if (data.username) patch.username = data.username;
    if (data.avatar) patch.avatar = data.avatar;

    const { data: updated, error } = await this.db
      .from('profiles')
      .update(patch)
      .eq('id', userId)
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') throw new HttpError(409, 'Username is already taken.');
      throw new HttpError(500, error.message);
    }
    return updated as ProfileRecord;
  }

  async purchaseShip(userId: string, shipId: ShipId): Promise<PlayerStateBundle> {
    const state = await this.getPlayerState(userId);
    const alreadyOwned = state.ships.some((s) => s.ship_id === shipId && s.unlocked);
    if (alreadyOwned) throw new HttpError(409, 'Ship already unlocked.');

    const cost = SHIP_COSTS[shipId];
    if (state.profile.credits < cost) throw new HttpError(400, 'Insufficient credits.');

    const newCredits = state.profile.credits - cost;
    const { error: creditErr } = await this.db
      .from('profiles')
      .update({ credits: newCredits })
      .eq('id', userId)
      .gte('credits', cost);

    if (creditErr) throw new HttpError(500, creditErr.message);

    await this.db.from('player_ships').update({ selected: false }).eq('player_id', userId);
    await this.db.from('player_ships').upsert(
      {
        player_id: userId,
        ship_id: shipId,
        unlocked: true,
        selected: true,
        purchased_at: new Date().toISOString(),
      },
      { onConflict: 'player_id,ship_id' }
    );

    return this.getPlayerState(userId);
  }

  async selectShip(userId: string, shipId: ShipId): Promise<PlayerStateBundle> {
    const state = await this.getPlayerState(userId);
    const owned = state.ships.some((s) => s.ship_id === shipId && s.unlocked);
    if (!owned) throw new HttpError(403, 'Ship is not unlocked.');

    await this.db.from('player_ships').update({ selected: false }).eq('player_id', userId);
    await this.db
      .from('player_ships')
      .update({ selected: true })
      .eq('player_id', userId)
      .eq('ship_id', shipId);

    return this.getPlayerState(userId);
  }

  async purchaseUpgrade(userId: string, upgradeType: UpgradeType): Promise<PlayerStateBundle> {
    const state = await this.getPlayerState(userId);
    const cfg = UPGRADE_CATALOG[upgradeType];
    const current = state.upgrades.find((u) => u.upgrade_type === upgradeType)?.upgrade_level ?? 0;
    if (current >= cfg.maxLevel) throw new HttpError(400, 'Upgrade already at maximum level.');

    const cost = getUpgradeCost(upgradeType, current);
    if (state.profile.credits < cost) throw new HttpError(400, 'Insufficient credits.');

    const { error: creditErr } = await this.db
      .from('profiles')
      .update({ credits: state.profile.credits - cost })
      .eq('id', userId)
      .gte('credits', cost);

    if (creditErr) throw new HttpError(500, creditErr.message);

    const { error: upgErr } = await this.db.from('player_upgrades').upsert(
      {
        player_id: userId,
        upgrade_type: upgradeType,
        upgrade_level: current + 1,
      },
      { onConflict: 'player_id,upgrade_type' }
    );

    if (upgErr) throw new HttpError(500, upgErr.message);

    return this.getPlayerState(userId);
  }

  async claimMission(userId: string, missionType: DailyMissionType): Promise<PlayerStateBundle> {
    const today = todayDateStr();
    const { data: mission, error } = await this.db
      .from('missions')
      .select('*')
      .eq('player_id', userId)
      .eq('mission_type', missionType)
      .eq('reset_date', today)
      .maybeSingle();

    if (error) throw new HttpError(500, error.message);
    if (!mission || !mission.completed) {
      throw new HttpError(400, 'Mission is not completed yet.');
    }
    if (mission.claimed) {
      throw new HttpError(409, 'Mission reward already claimed.');
    }

    // Optimistic lock on claimed=false to prevent duplicate claims
    const { data: claimedRows, error: claimErr } = await this.db
      .from('missions')
      .update({ claimed: true })
      .eq('id', mission.id)
      .eq('claimed', false)
      .select('id');

    if (claimErr) throw new HttpError(500, claimErr.message);
    if (!claimedRows || claimedRows.length === 0) {
      throw new HttpError(409, 'Mission reward already claimed.');
    }

    const reward = MISSION_CATALOG[missionType];
    const profile = await this.ensureProfileExists(userId);
    const newXp = profile.total_xp + reward.rewardXp;
    const newLevel = calculateLevelFromXp(newXp);

    await this.db
      .from('profiles')
      .update({
        credits: profile.credits + reward.rewardCredits,
        total_xp: newXp,
        player_level: newLevel,
      })
      .eq('id', userId);

    return this.getPlayerState(userId);
  }

  async startSession(userId: string, gameMode: GameMode, shipId: ShipId): Promise<GameSessionRecord> {
    await this.ensureProfileExists(userId);
    const { data, error } = await this.db
      .from('game_sessions')
      .insert({
        player_id: userId,
        game_mode: gameMode,
        ship_id: shipId,
        status: 'active',
      })
      .select('*')
      .single();

    if (error) throw new HttpError(500, error.message);
    return data as GameSessionRecord;
  }

  async getSession(sessionId: string): Promise<GameSessionRecord | null> {
    const { data, error } = await this.db
      .from('game_sessions')
      .select('*')
      .eq('id', sessionId)
      .maybeSingle();

    if (error) throw new HttpError(500, error.message);
    return (data as GameSessionRecord) ?? null;
  }

  async markSessionStatus(sessionId: string, status: 'completed' | 'rejected'): Promise<void> {
    const { error } = await this.db
      .from('game_sessions')
      .update({
        status,
        completed_at: new Date().toISOString(),
      })
      .eq('id', sessionId)
      .eq('status', 'active');

    if (error) throw new HttpError(500, error.message);
  }

  async applyVerifiedRunRewards(params: {
    userId: string;
    sessionId: string;
    gameMode: GameMode;
    shipId: ShipId;
    score: number;
    wave: number;
    enemiesDestroyed: number;
    elitesDestroyed: number;
    bossesDefeated: number;
    asteroidsDestroyed: number;
    creditsAwarded: number;
    xpAwarded: number;
  }) {
    const state = await this.getPlayerState(params.userId);
    const today = todayDateStr();

    // Insert leaderboard record for ranked modes
    if (params.gameMode !== 'training') {
      const { error: lbErr } = await this.db.from('leaderboard').insert({
        player_id: params.userId,
        game_session_id: params.sessionId,
        game_mode: params.gameMode,
        ship_id: params.shipId,
        score: params.score,
        wave: params.wave,
        enemies_destroyed: params.enemiesDestroyed,
      });
      if (lbErr) throw new HttpError(500, lbErr.message);
    }

    // Update daily mission progress
    const missionDeltas: Record<DailyMissionType, { value: number; absolute: boolean }> = {
      destroy_20_enemies: { value: params.enemiesDestroyed, absolute: false },
      survive_5_waves: { value: params.wave, absolute: true },
      destroy_3_elites: { value: params.elitesDestroyed, absolute: false },
      collect_500_credits: { value: params.creditsAwarded, absolute: false },
    };

    for (const [mType, delta] of Object.entries(missionDeltas) as [
      DailyMissionType,
      { value: number; absolute: boolean },
    ][]) {
      const existing = state.missions.find((m) => m.mission_type === mType);
      const target = MISSION_CATALOG[mType].target;
      const curProg = existing?.progress ?? 0;
      const nextProg = Math.min(
        target,
        delta.absolute ? Math.max(curProg, delta.value) : curProg + delta.value
      );
      await this.db.from('missions').upsert(
        {
          player_id: params.userId,
          mission_type: mType,
          progress: nextProg,
          completed: (existing?.completed ?? false) || nextProg >= target,
          claimed: existing?.claimed ?? false,
          reset_date: today,
        },
        { onConflict: 'player_id,mission_type,reset_date' }
      );
    }

    // Unlock achievements
    const existingAch = new Set(state.achievements.map((a) => a.achievement_id));
    const newlyUnlocked: AchievementId[] = [];
    const checkAch = (id: AchievementId, cond: boolean) => {
      if (cond && !existingAch.has(id)) {
        newlyUnlocked.push(id);
      }
    };

    checkAch('first_blood', params.enemiesDestroyed >= 1);
    checkAch('asteroid_breaker', params.asteroidsDestroyed >= 25);
    checkAch('survivor', params.wave >= 5);
    checkAch('boss_slayer', params.bossesDefeated >= 1);
    checkAch('legendary_pilot', params.wave >= 10 || params.bossesDefeated >= 3);

    if (newlyUnlocked.length > 0) {
      await this.db.from('achievements').upsert(
        newlyUnlocked.map((id) => ({
          player_id: params.userId,
          achievement_id: id,
        })),
        { onConflict: 'player_id,achievement_id' }
      );
    }

    const newTotalXp = state.profile.total_xp + params.xpAwarded;
    const newLevel = calculateLevelFromXp(newTotalXp);
    const newCredits = state.profile.credits + params.creditsAwarded;

    await this.db
      .from('profiles')
      .update({
        total_xp: newTotalXp,
        player_level: newLevel,
        credits: newCredits,
      })
      .eq('id', params.userId);

    return {
      newTotalXp,
      newLevel,
      newCredits,
      unlockedAchievements: newlyUnlocked,
    };
  }

  async getLeaderboard(query: LeaderboardQuery): Promise<{ entries: LeaderboardRecord[]; total: number }> {
    const orderColumn =
      query.category === 'wave'
        ? 'wave'
        : query.category === 'enemies'
          ? 'enemies_destroyed'
          : 'score';

    const from = (query.page - 1) * query.pageSize;
    const to = from + query.pageSize - 1;

    let req = this.db
      .from('leaderboard')
      .select(
        'id, player_id, game_mode, ship_id, score, wave, enemies_destroyed, created_at, profiles!inner(username, avatar)',
        { count: 'exact' }
      );

    if (query.category === 'boss_rush') {
      req = req.eq('game_mode', 'boss_rush');
    }

    if (query.timeframe === 'weekly') {
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      req = req.gte('created_at', weekAgo);
    }

    const { data, count, error } = await req
      .order(orderColumn, { ascending: false })
      .order('created_at', { ascending: true })
      .range(from, to);

    if (error) throw new HttpError(500, error.message);

    const entries: LeaderboardRecord[] = (data ?? []).map((row) => {
      const prof = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
      return {
        id: row.id as string,
        player_id: row.player_id as string,
        username: (prof as { username?: string })?.username ?? 'Pilot',
        avatar: (prof as { avatar?: string })?.avatar ?? 'astronaut',
        game_mode: row.game_mode as GameMode,
        ship_id: row.ship_id as ShipId,
        score: row.score as number,
        wave: row.wave as number,
        enemies_destroyed: row.enemies_destroyed as number,
        created_at: row.created_at as string,
      };
    });

    return { entries, total: count ?? entries.length };
  }
}
