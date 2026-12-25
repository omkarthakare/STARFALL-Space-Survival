import { ABILITIES, WEAPONS } from '../../assets/weapons';
import type { InputSnapshot } from '../../hooks/useInput';
import { soundEngine } from '../../services/audio';
import type {
  AbilityId,
  BossId,
  CollectibleType,
  ComputedShipStats,
  EnemyClass,
  GameMode,
  ShipId,
  WeaponId,
} from '../../types/game';
import { ARENA_RADIUS, TIME_ATTACK_DURATION_SECONDS } from '../../utils/constants';
import { clamp, lerpAngle, randomRange } from '../../utils/math';
import { BOSS_ARCHETYPES } from '../enemies/BossModels';
import { ENEMY_ARCHETYPES } from '../enemies/EnemyModels';
import { circlesOverlap } from '../physics/collision';
import { buildWavePlan } from '../systems/waveManager';
import { ObjectPool, type Poolable } from './ObjectPool';

export interface ProjectileEntity extends Poolable {
  id: number;
  fromPlayer: boolean;
  x: number;
  z: number;
  vx: number;
  vz: number;
  damage: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
  homing: boolean;
  piercing: boolean;
  hitIds: Set<number>;
}

export interface ParticleEntity extends Poolable {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export interface EnemyEntity {
  id: number;
  enemyClass: EnemyClass;
  x: number;
  z: number;
  vx: number;
  vz: number;
  rotation: number;
  health: number;
  maxHealth: number;
  radius: number;
  fireCooldown: number;
  stunTimer: number;
  strafeDir: number;
  spawnAnim: number;
}

export interface BossEntity {
  id: number;
  bossId: BossId;
  name: string;
  x: number;
  z: number;
  vx: number;
  vz: number;
  rotation: number;
  health: number;
  maxHealth: number;
  radius: number;
  phase: number;
  attackTimer: number;
  patternStep: number;
  dashTimer: number;
}

export interface AsteroidEntity {
  id: number;
  x: number;
  z: number;
  vx: number;
  vz: number;
  rx: number;
  ry: number;
  rotSpeedX: number;
  rotSpeedY: number;
  radius: number;
  health: number;
  maxHealth: number;
  isFragment: boolean;
}

export interface CollectibleEntity {
  id: number;
  type: CollectibleType;
  x: number;
  z: number;
  life: number;
  value: number;
}

export interface SimulationCallbacks {
  onWaveChange?: (wave: number, banner: string) => void;
  onKillFeed?: (label: string, color: string, sublabel?: string) => void;
  onGameOver?: (victory: boolean) => void;
}

export class GameSimulation {
  public mode: GameMode;
  public shipId: ShipId;
  public stats: ComputedShipStats;
  public callbacks: SimulationCallbacks;

  // Player state
  public playerX = 0;
  public playerZ = 0;
  public playerVx = 0;
  public playerVz = 0;
  public playerRotation = 0;
  public playerRadius = 1.9;
  public health: number;
  public shield: number;
  public boostEnergy: number;
  public isBoosting = false;
  public invulnTimer = 0;
  public damageFlash = 0;
  public cameraShake = 0;

  // Weapons & abilities
  public activeWeapon: WeaponId = 'plasma_cannon';
  public weaponCooldown = 0;
  public weaponLevelBonus = 0;
  public activeAbility: AbilityId;
  public abilityCooldownRemaining = 0;
  public abilityActiveRemaining = 0;
  public timeSlowFactor = 1;

  // Progression & score
  public score = 0;
  public creditsRun = 0;
  public xpRun = 0;
  public wave = 1;
  public enemiesDestroyed = 0;
  public elitesDestroyed = 0;
  public bossesDefeated = 0;
  public asteroidsDestroyed = 0;
  public combo = 0;
  public comboTimer = 0;
  public elapsedSeconds = 0;
  public timeRemaining = 0;
  public finished = false;
  public victory = false;

  // Entities
  public enemies: EnemyEntity[] = [];
  public boss: BossEntity | null = null;
  public asteroids: AsteroidEntity[] = [];
  public collectibles: CollectibleEntity[] = [];
  public projectiles: ObjectPool<ProjectileEntity>;
  public particles: ObjectPool<ParticleEntity>;

  private nextEntityId = 1;
  private pendingSpawnQueue: EnemyClass[] = [];
  private spawnTimer = 0;
  private waveClearDelay = 0;
  private asteroidRespawnTimer = 0;
  private targetAsteroidCount: number;

