export type ShipId = 'falcon' | 'phantom' | 'titan' | 'viper' | 'nova';

export type WeaponId =
  | 'plasma_cannon'
  | 'laser_blaster'
  | 'missile_launcher'
  | 'spread_shot'
  | 'railgun';

export type AbilityId = 'emp_blast' | 'energy_shield' | 'missile_barrage' | 'time_slow';

export type EnemyClass = 'scout' | 'fighter' | 'tank' | 'interceptor' | 'elite';

export type BossId = 'void_destroyer' | 'nebula_reaper' | 'star_eater';

export type GameMode = 'survival' | 'boss_rush' | 'time_attack' | 'training';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type UpgradeCategory = 'ship' | 'weapons' | 'abilities';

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

export type CollectibleType = 'credits' | 'health' | 'shield' | 'weapon_upgrade' | 'xp';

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

export interface ShipDefinition {
  id: ShipId;
  name: string;
  tagline: string;
  description: string;
  cost: number;
  baseHealth: number;
  baseShield: number;
  baseSpeed: number;
  damageMultiplier: number;
  signatureAbility: AbilityId;
  primaryColor: string;
  accentColor: string;
  emissiveColor: string;
}

export interface WeaponDefinition {
  id: WeaponId;
  name: string;
  description: string;
  damage: number;
  fireRate: number; // shots per second
  cooldown: number; // seconds between shots
  projectileSpeed: number;
  projectileColor: string;
  projectileLifetime: number;
  spreadCount?: number;
  spreadAngle?: number;
  homing?: boolean;
  piercing?: boolean;
  radius: number;
}

export interface AbilityDefinition {
  id: AbilityId;
  name: string;
  description: string;
  cooldown: number;
  duration: number;
  energyCost: number;
  color: string;
}

export interface UpgradeDefinition {
  type: UpgradeType;
  category: UpgradeCategory;
  name: string;
  description: string;
  maxLevel: number;
  baseCost: number;
  costMultiplier: number;
  bonusPerLevelLabel: string;
}

export interface DailyMissionDefinition {
  type: DailyMissionType;
  title: string;
  description: string;
  target: number;
  rewardCredits: number;
  rewardXp: number;
}

export interface AchievementDefinition {
  id: AchievementId;
  title: string;
  description: string;
  rewardCredits: number;
  rewardXp: number;
}

export interface MissionProgress {
  missionType: DailyMissionType;
  progress: number;
  completed: boolean;
  claimed: boolean;
  resetDate: string;
}

export interface AchievementProgress {
  achievementId: AchievementId;
  unlockedAt: string;
}

export interface ComputedShipStats {
  maxHealth: number;
  maxShield: number;
  shieldRegen: number;
  moveSpeed: number;
  damageMultiplier: number;
  fireRateMultiplier: number;
  projectileSpeedMultiplier: number;
  critChance: number;
  abilityCooldownMultiplier: number;
  abilityDurationMultiplier: number;
  maxBoostEnergy: number;
}

export interface GameSessionSummary {
  mode: GameMode;
  shipId: ShipId;
  score: number;
  wave: number;
  enemiesDestroyed: number;
  elitesDestroyed: number;
  bossesDefeated: number;
  asteroidsDestroyed: number;
  creditsEarned: number;
  xpEarned: number;
  durationSeconds: number;
  victory: boolean;
}

export interface KillFeedItem {
  id: string;
  label: string;
  sublabel?: string;
  color: string;
  timestamp: number;
}
