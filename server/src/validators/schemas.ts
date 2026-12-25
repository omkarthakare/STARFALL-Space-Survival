import { z } from 'zod';

export const shipIdSchema = z.enum(['falcon', 'phantom', 'titan', 'viper', 'nova']);
export const gameModeSchema = z.enum(['survival', 'boss_rush', 'time_attack', 'training']);
export const upgradeTypeSchema = z.enum([
  'max_health',
  'engine_speed',
  'shield_capacity',
  'shield_regen',
  'weapon_damage',
  'fire_rate',
  'projectile_speed',
  'crit_chance',
  'ability_cooldown',
  'ability_duration',
  'energy_capacity',
]);

export const missionTypeSchema = z.enum([
  'destroy_20_enemies',
  'survive_5_waves',
  'destroy_3_elites',
  'collect_500_credits',
]);

export const updateProfileSchema = z.object({
  username: z.string().trim().min(2).max(24).optional(),
  avatar: z.string().trim().min(1).max(32).optional(),
});

export const purchaseShipSchema = z.object({
  shipId: shipIdSchema,
});

export const purchaseUpgradeSchema = z.object({
  upgradeType: upgradeTypeSchema,
});

export const claimMissionSchema = z.object({
  missionType: missionTypeSchema,
});

export const startSessionSchema = z.object({
  gameMode: gameModeSchema,
  shipId: shipIdSchema,
  abilityId: z.string().optional(),
});

export const submitSessionSchema = z.object({
  sessionId: z.string().uuid(),
  score: z.number().int().min(0).max(5_000_000),
  wave: z.number().int().min(1).max(500),
  enemiesDestroyed: z.number().int().min(0).max(50_000),
  elitesDestroyed: z.number().int().min(0).max(10_000),
  bossesDefeated: z.number().int().min(0).max(500),
  asteroidsDestroyed: z.number().int().min(0).max(50_000),
  durationSeconds: z.number().int().min(1).max(21_600),
  creditsCollected: z.number().int().min(0).max(1_000_000),
});

export const leaderboardQuerySchema = z.object({
  category: z.enum(['score', 'wave', 'enemies', 'boss_rush']).default('score'),
  timeframe: z.enum(['all_time', 'weekly']).default('all_time'),
  page: z.coerce.number().int().min(1).max(100).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
});