  constructor(params: {
    mode: GameMode;
    shipId: ShipId;
    stats: ComputedShipStats;
    ability: AbilityId;
    asteroidCount?: number;
    callbacks?: SimulationCallbacks;
  }) {
    this.mode = params.mode;
    this.shipId = params.shipId;
    this.stats = params.stats;
    this.activeAbility = params.ability;
    this.callbacks = params.callbacks ?? {};
    this.targetAsteroidCount = params.asteroidCount ?? 24;

    this.health = params.stats.maxHealth;
    this.shield = params.stats.maxShield;
    this.boostEnergy = params.stats.maxBoostEnergy;
    this.timeRemaining = params.mode === 'time_attack' ? TIME_ATTACK_DURATION_SECONDS : 0;

    this.projectiles = new ObjectPool<ProjectileEntity>(
      () => ({
        active: false,
        id: 0,
        fromPlayer: true,
        x: 0,
        z: 0,
        vx: 0,
        vz: 0,
        damage: 10,
        radius: 0.5,
        color: '#22d3ee',
        life: 0,
        maxLife: 1,
        homing: false,
        piercing: false,
        hitIds: new Set<number>(),
      }),
      60,
      260
    );

    this.particles = new ObjectPool<ParticleEntity>(
      () => ({
        active: false,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.5,
        size: 0.4,
        color: '#f97316',
      }),
      80,
      360
    );

    this.seedInitialAsteroids();
    this.startWave(1);
  }

  private seedInitialAsteroids(): void {
    for (let i = 0; i < this.targetAsteroidCount; i++) {
      this.spawnAsteroid(false);
    }
  }

  private spawnAsteroid(isFragment: boolean, originX?: number, originZ?: number): void {
    let x = originX ?? 0;
    let z = originZ ?? 0;
    if (originX === undefined || originZ === undefined) {
      const angle = Math.random() * Math.PI * 2;
      const dist = randomRange(26, ARENA_RADIUS - 10);
      x = Math.cos(angle) * dist;
      z = Math.sin(angle) * dist;
    }

    const radius = isFragment ? randomRange(1.2, 1.9) : randomRange(2.4, 4.8);
    const speed = isFragment ? randomRange(7, 13) : randomRange(2, 6);
    const dir = Math.random() * Math.PI * 2;
    const hp = radius * 14;

    this.asteroids.push({
      id: this.nextEntityId++,
      x,
      z,
      vx: Math.cos(dir) * speed,
      vz: Math.sin(dir) * speed,
      rx: Math.random() * Math.PI,
      ry: Math.random() * Math.PI,
      rotSpeedX: randomRange(-1.4, 1.4),
      rotSpeedY: randomRange(-1.4, 1.4),
      radius,
      health: hp,
      maxHealth: hp,
      isFragment,
    });
  }

  public startWave(waveNum: number): void {
    this.wave = waveNum;
    const plan = buildWavePlan(waveNum, this.mode);
    this.pendingSpawnQueue = [...plan.enemies];
    this.spawnTimer = 0.25;

    if (plan.bossId) {
      this.spawnBoss(plan.bossId);
      soundEngine.playBossIntro();
    }

    this.callbacks.onWaveChange?.(waveNum, plan.bannerText);
  }

  private spawnEnemy(enemyClass: EnemyClass): void {
    const arch = ENEMY_ARCHETYPES[enemyClass];
    const angle = Math.random() * Math.PI * 2;
    const spawnDist = randomRange(52, 78);
    const x = clamp(this.playerX + Math.cos(angle) * spawnDist, -ARENA_RADIUS + 8, ARENA_RADIUS - 8);
    const z = clamp(this.playerZ + Math.sin(angle) * spawnDist, -ARENA_RADIUS + 8, ARENA_RADIUS - 8);

    const scaleMult = 1 + (this.wave - 1) * 0.08;
    const maxHp = Math.round(arch.health * scaleMult);

    this.enemies.push({
      id: this.nextEntityId++,
      enemyClass,
      x,
      z,
      vx: 0,
      vz: 0,
      rotation: 0,
      health: maxHp,
      maxHealth: maxHp,
      radius: arch.radius,
      fireCooldown: randomRange(0.5, arch.fireCooldown),
      stunTimer: 0,
      strafeDir: Math.random() < 0.5 ? -1 : 1,
      spawnAnim: 1,
    });
  }

  private spawnBoss(bossId: BossId): void {
    const arch = BOSS_ARCHETYPES[bossId];
    const scaleMult = this.mode === 'boss_rush' ? 1 + (this.wave - 1) * 0.15 : 1 + Math.max(0, this.wave - 5) * 0.05;
    const maxHp = Math.round(arch.health * scaleMult);

    this.boss = {
      id: this.nextEntityId++,
      bossId,
      name: arch.name,
      x: clamp(this.playerX, -ARENA_RADIUS + 20, ARENA_RADIUS - 20),
      z: clamp(this.playerZ - 55, -ARENA_RADIUS + 15, ARENA_RADIUS - 15),
      vx: 0,
      vz: 0,
      rotation: 0,
      health: maxHp,
      maxHealth: maxHp,
      radius: arch.radius,
      phase: 1,
      attackTimer: 1.5,
      patternStep: 0,
      dashTimer: 0,
    };
  }

  public setWeapon(weapon: WeaponId): void {
    this.activeWeapon = weapon;
  }

