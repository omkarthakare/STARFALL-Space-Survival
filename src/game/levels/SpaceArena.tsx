import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { ABILITIES, WEAPONS } from '../../assets/weapons';
import type { InputSnapshot } from '../../hooks/useInput';
import { useGameStore } from '../../store/useGameStore';
import { usePlayerStore } from '../../store/usePlayerStore';
import { useSettingsStore } from '../../store/useSettingsStore';
import type { GameMode, WeaponId } from '../../types/game';
import { ARENA_RADIUS, GRAPHICS_PRESETS } from '../../utils/constants';
import { computeShipStats } from '../../utils/progression';
import { GameSimulation } from '../core/GameSimulation';
import { StarfieldBackground } from '../effects/StarfieldBackground';
import { BossModel } from '../enemies/BossModels';
import { EnemyModel } from '../enemies/EnemyModels';
import { ASTEROID_GEO, ASTEROID_MAT } from '../entities/AsteroidModels';
import { COLLECTIBLE_CONFIG } from '../entities/CollectibleModels';
import { ShipMesh } from '../entities/ShipModels';

interface ArenaSceneProps {
  mode: GameMode;
  pollInput: () => InputSnapshot;
  simRef: React.MutableRefObject<GameSimulation | null>;
  onFinish: (victory: boolean) => void;
}

const MAX_RENDER_PROJECTILES = 260;
const MAX_RENDER_PARTICLES = 360;

