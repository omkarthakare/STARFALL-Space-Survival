import { describe, expect, it, beforeEach } from 'vitest';
import { GameSimulation } from '../game/core/GameSimulation';
import type { InputSnapshot } from '../hooks/useInput';
import { usePlayerStore } from '../store/usePlayerStore';
import { calculateLevelFromXp, computeShipStats, getUpgradeCost } from '../utils/progression';

const idleInput = (overrides: Partial<InputSnapshot> = {}): InputSnapshot => ({
  moveX: 0,
  moveY: 0,
  aimNdcX: 0,
  aimNdcY: 0,
  firing: false,
  boosting: false,
  specialPressed: false,
  mobileAimAngle: null,
  selectedWeaponHotbar: null,
  ...overrides,
});

describe('STARFALL Gameplay & Progression Engine', () => {
  it('moves the player ship smoothly with inertia and boost', () => {
    const stats = computeShipStats('falcon', {});
    const sim = new GameSimulation({
      mode: 'survival',
      shipId: 'falcon',
      stats,
      ability: 'energy_shield',
    });

    const startZ = sim.playerZ;
    for (let i = 0; i < 10; i++) {
      sim.step(0.03, idleInput({ moveY: 1, boosting: true }));
    }
    expect(sim.playerZ).toBeLessThan(startZ);
    expect(sim.boostEnergy).toBeLessThan(stats.maxBoostEnergy);
  });

  it('enforces weapon cooldowns and spawns projectiles on fire', () => {
    const stats = computeShipStats('viper', {});
    const sim = new GameSimulation({
      mode: 'survival',
      shipId: 'viper',
      stats,
      ability: 'missile_barrage',
    });

    sim.step(0.016, idleInput({ firing: true }), 0, -20);
    const activeAfterFirst = sim.projectiles.getAll().filter((p) => p.active).length;
    expect(activeAfterFirst).toBeGreaterThan(0);
    expect(sim.weaponCooldown).toBeGreaterThan(0);

    // Firing immediately again before cooldown expires should not spawn extra shots
    sim.step(0.016, idleInput({ firing: true }), 0, -20);
    const activeDuringCd = sim.projectiles.getAll().filter((p) => p.active).length;
    expect(activeDuringCd).toBe(activeAfterFirst);
  });

  it('applies enemy damage, collision, and awards score/credits/XP on kill', () => {
    const stats = computeShipStats('falcon', { weapon_damage: 4 });
    const sim = new GameSimulation({
      mode: 'survival',
      shipId: 'falcon',
      stats,
      ability: 'emp_blast',
    });

    // Place a low-health enemy directly in front of the player
    sim.enemies = [
      {
        id: 999,
        enemyClass: 'scout',
        x: 0,
        z: -6,
        vx: 0,
        vz: 0,
        rotation: 0,
        health: 10,
        maxHealth: 30,
        radius: 1.5,
        fireCooldown: 5,
        stunTimer: 0,
        strafeDir: 1,
        spawnAnim: 0,
      },
    ];

    sim.step(0.02, idleInput({ firing: true }), 0, -20);
    for (let i = 0; i < 10; i++) {
      sim.step(0.03, idleInput(), 0, -20);
    }

    expect(sim.enemiesDestroyed).toBeGreaterThanOrEqual(1);
    expect(sim.score).toBeGreaterThan(0);
    expect(sim.creditsRun).toBeGreaterThan(0);
    expect(sim.xpRun).toBeGreaterThan(0);
  });

  it('activates special abilities and reduces enemy speed on time_slow', () => {
    const stats = computeShipStats('phantom', {});
    const sim = new GameSimulation({
      mode: 'survival',
      shipId: 'phantom',
      stats,
      ability: 'time_slow',
    });

    const triggered = sim.triggerAbility();
    expect(triggered).toBe(true);
    expect(sim.timeSlowFactor).toBe(0.3);
    expect(sim.abilityCooldownRemaining).toBeGreaterThan(0);
  });

  it('computes XP levels, upgrade costs, and ship stats accurately', () => {
    const lvl1 = calculateLevelFromXp(0);
    expect(lvl1.level).toBe(1);

    const lvlHigher = calculateLevelFromXp(1200);
    expect(lvlHigher.level).toBeGreaterThan(2);

    const baseCost = getUpgradeCost('weapon_damage', 0);
    const nextCost = getUpgradeCost('weapon_damage', 1);
    expect(nextCost).toBeGreaterThan(baseCost);

    const baseStats = computeShipStats('falcon', {});
    const upgradedStats = computeShipStats('falcon', {
      max_health: 2,
      weapon_damage: 3,
      engine_speed: 2,
    });
    expect(upgradedStats.maxHealth).toBe(baseStats.maxHealth + 50);
    expect(upgradedStats.damageMultiplier).toBeGreaterThan(baseStats.damageMultiplier);
    expect(upgradedStats.moveSpeed).toBeGreaterThan(baseStats.moveSpeed);
  });

  describe('Player progression store guards', () => {
    beforeEach(() => {
      usePlayerStore.setState({
        credits: 500,
        unlockedShips: ['falcon'],
        selectedShip: 'falcon',
        upgrades: {},
      });
    });

    it('prevents purchasing ships without sufficient credits', async () => {
      const res = await usePlayerStore.getState().purchaseShip('nova');
      expect(res.ok).toBe(false);
      expect(usePlayerStore.getState().credits).toBe(500);
      expect(usePlayerStore.getState().unlockedShips).not.toContain('nova');
    });

    it('deducts credits cleanly when purchasing an upgrade', async () => {
      const cost = getUpgradeCost('max_health', 0);
      const res = await usePlayerStore.getState().purchaseUpgrade('max_health');
      expect(res.ok).toBe(true);
      expect(usePlayerStore.getState().credits).toBe(500 - cost);
      expect(usePlayerStore.getState().upgrades.max_health).toBe(1);
    });
  });
});
