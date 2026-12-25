import crypto from 'node:crypto';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { HttpError } from '../src/middleware/errorHandler.js';
import type { LeaderboardQuery, PlayerStateBundle, StarfallDataStore } from '../src/services/dataStore.js';
import {
  MISSION_CATALOG,
  SHIP_COSTS,
  UPGRADE_CATALOG,
  type AchievementId,
  type DailyMissionType,
  type GameMode,
  type GameSessionRecord,
  type LeaderboardRecord,
  type ProfileRecord,
  type ShipId,
  type UpgradeType,
} from '../src/types/index.js';
import { calculateLevelFromXp, getUpgradeCost } from '../src/utils/progression.js';

class InMemoryTestStore implements StarfallDataStore {
  profiles = new Map<string, ProfileRecord>();
  ships = new Map<string, { ship_id: ShipId; unlocked: boolean; selected: boolean; purchased_at: string | null }[]>();
  upgrades = new Map<string, Map<UpgradeType, number>>();
  missions = new Map<string, Map<DailyMissionType, { progress: number; completed: boolean; claimed: boolean; reset_date: string }>>();
  achievements = new Map<string, Set<AchievementId>>();
  sessions = new Map<string, GameSessionRecord>();
  leaderboard: LeaderboardRecord[] = [];

  private ensureUser(userId: string) {
    if (!this.profiles.has(userId)) {
      this.profiles.set(userId, {
        id: userId,
        username: `Pilot-${userId.slice(0, 5)}`,
        avatar: 'astronaut',
        player_level: 1,
        total_xp: 0,
        credits: 1000,
        created_at: new Date().toISOString(),
      });
      this.ships.set(userId, [
        { ship_id: 'falcon', unlocked: true, selected: true, purchased_at: new Date().toISOString() },
      ]);
      this.upgrades.set(userId, new Map());
      this.missions.set(userId, new Map());
      this.achievements.set(userId, new Set());
    }
  }

  async getPlayerState(userId: string): Promise<PlayerStateBundle> {
    this.ensureUser(userId);
    const upgMap = this.upgrades.get(userId)!;
    const misMap = this.missions.get(userId)!;
    const achSet = this.achievements.get(userId)!;
    return {
      profile: { ...this.profiles.get(userId)! },
      ships: [...this.ships.get(userId)!],
      upgrades: Array.from(upgMap.entries()).map(([upgrade_type, upgrade_level]) => ({
        upgrade_type,
        upgrade_level,
      })),
      missions: Array.from(misMap.entries()).map(([mission_type, v]) => ({
        mission_type,
        ...v,
      })),
      achievements: Array.from(achSet).map((achievement_id) => ({
        achievement_id,
        unlocked_at: new Date().toISOString(),
      })),
    };
  }

  async updateProfile(userId: string, data: { username?: string; avatar?: string }) {
    this.ensureUser(userId);
    const p = this.profiles.get(userId)!;
    if (data.username) p.username = data.username;
    if (data.avatar) p.avatar = data.avatar;
    return { ...p };
  }

  async purchaseShip(userId: string, shipId: ShipId) {
    this.ensureUser(userId);
    const p = this.profiles.get(userId)!;
    const cost = SHIP_COSTS[shipId];
    if (p.credits < cost) throw new HttpError(400, 'Insufficient credits.');
    p.credits -= cost;
    const list = this.ships.get(userId)!;
    list.forEach((s) => (s.selected = false));
    list.push({ ship_id: shipId, unlocked: true, selected: true, purchased_at: new Date().toISOString() });
    return this.getPlayerState(userId);
  }

  async selectShip(userId: string, shipId: ShipId) {
    this.ensureUser(userId);
    const list = this.ships.get(userId)!;
    const found = list.find((s) => s.ship_id === shipId && s.unlocked);
    if (!found) throw new HttpError(403, 'Ship is not unlocked.');
    list.forEach((s) => (s.selected = s.ship_id === shipId));
    return this.getPlayerState(userId);
  }

  async purchaseUpgrade(userId: string, upgradeType: UpgradeType) {
    this.ensureUser(userId);
    const p = this.profiles.get(userId)!;
    const upgMap = this.upgrades.get(userId)!;
    const lvl = upgMap.get(upgradeType) ?? 0;
    if (lvl >= UPGRADE_CATALOG[upgradeType].maxLevel) throw new HttpError(400, 'Max level.');
    const cost = getUpgradeCost(upgradeType, lvl);
    if (p.credits < cost) throw new HttpError(400, 'Insufficient credits.');
    p.credits -= cost;
    upgMap.set(upgradeType, lvl + 1);
    return this.getPlayerState(userId);
  }

