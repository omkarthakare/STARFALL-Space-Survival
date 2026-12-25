import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import type { BossId } from '../../types/game';

export interface BossArchetype {
  id: BossId;
  name: string;
  subtitle: string;
  health: number;
  speed: number;
  radius: number;
  scoreValue: number;
  creditsValue: number;
  xpValue: number;
  color: string;
  emissive: string;
}

export const BOSS_ARCHETYPES: Record<BossId, BossArchetype> = {
  void_destroyer: {
    id: 'void_destroyer',
    name: 'VOID DESTROYER',
    subtitle: 'Heavy Siege Battleship',
    health: 1550,
    speed: 12,
    radius: 6.2,
    scoreValue: 2500,
    creditsValue: 350,
    xpValue: 400,
    color: '#ef4444',
    emissive: '#991b1b',
  },
  nebula_reaper: {
    id: 'nebula_reaper',
    name: 'NEBULA REAPER',
    subtitle: 'Phase-Shift Hunter',
    health: 2450,
    speed: 22,
    radius: 5.5,
    scoreValue: 4500,
    creditsValue: 550,
    xpValue: 650,
    color: '#a855f7',
    emissive: '#6b21a8',
  },
  star_eater: {
    id: 'star_eater',
    name: 'STAR EATER',
    subtitle: 'Omega Dreadnought',
    health: 3900,
    speed: 16,
    radius: 7.4,
    scoreValue: 8000,
    creditsValue: 1000,
    xpValue: 1200,
    color: '#f59e0b',
    emissive: '#b45309',
  },
};

export function BossModel({ bossId, phase }: { bossId: BossId; phase: number }) {
  const ringRef = useRef<THREE.Mesh>(null);
  const arch = BOSS_ARCHETYPES[bossId];

  useFrame((_, delta) => {
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * (1.1 + phase * 0.5);
    }
  });

  if (bossId === 'void_destroyer') {
    return (
      <group>
        <mesh>
          <boxGeometry args={[6.5, 2.2, 10.5]} />
          <meshStandardMaterial color={arch.color} emissive={arch.emissive} emissiveIntensity={0.45} metalness={0.75} roughness={0.3} />
        </mesh>
        <mesh position={[-4.5, 0, 0.8]}>
          <boxGeometry args={[2.5, 1.4, 7.5]} />
          <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.25} />
        </mesh>
        <mesh position={[4.5, 0, 0.8]}>
          <boxGeometry args={[2.5, 1.4, 7.5]} />
          <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.25} />
        </mesh>
        <mesh position={[0, 1.4, -1.5]}>
          <sphereGeometry args={[1.6, 14, 12]} />
          <meshStandardMaterial color="#fca5a5" emissive="#ef4444" emissiveIntensity={0.9} />
        </mesh>
      </group>
    );
  }

  if (bossId === 'nebula_reaper') {
    return (
      <group>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <coneGeometry args={[3.4, 9.5, 6]} />
          <meshStandardMaterial color={arch.color} emissive={arch.emissive} emissiveIntensity={0.6} metalness={0.8} roughness={0.2} />
        </mesh>
        <mesh position={[-4.8, 0, 1.5]} rotation={[0, -0.5, 0]}>
          <boxGeometry args={[6.2, 0.4, 2.1]} />
          <meshStandardMaterial color="#3b0764" metalness={0.85} roughness={0.2} />
        </mesh>
        <mesh position={[4.8, 0, 1.5]} rotation={[0, 0.5, 0]}>
          <boxGeometry args={[6.2, 0.4, 2.1]} />
          <meshStandardMaterial color="#3b0764" metalness={0.85} roughness={0.2} />
        </mesh>
        <mesh ref={ringRef} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[5.2, 0.25, 8, 24]} />
          <meshStandardMaterial color="#e879f9" emissive="#d946ef" emissiveIntensity={0.9} />
        </mesh>
      </group>
    );
  }

  // STAR EATER
  return (
    <group>
      <mesh>
        <icosahedronGeometry args={[4.4, 1]} />
        <meshStandardMaterial color="#1e1b4b" emissive={arch.emissive} emissiveIntensity={0.55 + phase * 0.2} metalness={0.85} roughness={0.2} />
      </mesh>
      <mesh ref={ringRef} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[6.8, 0.45, 10, 32]} />
        <meshStandardMaterial color="#fbbf24" emissive="#f59e0b" emissiveIntensity={0.95} />
      </mesh>
      <mesh rotation={[Math.PI / 3, 0.6, 0]}>
        <torusGeometry args={[5.8, 0.25, 8, 28]} />
        <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={0.85} />
      </mesh>
    </group>
  );
}
