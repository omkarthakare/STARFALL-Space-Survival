import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GRAPHICS_PRESETS } from '../../utils/constants';
import { useSettingsStore } from '../../store/useSettingsStore';

export function StarfieldBackground({ speed = 1 }: { speed?: number }) {
  const quality = useSettingsStore((s) => s.graphicsQuality);
  const preset = GRAPHICS_PRESETS[quality];

  const starsRef = useRef<THREE.Points>(null);
  const nebulaGroupRef = useRef<THREE.Group>(null);

  const starGeometry = useMemo(() => {
    const count = preset.starCount;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const palette = [
      new THREE.Color('#e2e8f0'),
      new THREE.Color('#38bdf8'),
      new THREE.Color('#a855f7'),
      new THREE.Color('#67e8f9'),
    ];

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      positions[i3] = (Math.random() - 0.5) * 420;
      positions[i3 + 1] = -8 - Math.random() * 110;
      positions[i3 + 2] = (Math.random() - 0.5) * 420;

      const c = palette[i % palette.length];
      colors[i3] = c.r;
      colors[i3 + 1] = c.g;
      colors[i3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, [preset.starCount]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (starsRef.current) {
      starsRef.current.rotation.y += dt * 0.012 * speed;
    }
    if (nebulaGroupRef.current) {
      nebulaGroupRef.current.rotation.y -= dt * 0.008 * speed;
    }
  });

  return (
    <group>
      <color attach="background" args={['#030612']} />
      <fog attach="fog" args={['#030612', 120, 320]} />

      {/* Deep starfield */}
      <points ref={starsRef} geometry={starGeometry}>
        <pointsMaterial
          size={1.25}
          vertexColors
          transparent
          opacity={0.9}
          sizeAttenuation
          depthWrite={false}
        />
      </points>

      {/* Volumetric glowing cyan/blue & purple nebula clouds */}
      <group ref={nebulaGroupRef} position={[0, -35, 0]}>
        <mesh position={[-75, -18, -60]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[85, 32]} />
          <meshBasicMaterial
            color="#0e7490"
            transparent
            opacity={0.14}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
        <mesh position={[80, -25, 45]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[95, 32]} />
          <meshBasicMaterial
            color="#6b21a8"
            transparent
            opacity={0.14}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
        <mesh position={[15, -30, -90]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[110, 32]} />
          <meshBasicMaterial
            color="#1d4ed8"
            transparent
            opacity={0.11}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      </group>
    </group>
  );
}