function ArenaScene({ mode, pollInput, simRef, onFinish }: ArenaSceneProps) {
  const { camera } = useThree();
  const status = useGameStore((s) => s.status);
  const activeWeaponFromHud = useGameStore((s) => s.activeWeapon);
  const quality = useSettingsStore((s) => s.graphicsQuality);
  const shakeEnabled = useSettingsStore((s) => s.cameraShakeEnabled);
  const preset = GRAPHICS_PRESETS[quality];

  const selectedShip = usePlayerStore((s) => s.selectedShip);
  const selectedAbility = usePlayerStore((s) => s.selectedAbility);
  const upgrades = usePlayerStore((s) => s.upgrades);

  const playerGroupRef = useRef<THREE.Group>(null);
  const projMeshRef = useRef<THREE.InstancedMesh>(null);
  const partMeshRef = useRef<THREE.InstancedMesh>(null);
  const empRingRef = useRef<THREE.Mesh>(null);
  const hudSyncAccumRef = useRef(0);

  // React-synced arrays for active enemies, asteroids, collectibles, boss
  const [renderTick, setRenderTick] = useState(0);

  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const groundPlane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), []);
  const aimPoint = useMemo(() => new THREE.Vector3(), []);
  const ndcVec = useMemo(() => new THREE.Vector2(), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tempColor = useMemo(() => new THREE.Color(), []);

  useEffect(() => {
    const stats = computeShipStats(selectedShip, upgrades);
    const sim = new GameSimulation({
      mode,
      shipId: selectedShip,
      stats,
      ability: selectedAbility,
      asteroidCount: preset.asteroidCount,
      callbacks: {
        onWaveChange: (_wave, banner) => {
          useGameStore.getState().setWaveBanner(banner);
          setTimeout(() => {
            useGameStore.getState().setWaveBanner(null);
          }, 2600);
        },
        onKillFeed: (label, color, sublabel) => {
          useGameStore.getState().pushKillFeed(label, color, sublabel);
        },
        onGameOver: (victory) => {
          onFinish(victory);
        },
      },
    });
    simRef.current = sim;

    return () => {
      simRef.current = null;
    };
  }, [mode, selectedShip, selectedAbility, upgrades, preset.asteroidCount, simRef, onFinish]);

  // Sync HUD-selected weapon back into simulation
  useEffect(() => {
    if (simRef.current && simRef.current.activeWeapon !== activeWeaponFromHud) {
      simRef.current.setWeapon(activeWeaponFromHud);
    }
  }, [activeWeaponFromHud, simRef]);

  useFrame((_, delta) => {
    const sim = simRef.current;
    if (!sim || status !== 'playing') return;

    const input = pollInput();

    // Raycast mouse aim onto XZ plane
    ndcVec.set(input.aimNdcX, input.aimNdcY);
    raycaster.setFromCamera(ndcVec, camera);
    const hit = raycaster.ray.intersectPlane(groundPlane, aimPoint);

    sim.step(delta, input, hit ? aimPoint.x : undefined, hit ? aimPoint.z : undefined);

    // Update player transform
    if (playerGroupRef.current) {
      playerGroupRef.current.position.set(sim.playerX, 0, sim.playerZ);
      playerGroupRef.current.rotation.y = sim.playerRotation;
      // Subtle banking roll when strafing
      playerGroupRef.current.rotation.z = THREE.MathUtils.lerp(
        playerGroupRef.current.rotation.z,
        -sim.playerVx * 0.012,
        0.15
      );
    }

    // Smooth third-person camera following + boss cinematic framing + camera shake
    const bossExtraHeight = sim.boss ? 9 : 0;
    const bossExtraBack = sim.boss ? 8 : 0;
    const shakeAmt = shakeEnabled ? sim.cameraShake * 0.8 : 0;
    const shakeX = (Math.random() - 0.5) * shakeAmt;
    const shakeZ = (Math.random() - 0.5) * shakeAmt;

    const targetCamX = sim.playerX + shakeX;
    const targetCamY = 34 + bossExtraHeight;
    const targetCamZ = sim.playerZ + 26 + bossExtraBack + shakeZ;

    camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetCamX, 0.12);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetCamY, 0.08);
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetCamZ, 0.12);
    camera.lookAt(sim.playerX, 0, sim.playerZ - (sim.boss ? 4 : 2));

    // Update instanced projectiles
    if (projMeshRef.current) {
      const allProj = sim.projectiles.getAll();
      let count = 0;
      for (let i = 0; i < allProj.length && count < MAX_RENDER_PROJECTILES; i++) {
        const p = allProj[i];
        if (!p.active) continue;
        dummy.position.set(p.x, 0.2, p.z);
        dummy.rotation.set(0, Math.atan2(p.vx, p.vz), 0);
        dummy.scale.set(p.radius, p.radius, p.radius * 2.1);
        dummy.updateMatrix();
        projMeshRef.current.setMatrixAt(count, dummy.matrix);
        tempColor.set(p.color);
        projMeshRef.current.setColorAt(count, tempColor);
        count++;
      }
      projMeshRef.current.count = count;
      projMeshRef.current.instanceMatrix.needsUpdate = true;
      if (projMeshRef.current.instanceColor) {
        projMeshRef.current.instanceColor.needsUpdate = true;
      }
    }

    // Update instanced explosion particles
    if (partMeshRef.current) {
      const allPart = sim.particles.getAll();
      let count = 0;
      for (let i = 0; i < allPart.length && count < MAX_RENDER_PARTICLES; i++) {
        const pt = allPart[i];
        if (!pt.active) continue;
        const scale = pt.size * Math.max(0.1, pt.life / pt.maxLife);
        dummy.position.set(pt.x, pt.y, pt.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(scale, scale, scale);
        dummy.updateMatrix();
        partMeshRef.current.setMatrixAt(count, dummy.matrix);
        tempColor.set(pt.color);
        partMeshRef.current.setColorAt(count, tempColor);
        count++;
      }
      partMeshRef.current.count = count;
      partMeshRef.current.instanceMatrix.needsUpdate = true;
      if (partMeshRef.current.instanceColor) {
        partMeshRef.current.instanceColor.needsUpdate = true;
      }
    }

    // EMP ring pulse
    if (empRingRef.current) {
      if (sim.activeAbility === 'emp_blast' && sim.abilityActiveRemaining > 0) {
        empRingRef.current.visible = true;
        empRingRef.current.position.set(sim.playerX, 0.1, sim.playerZ);
        const progress = 1 - sim.abilityActiveRemaining / (ABILITIES.emp_blast.duration * sim.stats.abilityDurationMultiplier);
        const s = 1 + Math.min(1, progress * 2.5) * 34;
        empRingRef.current.scale.set(s, s, 1);
      } else {
        empRingRef.current.visible = false;
      }
    }

    // Throttled HUD & entity list refresh (~15 Hz)
    hudSyncAccumRef.current += delta;
    if (hudSyncAccumRef.current >= 0.065) {
      hudSyncAccumRef.current = 0;
      const weaponDef = WEAPONS[sim.activeWeapon];
      const abilityDef = ABILITIES[sim.activeAbility];
      useGameStore.getState().syncHudSnapshot({
        health: sim.health,
        maxHealth: sim.stats.maxHealth,
        shield: sim.shield,
        maxShield: sim.stats.maxShield,
        boostEnergy: sim.boostEnergy,
        maxBoostEnergy: sim.stats.maxBoostEnergy,
        score: sim.score,
        creditsRun: sim.creditsRun,
        xpRun: sim.xpRun,
        wave: sim.wave,
        enemiesRemaining: sim.enemies.length + (sim.boss ? 1 : 0),
        enemiesDestroyed: sim.enemiesDestroyed,
        elitesDestroyed: sim.elitesDestroyed,
        bossesDefeated: sim.bossesDefeated,
        asteroidsDestroyed: sim.asteroidsDestroyed,
        combo: sim.combo,
        comboTimer: sim.comboTimer,
        elapsedSeconds: sim.elapsedSeconds,
        timeRemaining: sim.timeRemaining,
        activeWeapon: sim.activeWeapon as WeaponId,
        weaponCooldownProgress: Math.min(1, sim.weaponCooldown / weaponDef.cooldown),
        activeAbility: sim.activeAbility,
        abilityCooldownRemaining: sim.abilityCooldownRemaining,
        abilityCooldownTotal: abilityDef.cooldown * sim.stats.abilityCooldownMultiplier,
        abilityActiveRemaining: sim.abilityActiveRemaining,
        weaponLevelBonus: sim.weaponLevelBonus,
        damageFlash: sim.damageFlash,
        activeBoss: sim.boss
          ? {
              id: sim.boss.bossId,
              name: sim.boss.name,
              health: Math.max(0, sim.boss.health),
              maxHealth: sim.boss.maxHealth,
              phase: sim.boss.phase,
            }
          : null,
      });
      setRenderTick((t) => (t + 1) % 10000);
    }
  });

  const sim = simRef.current;
  void renderTick;

  return (
    <>
      <StarfieldBackground speed={sim?.timeSlowFactor ?? 1} />

      {/* Balanced Sci-Fi Lighting */}
      <ambientLight intensity={0.65} color="#94a3b8" />
      <directionalLight position={[35, 65, 25]} intensity={1.55} color="#e0f2fe" castShadow={preset.shadows} />
      <pointLight position={[-40, 20, -40]} intensity={1.1} color="#a855f7" distance={180} />

      {/* Sector Perimeter Ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, 0]}>
        <ringGeometry args={[ARENA_RADIUS - 0.8, ARENA_RADIUS + 0.8, 72]} />
        <meshBasicMaterial color="#0ea5e9" transparent opacity={0.38} side={THREE.DoubleSide} />
      </mesh>

      {/* Player Ship */}
      <group ref={playerGroupRef}>
        <ShipMesh
          shipId={selectedShip}
          boosting={sim?.isBoosting ?? false}
          shieldActive={
            Boolean(sim && sim.activeAbility === 'energy_shield' && sim.abilityActiveRemaining > 0)
          }
          damagedFlash={sim?.damageFlash ?? 0}
        />
      </group>

      {/* EMP Shockwave Ring */}
      <mesh ref={empRingRef} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.82, 1, 36]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.7} side={THREE.DoubleSide} />
      </mesh>

      {/* Enemies */}
      {sim?.enemies.map((e) => (
        <group
          key={e.id}
          position={[e.x, 0, e.z]}
          rotation={[0, e.rotation, 0]}
          scale={1 - e.spawnAnim * 0.5}
        >
          <EnemyModel enemyClass={e.enemyClass} />
          {/* World-space health bar */}
          <mesh position={[0, 2.3, 0]}>
            <planeGeometry args={[2.6, 0.28]} />
            <meshBasicMaterial color="#0f172a" />
          </mesh>
          <mesh position={[-(1 - Math.max(0, e.health / e.maxHealth)) * 1.25, 2.3, 0.02]}>
            <planeGeometry args={[2.5 * Math.max(0.01, e.health / e.maxHealth), 0.2]} />
            <meshBasicMaterial color={e.stunTimer > 0 ? '#38bdf8' : '#ef4444'} />
          </mesh>
        </group>
      ))}

      {/* Boss */}
      {sim?.boss && (
        <group
          position={[sim.boss.x, 0, sim.boss.z]}
          rotation={[0, sim.boss.rotation, 0]}
        >
          <BossModel bossId={sim.boss.bossId} phase={sim.boss.phase} />
        </group>
      )}

      {/* Asteroids */}
      {sim?.asteroids.map((ast) => (
        <mesh
          key={ast.id}
          geometry={ASTEROID_GEO}
          material={ASTEROID_MAT}
          position={[ast.x, 0, ast.z]}
          rotation={[ast.rx, ast.ry, 0]}
          scale={[ast.radius, ast.radius * 0.85, ast.radius]}
        />
      ))}

      {/* Collectibles */}
      {sim?.collectibles.map((c) => {
        const cfg = COLLECTIBLE_CONFIG[c.type];
        return (
          <mesh key={c.id} position={[c.x, 0.4, c.z]} rotation={[0.5, c.life * 2.2, 0.3]}>
            <octahedronGeometry args={[0.95, 0]} />
            <meshStandardMaterial
              color={cfg.color}
              emissive={cfg.emissive}
              emissiveIntensity={0.85}
              metalness={0.5}
              roughness={0.2}
            />
          </mesh>
        );
      })}

      {/* Pooled Instanced Projectiles */}
      <instancedMesh
        ref={projMeshRef}
        args={[undefined, undefined, MAX_RENDER_PROJECTILES]}
        frustumCulled={false}
      >
        <boxGeometry args={[0.45, 0.45, 0.9]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>

      {/* Pooled Instanced Explosion Particles */}
      <instancedMesh
        ref={partMeshRef}
        args={[undefined, undefined, MAX_RENDER_PARTICLES]}
        frustumCulled={false}
      >
        <icosahedronGeometry args={[0.8, 0]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </>
  );
}

interface SpaceArenaProps {
  mode: GameMode;
  pollInput: () => InputSnapshot;
  simRef: React.MutableRefObject<GameSimulation | null>;
  onFinish: (victory: boolean) => void;
}

export function SpaceArena({ mode, pollInput, simRef, onFinish }: SpaceArenaProps) {
  const quality = useSettingsStore((s) => s.graphicsQuality);
  const preset = GRAPHICS_PRESETS[quality];

  return (
    <div className="absolute inset-0 w-full h-full">
      <Canvas
        dpr={preset.dpr}
        shadows={preset.shadows}
        camera={{ position: [0, 34, 26], fov: 50, near: 0.5, far: 500 }}
        gl={{ antialias: quality !== 'low', powerPreference: 'high-performance' }}
      >
        <ArenaScene mode={mode} pollInput={pollInput} simRef={simRef} onFinish={onFinish} />
      </Canvas>
    </div>
  );
}
