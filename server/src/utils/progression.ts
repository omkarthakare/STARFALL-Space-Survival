import { UPGRADE_CATALOG, type UpgradeType } from '../types/index.js';

export function xpForLevel(level: number): number {
  if (level <= 1) return 0;
  return Math.floor(120 * Math.pow(level - 1, 1.45) + 80 * (level - 1));
}

export function calculateLevelFromXp(totalXp: number): number {
  let level = 1;
  while (xpForLevel(level + 1) <= totalXp && level < 100) {
    level++;
  }
  return level;
}

export function getUpgradeCost(type: UpgradeType, currentLevel: number): number {
  const cfg = UPGRADE_CATALOG[type];
  return Math.round(cfg.baseCost * Math.pow(cfg.costMultiplier, currentLevel));
}

export interface SessionSubmissionInput {
  score: number;
  wave: number;
  enemiesDestroyed: number;
  elitesDestroyed: number;
  bossesDefeated: number;
  asteroidsDestroyed: number;
  durationSeconds: number;
  creditsCollected: number;
}

export interface SessionValidationResult {
  valid: boolean;
  reason?: string;
  computedCredits: number;
  computedXp: number;
}

/**
 * Server-side plausibility bounds & reward calculation.
 * Never trusts client-submitted XP or arbitrary credit totals.
 */
export function validateAndComputeSessionRewards(
  input: SessionSubmissionInput,
  actualElapsedSeconds: number
): SessionValidationResult {
  // Verify duration plausibility (allow 10s clock/network tolerance)
  if (input.durationSeconds < 1 || input.durationSeconds > actualElapsedSeconds + 15) {
    return {
      valid: false,
      reason: 'Reported duration exceeds elapsed server session time.',
      computedCredits: 0,
      computedXp: 0,
    };
  }

  // Plausible max kills per second & score bounds
  const maxPlausibleKills = Math.max(25, Math.ceil(input.durationSeconds * 4.5));
  if (input.enemiesDestroyed > maxPlausibleKills) {
    return {
      valid: false,
      reason: 'Enemy kill count exceeds plausible rate bounds.',
      computedCredits: 0,
      computedXp: 0,
    };
  }

  const maxPlausibleScore =
    input.enemiesDestroyed * 600 +
    input.bossesDefeated * 9000 +
    input.asteroidsDestroyed * 100 +
    input.wave * 500 +
    500;

  if (input.score > maxPlausibleScore) {
    return {
      valid: false,
      reason: 'Score exceeds plausible combat maximum for reported actions.',
      computedCredits: 0,
      computedXp: 0,
    };
  }

  // Compute server-authoritative credits and XP from verified combat counts
  const computedCredits = Math.min(
    input.enemiesDestroyed * 28 + input.bossesDefeated * 450 + input.wave * 35 + 200,
    Math.max(0, Math.round(input.creditsCollected))
  );

  const computedXp =
    input.enemiesDestroyed * 22 +
    input.elitesDestroyed * 40 +
    input.bossesDefeated * 380 +
    Math.max(0, input.wave - 1) * 45;

  return {
    valid: true,
    computedCredits,
    computedXp,
  };
}
