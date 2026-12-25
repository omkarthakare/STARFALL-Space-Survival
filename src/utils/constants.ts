import type { UpgradeDefinition } from '../types/game';

export const ARENA_RADIUS = 135;
export const TIME_ATTACK_DURATION_SECONDS = 180; // 3 minutes

export const UPGRADE_DEFINITIONS: UpgradeDefinition[] = [
  // SHIP
  {
    type: 'max_health',
    category: 'ship',
    name: 'Reinforced Hull',
    description: 'Increases maximum hull integrity.',
    maxLevel: 8,
    baseCost: 150,
    costMultiplier: 1.55,
    bonusPerLevelLabel: '+25 Hull HP / lvl',
  },
  {
    type: 'engine_speed',
    category: 'ship',
    name: 'Ion Thrusters',
    description: 'Increases top cruising and boost velocity.',
    maxLevel: 8,
    baseCost: 150,
    costMultiplier: 1.55,
    bonusPerLevelLabel: '+6% Speed / lvl',
  },
  {
    type: 'shield_capacity',
    category: 'ship',
    name: 'Aegis Capacitor',
    description: 'Increases maximum energy shield capacity.',
    maxLevel: 8,
    baseCost: 160,
    costMultiplier: 1.55,
    bonusPerLevelLabel: '+20 Shield / lvl',
  },
  {
    type: 'shield_regen',
    category: 'ship',
    name: 'Harmonic Recharge',
    description: 'Improves passive shield regeneration rate.',
    maxLevel: 8,
    baseCost: 180,
    costMultiplier: 1.6,
    bonusPerLevelLabel: '+2.5/s Regen / lvl',
  },

  // WEAPONS
  {
    type: 'weapon_damage',
    category: 'weapons',
    name: 'Overcharged Core',
    description: 'Increases damage dealt by all primary weapons.',
    maxLevel: 8,
    baseCost: 200,
    costMultiplier: 1.6,
    bonusPerLevelLabel: '+10% Damage / lvl',
  },
  {
    type: 'fire_rate',
    category: 'weapons',
    name: 'Cooling Cyclers',
    description: 'Reduces weapon firing cooldowns.',
    maxLevel: 8,
    baseCost: 190,
    costMultiplier: 1.55,
    bonusPerLevelLabel: '+8% Fire Rate / lvl',
  },
  {
    type: 'projectile_speed',
    category: 'weapons',
    name: 'Magnetic Rails',
    description: 'Increases projectile velocity for easier hits.',
    maxLevel: 8,
    baseCost: 140,
    costMultiplier: 1.5,
    bonusPerLevelLabel: '+9% Proj Speed / lvl',
  },
  {
    type: 'crit_chance',
    category: 'weapons',
    name: 'Targeting Matrix',
    description: 'Increases critical hit chance (1.75x damage).',
    maxLevel: 8,
    baseCost: 220,
    costMultiplier: 1.65,
    bonusPerLevelLabel: '+4% Crit / lvl',
  },

  // ABILITIES
  {
    type: 'ability_cooldown',
    category: 'abilities',
    name: 'Flux Conduit',
    description: 'Reduces special ability cooldown duration.',
    maxLevel: 8,
    baseCost: 180,
    costMultiplier: 1.55,
    bonusPerLevelLabel: '-6% Cooldown / lvl',
  },
  {
    type: 'ability_duration',
    category: 'abilities',
    name: 'Phase Stabilizer',
    description: 'Extends active duration of shields and time slow.',
    maxLevel: 8,
    baseCost: 180,
    costMultiplier: 1.55,
    bonusPerLevelLabel: '+10% Duration / lvl',
  },
  {
    type: 'energy_capacity',
    category: 'abilities',
    name: 'Quantum Cell',
    description: 'Increases boost & special energy reserves.',
    maxLevel: 8,
    baseCost: 150,
    costMultiplier: 1.5,
    bonusPerLevelLabel: '+15 Energy / lvl',
  },
];

export const GRAPHICS_PRESETS = {
  low: {
    dpr: [0.75, 1] as [number, number],
    starCount: 700,
    particleScale: 0.45,
    shadows: false,
    asteroidCount: 18,
  },
  medium: {
    dpr: [1, 1.5] as [number, number],
    starCount: 1600,
    particleScale: 0.75,
    shadows: true,
    asteroidCount: 28,
  },
  high: {
    dpr: [1, 2] as [number, number],
    starCount: 2800,
    particleScale: 1,
    shadows: true,
    asteroidCount: 40,
  },
} as const;
