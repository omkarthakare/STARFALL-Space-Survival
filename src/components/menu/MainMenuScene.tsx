import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import { StarfieldBackground } from '../../game/effects/StarfieldBackground';
import { ASTEROID_GEO, ASTEROID_MAT } from '../../game/entities/AsteroidModels';
import { ShipMesh } from '../../game/entities/ShipModels';
import { usePlayerStore } from '../../store/usePlayerStore';
import { useSettingsStore } from '../../store/useSettingsStore';
import { GRAPHICS_PRESETS } from '../../utils/constants';

function MenuShowcase() {
  const selectedShip = usePlayerStore((s) => s.selectedShip);
  const shipRef = useRef<THREE.Group>(null);
  const asteroidsRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (shipRef.current) {
      shipRef.current.rotation.y = Math.sin(t * 0.35) * 0.55 + 0.3;
      shipRef.current.position.y = Math.sin(t * 1.4) * 0.35;
      shipRef.current.rotation.z = Math.cos(t * 0.8) * 0.09;
    }
    if (asteroidsRef.current) {
      asteroidsRef.current.rotation.y += delta * 0.04;
    }
  });

  return (
    <>
      <StarfieldBackground speed={0.8} />
      <ambientLight intensity={0.65} color="#94a3b8" />
      <directionalLight position={[12, 18, 10]} intensity={1.8} color="#38bdf8" />
      <pointLight position={[-10, -4, 8]} intensity={1.2} color="#a855f7" />

      <group ref={shipRef} position={[3.2, 0, 0]} scale={1.35}>
        <ShipMesh shipId={selectedShip} />
      </group>

      <group ref={asteroidsRef}>
        {[
          [-9, 3, -10, 1.8],
          [-14, -4, -18, 2.5],
          [11, 5, -14, 1.5],
          [14, -5, -20, 2.9],
          [-4, 7, -22, 2.1],
        ].map(([x, y, z, s], idx) => (
          <mesh
            key={idx}
            geometry={ASTEROID_GEO}
            material={ASTEROID_MAT}
            position={[x, y, z]}
            scale={s}
            rotation={[idx, idx * 0.7, 0]}
          />
        ))}
      </group>
    </>
  );
}

export function MainMenuScene() {
  const quality = useSettingsStore((s) => s.graphicsQuality);
  const preset = GRAPHICS_PRESETS[quality];

  return (
    <div className="fixed inset-0 -z-10">
      <Canvas dpr={preset.dpr} camera={{ position: [0, 2.5, 11], fov: 46 }}>
        <MenuShowcase />
      </Canvas>
    </div>
  );
}
