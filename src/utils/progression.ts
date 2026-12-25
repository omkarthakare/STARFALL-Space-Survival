import { SHIPS } from '../assets/ships';
import type { ComputedShipStats, ShipId, UpgradeType } from '../types/game';
import { UPGRADE_DEFINITIONS } from './constants';

export function xpForLevel(level: number): number {
  if (level <= 1) return 0;
  // Progressive XP curve: level 2 = 200, level 3 = 480, etc.
  return Math.floor(120 * Math.pow(level - 1, 1.45) + 80 * (level - 1));
}

export function calculateLevelFromXp(totalXp: number): {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
} {
  let level = 1;
  while (xpForLevel(level + 1) <= totalXp && level < 100) {
    level++;
  }
  const floorXp = xpForLevel(level);
  const ceilXp = xpForLevel(level + 1);
  const span = Math.max(1, ceilXp - floorXp);
  const currentLevelXp = Math.max(0, totalXp - floorXp);
  const progressPercent = Math.min(100, Math.max(0, (currentLevelXp / span) * 100));
  return {
    level,
    currentLevelXp,
    nextLevelXp: span,
    progressPercent,
  };
}

export function getUpgradeCost(type: UpgradeType, currentLevel: number): number {
  const def = UPGRADE_DEFINITIONS.find((u) => u.type === type);
  if (!def) return 999999;
  return Math.round(def.baseCost * Math.pow(def.costMultiplier, currentLevel));
}

export function computeShipStats(
  shipId: ShipId,
  upgrades: Partial<Record<UpgradeType, number>>
): ComputedShipStats {
  const ship = SHIPS[shipId] ?? SHIPS.falcon;
  const lvl = (t: UpgradeType) => Math.max(0, upgrades[t] ?? 0);

  return {
    maxHealth: ship.baseHealth + lvl('max_health') * 25,
    maxShield: ship.baseShield + lvl('shield_capacity') * 20,
    shieldRegen: 4 + lvl('shield_regen') * 2.5,
    moveSpeed: ship.baseSpeed * (1 + lvl('engine_speed') * 0.06),
    damageMultiplier: ship.damageMultiplier * (1 + lvl('weapon_damage') * 0.1),
    fireRateMultiplier: 1 + lvl('fire_rate') * 0.08,
    projectileSpeedMultiplier: 1 + lvl('projectile_speed') * 0.09,
    critChance: Math.min(0.55, 0.05 + lvl('crit_chance') * 0.04),
    abilityCooldownMultiplier: Math.max(0.45, 1 - lvl('ability_cooldown') * 0.06),
    abilityDurationMultiplier: 1 + lvl('ability_duration') * 0.1,
    maxBoostEnergy: 100 + lvl('energy_capacity') * 15,
  };
}
