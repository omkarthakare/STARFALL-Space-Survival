export type ShipId = 'falcon' | 'phantom' | 'titan' | 'viper' | 'nova';
export type GameMode = 'survival' | 'boss_rush' | 'time_attack' | 'training';
export type UpgradeType =
  | 'max_health'
  | 'engine_speed'
  | 'shield_capacity'
  | 'shield_regen'
  | 'weapon_damage'
  | 'fire_rate'
  | 'projectile_speed'
  | 'crit_chance'
  | 'ability_cooldown'
  | 'ability_duration'
  | 'energy_capacity';

export type DailyMissionType =
  | 'destroy_20_enemies'
  | 'survive_5_waves'
  | 'destroy_3_elites'
  | 'collect_500_credits';

export type AchievementId =
  | 'first_blood'
  | 'asteroid_breaker'
  | 'survivor'
  | 'boss_slayer'
  | 'space_veteran'
  | 'legendary_pilot';

export const SHIP_COSTS: Record<ShipId, number> = {
  falcon: 0,
  phantom: 800,
  titan: 1400,
  viper: 2000,
  nova: 3500,
};

export const UPGRADE_CATALOG: Record<
  UpgradeType,
  { maxLevel: number; baseCost: number; costMultiplier: number }
> = {
  max_health: { maxLevel: 8, baseCost: 150, costMultiplier: 1.55 },
  engine_speed: { maxLevel: 8, baseCost: 150, costMultiplier: 1.55 },
  shield_capacity: { maxLevel: 8, baseCost: 160, costMultiplier: 1.55 },
  shield_regen: { maxLevel: 8, baseCost: 180, costMultiplier: 1.6 },
  weapon_damage: { maxLevel: 8, baseCost: 200, costMultiplier: 1.6 },
  fire_rate: { maxLevel: 8, baseCost: 190, costMultiplier: 1.55 },
  projectile_speed: { maxLevel: 8, baseCost: 140, costMultiplier: 1.5 },
  crit_chance: { maxLevel: 8, baseCost: 220, costMultiplier: 1.65 },
  ability_cooldown: { maxLevel: 8, baseCost: 180, costMultiplier: 1.55 },
  ability_duration: { maxLevel: 8, baseCost: 180, costMultiplier: 1.55 },
  energy_capacity: { maxLevel: 8, baseCost: 150, costMultiplier: 1.5 },
};

export const MISSION_CATALOG: Record<
  DailyMissionType,
  { target: number; rewardCredits: number; rewardXp: number }
> = {
  destroy_20_enemies: { target: 20, rewardCredits: 250, rewardXp: 150 },
  survive_5_waves: { target: 5, rewardCredits: 350, rewardXp: 220 },
  destroy_3_elites: { target: 3, rewardCredits: 400, rewardXp: 260 },
  collect_500_credits: { target: 500, rewardCredits: 300, rewardXp: 180 },
};

export interface ProfileRecord {
  id: string;
  username: string;
  avatar: string;
  player_level: number;
  total_xp: number;
  credits: number;
  created_at: string;
}

export interface PlayerShipRecord {
  ship_id: ShipId;
  unlocked: boolean;
  selected: boolean;
  purchased_at: string | null;
}

export interface PlayerUpgradeRecord {
  upgrade_type: UpgradeType;
  upgrade_level: number;
}

export interface PlayerMissionRecord {
  mission_type: DailyMissionType;
  progress: number;
  completed: boolean;
  claimed: boolean;
  reset_date: string;
}

export interface PlayerAchievementRecord {
  achievement_id: AchievementId;
  unlocked_at: string;
}

export interface GameSessionRecord {
  id: string;
  player_id: string;
  game_mode: GameMode;
  ship_id: ShipId;
  started_at: string;
  completed_at: string | null;
  status: 'active' | 'completed' | 'rejected';
}

export interface LeaderboardRecord {
  id: string;
  player_id: string;
  username: string;
  avatar: string;
  game_mode: GameMode;
  ship_id: ShipId;
  score: number;
  wave: number;
  enemies_destroyed: number;
  created_at: string;
}