  async claimMission(userId: string, missionType: DailyMissionType) {
    this.ensureUser(userId);
    const misMap = this.missions.get(userId)!;
    const m = misMap.get(missionType);
    if (!m || !m.completed) throw new HttpError(400, 'Mission not completed.');
    if (m.claimed) throw new HttpError(409, 'Already claimed.');
    m.claimed = true;
    const p = this.profiles.get(userId)!;
    const reward = MISSION_CATALOG[missionType];
    p.credits += reward.rewardCredits;
    p.total_xp += reward.rewardXp;
    p.player_level = calculateLevelFromXp(p.total_xp);
    return this.getPlayerState(userId);
  }

  async startSession(userId: string, gameMode: GameMode, shipId: ShipId): Promise<GameSessionRecord> {
    this.ensureUser(userId);
    const session: GameSessionRecord = {
      id: crypto.randomUUID(),
      player_id: userId,
      game_mode: gameMode,
      ship_id: shipId,
      started_at: new Date(Date.now() - 60_000).toISOString(), // 60s elapsed window for test
      completed_at: null,
      status: 'active',
    };
    this.sessions.set(session.id, session);
    return session;
  }

  async getSession(sessionId: string) {
    return this.sessions.get(sessionId) ?? null;
  }

  async markSessionStatus(sessionId: string, status: 'completed' | 'rejected') {
    const s = this.sessions.get(sessionId);
    if (s) {
      s.status = status;
      s.completed_at = new Date().toISOString();
    }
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
    this.ensureUser(params.userId);
    const p = this.profiles.get(params.userId)!;
    if (params.gameMode !== 'training') {
      this.leaderboard.push({
        id: crypto.randomUUID(),
        player_id: params.userId,
        username: p.username,
        avatar: p.avatar,
        game_mode: params.gameMode,
        ship_id: params.shipId,
        score: params.score,
        wave: params.wave,
        enemies_destroyed: params.enemiesDestroyed,
        created_at: new Date().toISOString(),
      });
    }
    p.credits += params.creditsAwarded;
    p.total_xp += params.xpAwarded;
    p.player_level = calculateLevelFromXp(p.total_xp);
    return {
      newTotalXp: p.total_xp,
      newLevel: p.player_level,
      newCredits: p.credits,
      unlockedAchievements: [] as AchievementId[],
    };
  }

  async getLeaderboard(query: LeaderboardQuery) {
    let items = [...this.leaderboard];
    if (query.category === 'boss_rush') {
      items = items.filter((i) => i.game_mode === 'boss_rush');
    }
    items.sort((a, b) => {
      if (query.category === 'wave') return b.wave - a.wave;
      if (query.category === 'enemies') return b.enemies_destroyed - a.enemies_destroyed;
      return b.score - a.score;
    });
    const start = (query.page - 1) * query.pageSize;
    return {
      entries: items.slice(start, start + query.pageSize),
      total: items.length,
    };
  }
}

