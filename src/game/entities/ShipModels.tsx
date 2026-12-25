import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SHIPS } from '../../assets/ships';
import type { ShipId } from '../../types/game';

interface ShipMeshProps {
  shipId: ShipId;
  boosting?: boolean;
  shieldActive?: boolean;
  damagedFlash?: number;
}

export function ShipMesh({
  shipId,
  boosting = false,
  shieldActive = false,
  damagedFlash = 0,
}: ShipMeshProps) {
  const ship = SHIPS[shipId] ?? SHIPS.falcon;
  const thrusterLeftRef = useRef<THREE.Mesh>(null);
  const thrusterRightRef = useRef<THREE.Mesh>(null);
  const shieldRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const pulse = boosting ? 1.55 + Math.sin(t * 28) * 0.25 : 0.9 + Math.sin(t * 16) * 0.12;
    if (thrusterLeftRef.current) {
      thrusterLeftRef.current.scale.set(1, pulse, 1);
    }
    if (thrusterRightRef.current) {
      thrusterRightRef.current.scale.set(1, pulse, 1);
    }
    if (shieldRef.current) {
      shieldRef.current.rotation.y = t * 0.9;
      shieldRef.current.rotation.z = t * 0.5;
    }
  });

  const hullColor = damagedFlash > 0.1 ? '#f87171' : ship.primaryColor;
  const accent = ship.accentColor;
  const emissive = ship.emissiveColor;

  return (
    <group>
      {/* Main fuselage */}
      <mesh position={[0, 0, -0.2]} rotation={[-Math.PI / 2, 0, 0]} castShadow>
        <coneGeometry args={[shipId === 'titan' ? 1.15 : 0.85, 3.8, 6]} />
        <meshStandardMaterial
          color={hullColor}
          metalness={0.68}
          roughness={0.28}
          emissive={emissive}
          emissiveIntensity={damagedFlash > 0.1 ? 0.8 : 0.18}
        />
      </mesh>

      {/* Cockpit canopy */}
      <mesh position={[0, 0.42, -0.45]}>
        <sphereGeometry args={[0.45, 14, 12]} />
        <meshStandardMaterial
          color="#bae6fd"
          emissive="#38bdf8"
          emissiveIntensity={0.65}
          metalness={0.9}
          roughness={0.1}
        />
      </mesh>

      {/* Ship-specific wings & weapon attachments */}
      {shipId === 'falcon' && (
        <>
          <mesh position={[-1.4, -0.05, 0.55]} rotation={[0, 0.25, -0.08]} castShadow>
            <boxGeometry args={[2.2, 0.16, 1.1]} />
            <meshStandardMaterial color={accent} metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh position={[1.4, -0.05, 0.55]} rotation={[0, -0.25, 0.08]} castShadow>
            <boxGeometry args={[2.2, 0.16, 1.1]} />
            <meshStandardMaterial color={accent} metalness={0.7} roughness={0.3} />
          </mesh>
        </>
      )}

      {shipId === 'phantom' && (
        <>
          {/* Forward-swept stealth wings */}
          <mesh position={[-1.55, 0, 0.15]} rotation={[0, -0.42, 0.05]} castShadow>
            <boxGeometry args={[2.4, 0.12, 0.8]} />
            <meshStandardMaterial color={accent} metalness={0.8} roughness={0.2} />
          </mesh>
          <mesh position={[1.55, 0, 0.15]} rotation={[0, 0.42, -0.05]} castShadow>
            <boxGeometry args={[2.4, 0.12, 0.8]} />
            <meshStandardMaterial color={accent} metalness={0.8} roughness={0.2} />
          </mesh>
        </>
      )}

      {shipId === 'titan' && (
        <>
          {/* Heavy armor side pods */}
          <mesh position={[-1.45, 0, 0.3]} castShadow>
            <boxGeometry args={[1.15, 0.72, 2.5]} />
            <meshStandardMaterial color={accent} metalness={0.6} roughness={0.4} />
          </mesh>
          <mesh position={[1.45, 0, 0.3]} castShadow>
            <boxGeometry args={[1.15, 0.72, 2.5]} />
            <meshStandardMaterial color={accent} metalness={0.6} roughness={0.4} />
          </mesh>
        </>
      )}

      {shipId === 'viper' && (
        <>
          {/* Twin aggressive strike wings + dual cannons */}
          <mesh position={[-1.6, 0.05, 0.4]} rotation={[0, 0.38, 0]} castShadow>
            <boxGeometry args={[2.5, 0.14, 1.25]} />
            <meshStandardMaterial color={accent} metalness={0.75} roughness={0.25} />
          </mesh>
          <mesh position={[1.6, 0.05, 0.4]} rotation={[0, -0.38, 0]} castShadow>
            <boxGeometry args={[2.5, 0.14, 1.25]} />
            <meshStandardMaterial color={accent} metalness={0.75} roughness={0.25} />
          </mesh>
          <mesh position={[-2.2, 0.15, -0.4]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.12, 0.15, 1.8, 8]} />
            <meshStandardMaterial color="#f87171" emissive="#ef4444" emissiveIntensity={0.6} />
          </mesh>
          <mesh position={[2.2, 0.15, -0.4]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.12, 0.15, 1.8, 8]} />
            <meshStandardMaterial color="#f87171" emissive="#ef4444" emissiveIntensity={0.6} />
          </mesh>
        </>
      )}

      {shipId === 'nova' && (
        <>
          {/* Experimental quantum halo ring + split wings */}
          <mesh position={[0, 0.08, 0.35]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[2.0, 0.11, 8, 28]} />
            <meshStandardMaterial
              color={emissive}
              emissive={emissive}
              emissiveIntensity={0.85}
              metalness={0.8}
              roughness={0.2}
            />
          </mesh>
          <mesh position={[-1.4, -0.05, 0.4]} rotation={[0, 0.25, 0]} castShadow>
            <boxGeometry args={[2.0, 0.14, 1.0]} />
            <meshStandardMaterial color={accent} metalness={0.8} roughness={0.2} />
          </mesh>
          <mesh position={[1.4, -0.05, 0.4]} rotation={[0, -0.25, 0]} castShadow>
            <boxGeometry args={[2.0, 0.14, 1.0]} />
            <meshStandardMaterial color={accent} metalness={0.8} roughness={0.2} />
          </mesh>
        </>
      )}

      {/* Dual glowing engine exhaust plumes */}
      <mesh
        ref={thrusterLeftRef}
        position={[-0.55, 0, 2.05]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <coneGeometry args={[0.26, 1.4, 8]} />
        <meshBasicMaterial
          color={boosting ? '#ffffff' : emissive}
          transparent
          opacity={0.88}
        />
      </mesh>
      <mesh
        ref={thrusterRightRef}
        position={[0.55, 0, 2.05]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <coneGeometry args={[0.26, 1.4, 8]} />
        <meshBasicMaterial
          color={boosting ? '#ffffff' : emissive}
          transparent
          opacity={0.88}
        />
      </mesh>

      {/* Energy shield dome */}
      {shieldActive && (
        <mesh ref={shieldRef}>
          <icosahedronGeometry args={[3.1, 1]} />
          <meshBasicMaterial
            color="#22d3ee"
            wireframe
            transparent
            opacity={0.45}
          />
        </mesh>
      )}
    </group>
  );
}