  public triggerAbility(): boolean {
    const def = ABILITIES[this.activeAbility];
    if (this.abilityCooldownRemaining > 0) return false;
    if (this.boostEnergy < def.energyCost) return false;

    this.boostEnergy -= def.energyCost;
    this.abilityCooldownRemaining = def.cooldown * this.stats.abilityCooldownMultiplier;
    this.abilityActiveRemaining = def.duration * this.stats.abilityDurationMultiplier;

    if (this.activeAbility === 'emp_blast') {
      soundEngine.playShield();
      this.cameraShake = Math.max(this.cameraShake, 0.7);
      this.spawnExplosion(this.playerX, this.playerZ, '#38bdf8', 22);
      // Clear nearby enemy projectiles & damage/stun enemies within 36m
      this.projectiles.forEachActive((p) => {
        if (!p.fromPlayer && circlesOverlap(this.playerX, this.playerZ, 36, p.x, p.z, p.radius)) {
          p.active = false;
        }
      });
      for (const enemy of this.enemies) {
        if (circlesOverlap(this.playerX, this.playerZ, 36, enemy.x, enemy.z, enemy.radius)) {
          enemy.stunTimer = 2.6;
          enemy.health -= 75 * this.stats.damageMultiplier;
        }
      }
      if (this.boss && circlesOverlap(this.playerX, this.playerZ, 36, this.boss.x, this.boss.z, this.boss.radius)) {
        this.boss.health -= 120 * this.stats.damageMultiplier;
      }
    } else if (this.activeAbility === 'energy_shield') {
      soundEngine.playShield();
      this.shield = Math.min(this.stats.maxShield, this.shield + this.stats.maxShield * 0.45);
    } else if (this.activeAbility === 'missile_barrage') {
      soundEngine.playLaser(0.75);
      const count = 10;
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;
        this.spawnProjectile({
          fromPlayer: true,
          x: this.playerX + Math.sin(angle) * 2.5,
          z: this.playerZ - Math.cos(angle) * 2.5,
          vx: Math.sin(angle) * 48,
          vz: -Math.cos(angle) * 48,
          damage: 45 * this.stats.damageMultiplier,
          radius: 0.85,
          color: '#f97316',
          life: 2.8,
          homing: true,
          piercing: false,
        });
      }
    } else if (this.activeAbility === 'time_slow') {
      soundEngine.playShield();
      this.timeSlowFactor = 0.3;
    }

    return true;
  }

  public step(dtRaw: number, input: InputSnapshot, aimWorldX?: number, aimWorldZ?: number): void {
    if (this.finished) return;
    const dt = Math.min(dtRaw, 0.05);

    this.elapsedSeconds += dt;
    if (this.mode === 'time_attack') {
      this.timeRemaining = Math.max(0, this.timeRemaining - dt);
      if (this.timeRemaining <= 0) {
        this.finishRun(true);
        return;
      }
    }

    if (input.selectedWeaponHotbar) {
      this.activeWeapon = input.selectedWeaponHotbar;
    }
    if (input.specialPressed) {
      this.triggerAbility();
    }

    // Timers
    this.weaponCooldown = Math.max(0, this.weaponCooldown - dt);
    this.abilityCooldownRemaining = Math.max(0, this.abilityCooldownRemaining - dt);
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.damageFlash = Math.max(0, this.damageFlash - dt * 3.5);
    this.cameraShake = Math.max(0, this.cameraShake - dt * 2.8);

    if (this.abilityActiveRemaining > 0) {
      this.abilityActiveRemaining = Math.max(0, this.abilityActiveRemaining - dt);
      if (this.abilityActiveRemaining <= 0) {
        this.timeSlowFactor = 1;
      }
    } else {
      this.timeSlowFactor = 1;
    }

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    // Passive shield regeneration
    if (this.shield < this.stats.maxShield) {
      const regenMult =
        this.activeAbility === 'energy_shield' && this.abilityActiveRemaining > 0 ? 3.5 : 1;
      this.shield = Math.min(this.stats.maxShield, this.shield + this.stats.shieldRegen * regenMult * dt);
    }

    // Player movement with smooth acceleration & inertia
    const wantsBoost = input.boosting && (Math.abs(input.moveX) > 0.05 || Math.abs(input.moveY) > 0.05);
    if (wantsBoost && this.boostEnergy > 1) {
      if (!this.isBoosting) soundEngine.playBoost();
      this.isBoosting = true;
      this.boostEnergy = Math.max(0, this.boostEnergy - 28 * dt);
    } else {
      this.isBoosting = false;
      this.boostEnergy = Math.min(this.stats.maxBoostEnergy, this.boostEnergy + 16 * dt);
    }

    const speedMult = this.isBoosting ? 1.62 : 1;
    const targetVx = input.moveX * this.stats.moveSpeed * speedMult;
    const targetVz = -input.moveY * this.stats.moveSpeed * speedMult;
    const accel = 9.5 * dt;
    this.playerVx += (targetVx - this.playerVx) * Math.min(1, accel);
    this.playerVz += (targetVz - this.playerVz) * Math.min(1, accel);

    this.playerX += this.playerVx * dt;
    this.playerZ += this.playerVz * dt;

    // Keep ship inside circular sector arena
    const distFromCenter = Math.hypot(this.playerX, this.playerZ);
    if (distFromCenter > ARENA_RADIUS - 3) {
      const ratio = (ARENA_RADIUS - 3) / distFromCenter;
      this.playerX *= ratio;
      this.playerZ *= ratio;
    }

    // Aiming
    if (input.mobileAimAngle !== null) {
      this.playerRotation = lerpAngle(this.playerRotation, input.mobileAimAngle, dt * 14);
    } else if (aimWorldX !== undefined && aimWorldZ !== undefined) {
      const dx = aimWorldX - this.playerX;
      const dz = aimWorldZ - this.playerZ;
      if (dx * dx + dz * dz > 0.25) {
        const targetRot = Math.atan2(-dx, -dz);
        this.playerRotation = lerpAngle(this.playerRotation, targetRot, dt * 16);
      }
    }

    // Firing primary weapon
    if (input.firing && this.weaponCooldown <= 0) {
      this.fireActiveWeapon();
    }

    // Spawn queue
    if (this.pendingSpawnQueue.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        const nextClass = this.pendingSpawnQueue.shift()!;
        this.spawnEnemy(nextClass);
        this.spawnTimer = this.mode === 'boss_rush' ? 2.5 : 0.75;
      }
    }

