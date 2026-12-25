import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import { ShipMesh } from '../../game/entities/ShipModels';
import type { ShipId } from '../../types/game';

function RotatingShip({ shipId }: { shipId: ShipId }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state, delta) => {
    if (ref.current) {
      ref.current.rotation.y += delta * 0.7;
      ref.current.position.y = Math.sin(state.clock.elapsedTime * 2) * 0.18;
    }
  });
  return (
    <group ref={ref} scale={1.25}>
      <ShipMesh shipId={shipId} />
    </group>
  );
}

export function ShipPreview3D({ shipId }: { shipId: ShipId }) {
  return (
    <div className="h-64 sm:h-80 w-full rounded-2xl overflow-hidden border border-cyan-500/25 bg-space-950/80">
      <Canvas camera={{ position: [0, 3.2, 7.2], fov: 42 }}>
        <color attach="background" args={['#040817']} />
        <ambientLight intensity={0.75} />
        <directionalLight position={[6, 10, 6]} intensity={1.8} color="#38bdf8" />
        <pointLight position={[-6, -2, -4]} intensity={1.2} color="#a855f7" />
        <RotatingShip shipId={shipId} />
      </Canvas>
    </div>
  );
}