describe('STARFALL API Integration Tests', () => {
  let store: InMemoryTestStore;
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    store = new InMemoryTestStore();
    app = createApp({
      dataStore: store,
      disableRateLimit: true,
      tokenVerifier: async (token) => {
        if (token === 'pilot-1-token') return { id: '11111111-1111-1111-1111-111111111111' };
        if (token === 'pilot-2-token') return { id: '22222222-2222-2222-2222-222222222222' };
        return null;
      },
    });
  });

  it('responds to GET /api/health with status ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', service: 'starfall-api' });
  });

  it('rejects unauthenticated requests to protected endpoints', async () => {
    const res = await request(app).get('/api/player/me');
    expect(res.status).toBe(401);

    const badTokenRes = await request(app)
      .get('/api/player/me')
      .set('Authorization', 'Bearer invalid-token');
    expect(badTokenRes.status).toBe(401);
  });

  it('enforces session ownership, anti-cheat bounds, and prevents duplicate submissions', async () => {
    const startRes = await request(app)
      .post('/api/sessions/start')
      .set('Authorization', 'Bearer pilot-1-token')
      .send({ gameMode: 'survival', shipId: 'falcon' });
    expect(startRes.status).toBe(201);
    const { sessionId } = startRes.body;

    // Pilot 2 cannot submit Pilot 1's session
    const hijackRes = await request(app)
      .post('/api/sessions/submit')
      .set('Authorization', 'Bearer pilot-2-token')
      .send({
        sessionId,
        score: 1200,
        wave: 2,
        enemiesDestroyed: 10,
        elitesDestroyed: 0,
        bossesDefeated: 0,
        asteroidsDestroyed: 3,
        durationSeconds: 30,
        creditsCollected: 120,
      });
    expect(hijackRes.status).toBe(403);

    // Valid submission succeeds
    const validRes = await request(app)
      .post('/api/sessions/submit')
      .set('Authorization', 'Bearer pilot-1-token')
      .send({
        sessionId,
        score: 2400,
        wave: 3,
        enemiesDestroyed: 15,
        elitesDestroyed: 1,
        bossesDefeated: 0,
        asteroidsDestroyed: 5,
        durationSeconds: 45,
        creditsCollected: 200,
      });
    expect(validRes.status).toBe(200);
    expect(validRes.body.accepted).toBe(true);
    expect(validRes.body.creditsAwarded).toBeGreaterThan(0);

    // Duplicate submission is blocked with 409
    const dupRes = await request(app)
      .post('/api/sessions/submit')
      .set('Authorization', 'Bearer pilot-1-token')
      .send({
        sessionId,
        score: 2400,
        wave: 3,
        enemiesDestroyed: 15,
        elitesDestroyed: 1,
        bossesDefeated: 0,
        asteroidsDestroyed: 5,
        durationSeconds: 45,
        creditsCollected: 200,
      });
    expect(dupRes.status).toBe(409);
  });

  it('rejects implausible cheated scores with 422', async () => {
    const startRes = await request(app)
      .post('/api/sessions/start')
      .set('Authorization', 'Bearer pilot-1-token')
      .send({ gameMode: 'survival', shipId: 'falcon' });
    const { sessionId } = startRes.body;

    const cheatRes = await request(app)
      .post('/api/sessions/submit')
      .set('Authorization', 'Bearer pilot-1-token')
      .send({
        sessionId,
        score: 999999,
        wave: 1,
        enemiesDestroyed: 1,
        elitesDestroyed: 0,
        bossesDefeated: 0,
        asteroidsDestroyed: 0,
        durationSeconds: 10,
        creditsCollected: 50000,
      });
    expect(cheatRes.status).toBe(422);
  });

  it('sorts leaderboard entries properly and prevents negative credit purchases', async () => {
    const s1 = await request(app)
      .post('/api/sessions/start')
      .set('Authorization', 'Bearer pilot-1-token')
      .send({ gameMode: 'survival', shipId: 'falcon' });
    await request(app)
      .post('/api/sessions/submit')
      .set('Authorization', 'Bearer pilot-1-token')
      .send({
        sessionId: s1.body.sessionId,
        score: 1200,
        wave: 2,
        enemiesDestroyed: 8,
        elitesDestroyed: 0,
        bossesDefeated: 0,
        asteroidsDestroyed: 2,
        durationSeconds: 30,
        creditsCollected: 100,
      });

    const s2 = await request(app)
      .post('/api/sessions/start')
      .set('Authorization', 'Bearer pilot-2-token')
      .send({ gameMode: 'survival', shipId: 'phantom' });
    await request(app)
      .post('/api/sessions/submit')
      .set('Authorization', 'Bearer pilot-2-token')
      .send({
        sessionId: s2.body.sessionId,
        score: 4800,
        wave: 5,
        enemiesDestroyed: 28,
        elitesDestroyed: 2,
        bossesDefeated: 1,
        asteroidsDestroyed: 4,
        durationSeconds: 50,
        creditsCollected: 300,
      });

    const lbRes = await request(app).get('/api/leaderboard?category=score&timeframe=all_time');
    expect(lbRes.status).toBe(200);
    expect(lbRes.body.entries.length).toBe(2);
    expect(lbRes.body.entries[0].score).toBe(4800);
    expect(lbRes.body.entries[0].rank).toBe(1);

    // Attempt purchasing ship costing 3500 with ~1100 credits
    const buyFail = await request(app)
      .post('/api/progression/ships/purchase')
      .set('Authorization', 'Bearer pilot-1-token')
      .send({ shipId: 'nova' });
    expect(buyFail.status).toBe(400);
  });
});