    // Update enemies, boss, projectiles, asteroids, collectibles, particles
    const worldDt = dt * this.timeSlowFactor;
    this.updateEnemies(worldDt);
    this.updateBoss(worldDt);
    this.updateProjectiles(dt);
    this.updateAsteroids(dt);
    this.updateCollectibles(dt);
    this.updateParticles(dt);

    // Check wave completion
    if (this.pendingSpawnQueue.length === 0 && this.enemies.length === 0 && !this.boss) {
      this.waveClearDelay += dt;
      if (this.waveClearDelay >= 1.6) {
        this.waveClearDelay = 0;
        if (this.mode === 'boss_rush' && this.wave >= 3) {
          this.finishRun(true);
          return;
        }
        // Wave completion XP & credit bonus
        if (this.mode !== 'training') {
          this.xpRun += 40 + this.wave * 15;
          this.creditsRun += 25 + this.wave * 10;
        }
        this.startWave(this.wave + 1);
      }
    }
  }

  private fireActiveWeapon(): void {
    const weapon = WEAPONS[this.activeWeapon];
    const levelMult = 1 + this.weaponLevelBonus * 0.12;
    const isCrit = Math.random() < this.stats.critChance;
    const dmg = weapon.damage * this.stats.damageMultiplier * levelMult * (isCrit ? 1.75 : 1);
    const speed = weapon.projectileSpeed * this.stats.projectileSpeedMultiplier;

    this.weaponCooldown = weapon.cooldown / this.stats.fireRateMultiplier;
    soundEngine.playLaser(this.activeWeapon === 'railgun' ? 0.55 : this.activeWeapon === 'laser_blaster' ? 1.25 : 1);

    const forwardX = -Math.sin(this.playerRotation);
    const forwardZ = -Math.cos(this.playerRotation);
    const muzzleX = this.playerX + forwardX * 2.4;
    const muzzleZ = this.playerZ + forwardZ * 2.4;

    if (weapon.spreadCount && weapon.spreadAngle) {
      const half = (weapon.spreadCount - 1) / 2;
      for (let i = 0; i < weapon.spreadCount; i++) {
        const offset = ((i - half) / Math.max(1, half)) * (weapon.spreadAngle / 2);
        const angle = this.playerRotation + offset;
        this.spawnProjectile({
          fromPlayer: true,
          x: muzzleX,
          z: muzzleZ,
          vx: -Math.sin(angle) * speed,
          vz: -Math.cos(angle) * speed,
          damage: dmg,
          radius: weapon.radius,
          color: weapon.projectileColor,
          life: weapon.projectileLifetime,
          homing: false,
          piercing: false,
        });
      }
    } else {
      this.spawnProjectile({
        fromPlayer: true,
        x: muzzleX,
        z: muzzleZ,
        vx: forwardX * speed,
        vz: forwardZ * speed,
        damage: dmg,
        radius: weapon.radius,
        color: isCrit ? '#fde047' : weapon.projectileColor,
        life: weapon.projectileLifetime,
        homing: Boolean(weapon.homing),
        piercing: Boolean(weapon.piercing),
      });
    }
  }

  private spawnProjectile(opts: Omit<ProjectileEntity, 'active' | 'id' | 'maxLife' | 'hitIds'>): void {
    const p = this.projectiles.acquire();
    if (!p) return;
    p.id = this.nextEntityId++;
    p.fromPlayer = opts.fromPlayer;
    p.x = opts.x;
    p.z = opts.z;
    p.vx = opts.vx;
    p.vz = opts.vz;
    p.damage = opts.damage;
    p.radius = opts.radius;
    p.color = opts.color;
    p.life = opts.life;
    p.maxLife = opts.life;
    p.homing = opts.homing;
    p.piercing = opts.piercing;
    p.hitIds.clear();
  }

  public spawnExplosion(x: number, z: number, color: string, count = 12): void {
    for (let i = 0; i < count; i++) {
      const pt = this.particles.acquire();
      if (!pt) break;
      const angle = Math.random() * Math.PI * 2;
      const spd = randomRange(4, 18);
      pt.x = x;
      pt.y = randomRange(-0.5, 0.8);
      pt.z = z;
      pt.vx = Math.cos(angle) * spd;
      pt.vy = randomRange(-2, 3);
      pt.vz = Math.sin(angle) * spd;
      pt.maxLife = randomRange(0.28, 0.65);
      pt.life = pt.maxLife;
      pt.size = randomRange(0.28, 0.72);
      pt.color = color;
    }
  }

  private updateEnemies(dt: number): void {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const enemy = this.enemies[i];
      if (enemy.health <= 0) {
        this.handleEnemyKilled(enemy);
        this.enemies.splice(i, 1);
        continue;
      }

      if (enemy.spawnAnim > 0) {
        enemy.spawnAnim = Math.max(0, enemy.spawnAnim - dt * 2.5);
      }

      if (enemy.stunTimer > 0) {
        enemy.stunTimer -= dt;
        continue;
      }

      const arch = ENEMY_ARCHETYPES[enemy.enemyClass];
      const dx = this.playerX - enemy.x;
      const dz = this.playerZ - enemy.z;
      const dist = Math.max(0.01, Math.hypot(dx, dz));
      const nx = dx / dist;
      const nz = dz / dist;

      enemy.rotation = Math.atan2(-nx, -nz);

      // Movement patterns by class
      let desiredVx = 0;
      let desiredVz = 0;
      if (dist > arch.preferredDistance + 3) {
        desiredVx = nx * arch.speed;
        desiredVz = nz * arch.speed;
      } else if (dist < arch.preferredDistance - 4) {
        desiredVx = -nx * arch.speed * 0.65;
        desiredVz = -nz * arch.speed * 0.65;
      }

      // Strafe/flank for interceptors, scouts, elites
      if (enemy.enemyClass === 'interceptor' || enemy.enemyClass === 'scout' || enemy.enemyClass === 'elite') {
        const perpX = -nz * enemy.strafeDir;
        const perpZ = nx * enemy.strafeDir;
        const strafeWeight = enemy.enemyClass === 'interceptor' ? 0.95 : 0.6;
        desiredVx += perpX * arch.speed * strafeWeight;
        desiredVz += perpZ * arch.speed * strafeWeight;
      }

      enemy.vx += (desiredVx - enemy.vx) * Math.min(1, dt * 5);
      enemy.vz += (desiredVz - enemy.vz) * Math.min(1, dt * 5);
      enemy.x = clamp(enemy.x + enemy.vx * dt, -ARENA_RADIUS + 4, ARENA_RADIUS - 4);
      enemy.z = clamp(enemy.z + enemy.vz * dt, -ARENA_RADIUS + 4, ARENA_RADIUS - 4);

      // Enemy firing
      enemy.fireCooldown -= dt;
      if (enemy.fireCooldown <= 0 && dist < 68) {
        enemy.fireCooldown = arch.fireCooldown;
        if (enemy.enemyClass === 'elite') {
          // 3-way burst
          for (const offset of [-0.2, 0, 0.2]) {
            const ang = Math.atan2(nz, nx) + offset;
            this.spawnProjectile({
              fromPlayer: false,
              x: enemy.x,
              z: enemy.z,
              vx: Math.cos(ang) * arch.projectileSpeed,
              vz: Math.sin(ang) * arch.projectileSpeed,
              damage: arch.damage,
              radius: 0.6,
              color: arch.color,
              life: 2.3,
              homing: false,
              piercing: false,
            });
          }
        } else {
          this.spawnProjectile({
            fromPlayer: false,
            x: enemy.x,
            z: enemy.z,
            vx: nx * arch.projectileSpeed,
            vz: nz * arch.projectileSpeed,
            damage: arch.damage,
            radius: enemy.enemyClass === 'tank' ? 0.8 : 0.5,
            color: arch.color,
            life: 2.4,
            homing: false,
            piercing: false,
          });
        }
      }

      // Collision with player
      if (circlesOverlap(this.playerX, this.playerZ, this.playerRadius, enemy.x, enemy.z, enemy.radius)) {
        this.damagePlayer(18);
        enemy.health -= 40;
      }
    }
  }

  private updateBoss(dt: number): void {
    const boss = this.boss;
    if (!boss) return;

    if (boss.health <= 0) {
      this.handleBossKilled(boss);
      this.boss = null;
      return;
    }

    const arch = BOSS_ARCHETYPES[boss.bossId];
    const hpRatio = boss.health / boss.maxHealth;
    boss.phase = hpRatio < 0.35 ? 3 : hpRatio < 0.7 ? 2 : 1;

    const dx = this.playerX - boss.x;
    const dz = this.playerZ - boss.z;
    const dist = Math.max(0.01, Math.hypot(dx, dz));
    const nx = dx / dist;
    const nz = dz / dist;

    boss.rotation = Math.atan2(-nx, -nz);

    // Boss movement
    const preferred = boss.bossId === 'nebula_reaper' ? 24 : 34;
    let speed = arch.speed * (1 + (boss.phase - 1) * 0.22);
    if (boss.dashTimer > 0) {
      boss.dashTimer -= dt;
      speed *= 2.2;
    }

    if (dist > preferred) {
      boss.vx = nx * speed;
      boss.vz = nz * speed;
    } else {
      // Orbit player
      boss.vx = -nz * speed * 0.85;
      boss.vz = nx * speed * 0.85;
    }
    boss.x = clamp(boss.x + boss.vx * dt, -ARENA_RADIUS + 10, ARENA_RADIUS - 10);
    boss.z = clamp(boss.z + boss.vz * dt, -ARENA_RADIUS + 10, ARENA_RADIUS - 10);

    // Distinct Boss Attack Patterns
    boss.attackTimer -= dt;
    if (boss.attackTimer <= 0) {
      boss.patternStep++;
      const baseAngle = Math.atan2(nz, nx);

      if (boss.bossId === 'void_destroyer') {
        boss.attackTimer = boss.phase >= 2 ? 1.05 : 1.45;
        if (boss.patternStep % 2 === 0) {
          // 12-way radial burst
          for (let i = 0; i < 12; i++) {
            const ang = (i / 12) * Math.PI * 2 + boss.patternStep * 0.2;
            this.spawnProjectile({
              fromPlayer: false,
              x: boss.x,
              z: boss.z,
              vx: Math.cos(ang) * 32,
              vz: Math.sin(ang) * 32,
              damage: 18,
              radius: 0.9,
              color: '#ef4444',
              life: 3.0,
              homing: false,
              piercing: false,
            });
          }
        } else {
          // Heavy aimed 5-shot fan
          for (let i = -2; i <= 2; i++) {
            const ang = baseAngle + i * 0.16;
            this.spawnProjectile({
              fromPlayer: false,
              x: boss.x,
              z: boss.z,
              vx: Math.cos(ang) * 44,
              vz: Math.sin(ang) * 44,
              damage: 20,
              radius: 0.85,
              color: '#fca5a5',
              life: 2.6,
              homing: false,
              piercing: false,
            });
          }
        }
      } else if (boss.bossId === 'nebula_reaper') {
        boss.attackTimer = boss.phase >= 2 ? 0.9 : 1.25;
        if (boss.patternStep % 3 === 0) {
          boss.dashTimer = 0.7;
          // Homing seeker orbs
          for (const offset of [-0.5, 0.5]) {
            const ang = baseAngle + offset;
            this.spawnProjectile({
              fromPlayer: false,
              x: boss.x,
              z: boss.z,
              vx: Math.cos(ang) * 34,
              vz: Math.sin(ang) * 34,
              damage: 19,
              radius: 0.9,
              color: '#d946ef',
              life: 3.4,
              homing: true,
              piercing: false,
            });
          }
        } else {
          for (let i = -1; i <= 1; i++) {
            const ang = baseAngle + i * 0.14;
            this.spawnProjectile({
              fromPlayer: false,
              x: boss.x,
              z: boss.z,
              vx: Math.cos(ang) * 52,
              vz: Math.sin(ang) * 52,
              damage: 17,
              radius: 0.7,
              color: '#c084fc',
              life: 2.4,
              homing: false,
              piercing: false,
            });
          }
        }
      } else {
        // STAR EATER: Spiral barrages + area burst + scout summon in phase 3
        boss.attackTimer = boss.phase === 3 ? 0.65 : 0.95;
        const arms = boss.phase >= 2 ? 6 : 4;
        for (let i = 0; i < arms; i++) {
          const ang = (i / arms) * Math.PI * 2 + boss.patternStep * 0.45;
          this.spawnProjectile({
            fromPlayer: false,
            x: boss.x,
            z: boss.z,
            vx: Math.cos(ang) * 36,
            vz: Math.sin(ang) * 36,
            damage: 22,
            radius: 0.95,
            color: '#fbbf24',
            life: 3.2,
            homing: false,
            piercing: false,
          });
        }
        if (boss.phase === 3 && boss.patternStep % 5 === 0 && this.enemies.length < 4) {
          this.spawnEnemy('scout');
        }
      }
    }

    if (circlesOverlap(this.playerX, this.playerZ, this.playerRadius, boss.x, boss.z, boss.radius)) {
      this.damagePlayer(28);
    }
  }

  private updateProjectiles(dt: number): void {
    this.projectiles.forEachActive((p) => {
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        return;
      }

      // Homing steering
      if (p.homing) {
        let targetX: number | null = null;
        let targetZ: number | null = null;
        if (p.fromPlayer) {
          let bestDist = Infinity;
          if (this.boss) {
            bestDist = Math.hypot(this.boss.x - p.x, this.boss.z - p.z);
            targetX = this.boss.x;
            targetZ = this.boss.z;
          }
          for (const e of this.enemies) {
            const d = Math.hypot(e.x - p.x, e.z - p.z);
            if (d < bestDist) {
              bestDist = d;
              targetX = e.x;
              targetZ = e.z;
            }
          }
        } else {
          targetX = this.playerX;
          targetZ = this.playerZ;
        }

        if (targetX !== null && targetZ !== null) {
          const speed = Math.hypot(p.vx, p.vz);
          const desiredAngle = Math.atan2(targetZ - p.z, targetX - p.x);
          const curAngle = Math.atan2(p.vz, p.vx);
          const nextAngle = lerpAngle(curAngle, desiredAngle, dt * (p.fromPlayer ? 6.5 : 2.6));
          p.vx = Math.cos(nextAngle) * speed;
          p.vz = Math.sin(nextAngle) * speed;
        }
      }

      const stepDt = p.fromPlayer ? dt : dt * this.timeSlowFactor;
      p.x += p.vx * stepDt;
      p.z += p.vz * stepDt;

      if (p.fromPlayer) {
        // Hit Boss
        if (
          this.boss &&
          !p.hitIds.has(this.boss.id) &&
          circlesOverlap(p.x, p.z, p.radius, this.boss.x, this.boss.z, this.boss.radius)
        ) {
          this.boss.health -= p.damage;
          p.hitIds.add(this.boss.id);
          this.spawnExplosion(p.x, p.z, p.color, 4);
          if (!p.piercing) {
            p.active = false;
            return;
          }
        }

        // Hit Enemies
        for (const enemy of this.enemies) {
          if (
            !p.hitIds.has(enemy.id) &&
            circlesOverlap(p.x, p.z, p.radius, enemy.x, enemy.z, enemy.radius)
          ) {
            enemy.health -= p.damage;
            p.hitIds.add(enemy.id);
            this.spawnExplosion(p.x, p.z, p.color, 5);
            if (!p.piercing) {
              p.active = false;
              return;
            }
          }
        }

        // Hit Asteroids
        for (const ast of this.asteroids) {
          if (
            !p.hitIds.has(ast.id) &&
            circlesOverlap(p.x, p.z, p.radius, ast.x, ast.z, ast.radius)
          ) {
            ast.health -= p.damage;
            p.hitIds.add(ast.id);
            this.spawnExplosion(p.x, p.z, '#94a3b8', 3);
            if (!p.piercing) {
              p.active = false;
              return;
            }
          }
        }
      } else {
        // Enemy projectile hitting player
        if (circlesOverlap(p.x, p.z, p.radius, this.playerX, this.playerZ, this.playerRadius)) {
          this.damagePlayer(p.damage);
          p.active = false;
          this.spawnExplosion(p.x, p.z, p.color, 5);
        }
      }
    });
  }

  private updateAsteroids(dt: number): void {
    for (let i = this.asteroids.length - 1; i >= 0; i--) {
      const ast = this.asteroids[i];
      if (ast.health <= 0) {
        this.asteroidsDestroyed++;
        this.score += 35;
        soundEngine.playExplosion(0.5);
        this.spawnExplosion(ast.x, ast.z, '#94a3b8', 10);
        if (!ast.isFragment && ast.radius > 2.8) {
          this.spawnAsteroid(true, ast.x + 1.4, ast.z);
          this.spawnAsteroid(true, ast.x - 1.4, ast.z);
        }
        if (Math.random() < 0.35) {
          this.spawnCollectible(ast.x, ast.z, Math.random() < 0.65 ? 'credits' : 'shield');
        }
        this.asteroids.splice(i, 1);
        continue;
      }

      ast.x += ast.vx * dt;
      ast.z += ast.vz * dt;
      ast.rx += ast.rotSpeedX * dt;
      ast.ry += ast.rotSpeedY * dt;

      // Wrap asteroids inside arena
      if (Math.hypot(ast.x, ast.z) > ARENA_RADIUS) {
        ast.x *= -0.92;
        ast.z *= -0.92;
      }

      if (circlesOverlap(this.playerX, this.playerZ, this.playerRadius, ast.x, ast.z, ast.radius * 0.85)) {
        this.damagePlayer(14);
        ast.health = 0;
      }
    }

    this.asteroidRespawnTimer += dt;
    if (this.asteroidRespawnTimer >= 4 && this.asteroids.length < this.targetAsteroidCount) {
      this.asteroidRespawnTimer = 0;
      this.spawnAsteroid(false);
    }
  }

  private updateCollectibles(dt: number): void {
    for (let i = this.collectibles.length - 1; i >= 0; i--) {
      const c = this.collectibles[i];
      c.life -= dt;
      if (c.life <= 0) {
        this.collectibles.splice(i, 1);
        continue;
      }

      // Gentle magnetic pull within 12m
      const dx = this.playerX - c.x;
      const dz = this.playerZ - c.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 13 && dist > 0.1) {
        c.x += (dx / dist) * 22 * dt;
        c.z += (dz / dist) * 22 * dt;
      }

      if (dist < this.playerRadius + 1.6) {
        soundEngine.playPickup();
        this.applyCollectible(c);
        this.collectibles.splice(i, 1);
      }
    }
  }

  private applyCollectible(c: CollectibleEntity): void {
    if (c.type === 'credits') {
      if (this.mode !== 'training') this.creditsRun += c.value;
      this.score += 50;
      this.callbacks.onKillFeed?.(`+${c.value} Credits`, '#facc15');
    } else if (c.type === 'health') {
      this.health = Math.min(this.stats.maxHealth, this.health + c.value);
      this.callbacks.onKillFeed?.(`+${c.value} Hull Repair`, '#22c55e');
    } else if (c.type === 'shield') {
      this.shield = Math.min(this.stats.maxShield, this.shield + c.value);
      this.callbacks.onKillFeed?.(`+${c.value} Shield`, '#38bdf8');
    } else if (c.type === 'weapon_upgrade') {
      this.weaponLevelBonus = Math.min(5, this.weaponLevelBonus + 1);
      this.callbacks.onKillFeed?.(`Weapon Overclock +1`, '#f97316');
    } else if (c.type === 'xp') {
      if (this.mode !== 'training') this.xpRun += c.value;
      this.callbacks.onKillFeed?.(`+${c.value} XP`, '#c084fc');
    }
  }

  private spawnCollectible(x: number, z: number, forcedType?: CollectibleType): void {
    const roll = Math.random();
    const type: CollectibleType =
      forcedType ??
      (roll < 0.45
        ? 'credits'
        : roll < 0.65
          ? 'xp'
          : roll < 0.8
            ? 'shield'
            : roll < 0.93
              ? 'health'
              : 'weapon_upgrade');

    const value =
      type === 'credits'
        ? 18
        : type === 'xp'
          ? 25
          : type === 'health'
            ? 25
            : type === 'shield'
              ? 30
              : 1;

    this.collectibles.push({
      id: this.nextEntityId++,
      type,
      x,
      z,
      life: 16,
      value,
    });
  }

  private updateParticles(dt: number): void {
    this.particles.forEachActive((pt) => {
      pt.life -= dt;
      if (pt.life <= 0) {
        pt.active = false;
        return;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.z += pt.vz * dt;
    });
  }

  private handleEnemyKilled(enemy: EnemyEntity): void {
    const arch = ENEMY_ARCHETYPES[enemy.enemyClass];
    this.enemiesDestroyed++;
    if (enemy.enemyClass === 'elite') this.elitesDestroyed++;

    this.combo++;
    this.comboTimer = 3.5;
    const comboMult = 1 + Math.min(2, (this.combo - 1) * 0.1);

    this.score += Math.round(arch.scoreValue * comboMult);
    if (this.mode !== 'training') {
      this.creditsRun += arch.creditsValue;
      this.xpRun += arch.xpValue;
    }

    soundEngine.playExplosion(enemy.enemyClass === 'tank' || enemy.enemyClass === 'elite' ? 1.2 : 0.75);
    this.spawnExplosion(enemy.x, enemy.z, arch.color, 14);
    this.callbacks.onKillFeed?.(`${arch.name} Destroyed`, arch.color, `+${Math.round(arch.scoreValue * comboMult)} PTS`);

    if (Math.random() < 0.48) {
      this.spawnCollectible(enemy.x, enemy.z);
    }
  }

  private handleBossKilled(boss: BossEntity): void {
    const arch = BOSS_ARCHETYPES[boss.bossId];
    this.bossesDefeated++;
    this.enemiesDestroyed++;
    this.score += arch.scoreValue;
    if (this.mode !== 'training') {
      this.creditsRun += arch.creditsValue;
      this.xpRun += arch.xpValue;
    }
    this.cameraShake = 1.2;
    soundEngine.playExplosion(1.8);
    this.spawnExplosion(boss.x, boss.z, arch.color, 36);
    this.callbacks.onKillFeed?.(`${arch.name} DEFEATED!`, '#fbbf24', `+${arch.scoreValue} PTS`);

    for (let i = 0; i < 4; i++) {
      this.spawnCollectible(boss.x + randomRange(-5, 5), boss.z + randomRange(-5, 5));
    }
  }

  public damagePlayer(amount: number): void {
    if (this.finished || this.invulnTimer > 0) return;
    if (this.activeAbility === 'energy_shield' && this.abilityActiveRemaining > 0) {
      return;
    }

    this.invulnTimer = 0.25;
    this.damageFlash = 1;
    this.cameraShake = Math.max(this.cameraShake, 0.55);

    let remaining = amount;
    if (this.shield > 0) {
      const absorbed = Math.min(this.shield, remaining);
      this.shield -= absorbed;
      remaining -= absorbed;
    }

    if (remaining > 0) {
      this.health = Math.max(0, this.health - remaining);
    }

    if (this.health <= 0) {
      if (this.mode === 'training') {
        // Training mode restores hull instead of failing
        this.health = this.stats.maxHealth;
        this.shield = this.stats.maxShield;
        this.callbacks.onKillFeed?.('Hull Restored (Training)', '#38bdf8');
      } else {
        soundEngine.playExplosion(1.6);
        this.spawnExplosion(this.playerX, this.playerZ, '#22d3ee', 28);
        this.finishRun(false);
      }
    }
  }

  private finishRun(victory: boolean): void {
    this.finished = true;
    this.victory = victory;
    this.callbacks.onGameOver?.(victory);
  }
}
