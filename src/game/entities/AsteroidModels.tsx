import * as THREE from 'three';

// Shared lightweight icosahedron geometry for asteroids to minimize GPU allocations
export const ASTEROID_GEO = new THREE.DodecahedronGeometry(1, 1);

export const ASTEROID_MAT = new THREE.MeshStandardMaterial({
  color: '#64748b',
  roughness: 0.88,
  metalness: 0.15,
  flatShading: true,
});
