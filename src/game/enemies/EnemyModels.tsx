import type { EnemyClass } from '../../types/game';

export interface EnemyArchetype {
  enemyClass: EnemyClass;
  name: string;
  health: number;
  speed: number;
  radius: number;
  preferredDistance: number;
  fireCooldown: number;
  projectileSpeed: number;
  damage: number;
  scoreValue: number;
  creditsValue: number;
  xpValue: number;
  color: string;
  emissive: string;
}

export const ENEMY_ARCHETYPES: Record<EnemyClass, EnemyArchetype> = {
  scout: {
    enemyClass: 'scout',
    name: 'Void Scout',
    health: 34,
    speed: 25,
    radius: 1.4,
    preferredDistance: 18,
    fireCooldown: 1.6,
    projectileSpeed: 38,
    damage: 9,
    scoreValue: 80,
    creditsValue: 12,
    xpValue: 18,
    color: '#fb7185',
    emissive: '#e11d48',
  },
  fighter: {
    enemyClass: 'fighter',
    name: 'Crimson Fighter',
    health: 65,
    speed: 19,
    radius: 1.8,
    preferredDistance: 24,
    fireCooldown: 1.35,
    projectileSpeed: 42,
    damage: 14,
    scoreValue: 140,
    creditsValue: 20,
    xpValue: 30,
    color: '#f97316',
    emissive: '#ea580c',
  },
  tank: {
    enemyClass: 'tank',
    name: 'Ironclad Dread',
    health: 175,
    speed: 11,
    radius: 2.7,
    preferredDistance: 30,
    fireCooldown: 1.9,
    projectileSpeed: 34,
    damage: 24,
    scoreValue: 280,
    creditsValue: 38,
    xpValue: 55,
    color: '#eab308',
    emissive: '#ca8a04',
  },
  interceptor: {
    enemyClass: 'interceptor',
    name: 'Shadow Interceptor',
    health: 52,
    speed: 29,
    radius: 1.5,
    preferredDistance: 15,
    fireCooldown: 1.05,
    projectileSpeed: 48,
    damage: 13,
    scoreValue: 180,
    creditsValue: 25,
    xpValue: 38,
    color: '#c084fc',
    emissive: '#9333ea',
  },
  elite: {
    enemyClass: 'elite',
    name: 'Abyssal Elite',
    health: 240,
    speed: 20,
    radius: 2.4,
    preferredDistance: 24,
    fireCooldown: 0.95,
    projectileSpeed: 50,
    damage: 20,
    scoreValue: 450,
    creditsValue: 65,
    xpValue: 95,
    color: '#ef4444',
    emissive: '#dc2626',
  },
};

export function EnemyModel({ enemyClass }: { enemyClass: EnemyClass }) {
  const arch = ENEMY_ARCHETYPES[enemyClass];

  if (enemyClass === 'scout') {
    return (
      <group>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.9, 2.5, 4]} />
          <meshStandardMaterial color={arch.color} emissive={arch.emissive} emissiveIntensity={0.4} metalness={0.6} roughness={0.3} />
        </mesh>
      </group>
    );
  }

  if (enemyClass === 'tank') {
    return (
      <group>
        <mesh>
          <boxGeometry args={[3.4, 1.3, 3.8]} />
          <meshStandardMaterial color={arch.color} emissive={arch.emissive} emissiveIntensity={0.3} metalness={0.7} roughness={0.35} />
        </mesh>
        <mesh position={[-1.9, 0.2, -0.5]}>
          <boxGeometry args={[0.8, 0.8, 2.8]} />
          <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[1.9, 0.2, -0.5]}>
          <boxGeometry args={[0.8, 0.8, 2.8]} />
          <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
        </mesh>
      </group>
    );
  }

  if (enemyClass === 'interceptor') {
    return (
      <group>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.75, 3.1, 3]} />
          <meshStandardMaterial color={arch.color} emissive={arch.emissive} emissiveIntensity={0.5} metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[-1.3, 0, 0.5]} rotation={[0, -0.5, 0]}>
          <boxGeometry args={[1.9, 0.12, 0.6]} />
          <meshStandardMaterial color="#4c1d95" metalness={0.8} roughness={0.25} />
        </mesh>
        <mesh position={[1.3, 0, 0.5]} rotation={[0, 0.5, 0]}>
          <boxGeometry args={[1.9, 0.12, 0.6]} />
          <meshStandardMaterial color="#4c1d95" metalness={0.8} roughness={0.25} />
        </mesh>
      </group>
    );
  }

  if (enemyClass === 'elite') {
    return (
      <group>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <octahedronGeometry args={[1.8, 0]} />
          <meshStandardMaterial color={arch.color} emissive={arch.emissive} emissiveIntensity={0.55} metalness={0.8} roughness={0.2} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[2.2, 0.16, 6, 16]} />
          <meshStandardMaterial color="#fca5a5" emissive="#ef4444" emissiveIntensity={0.8} />
        </mesh>
      </group>
    );
  }

  // Default fighter
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <coneGeometry args={[1.0, 2.9, 5]} />
        <meshStandardMaterial color={arch.color} emissive={arch.emissive} emissiveIntensity={0.35} metalness={0.65} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0, 0.4]}>
        <boxGeometry args={[3.4, 0.18, 0.9]} />
        <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.3} />
      </mesh>
    </group>
  );
}
