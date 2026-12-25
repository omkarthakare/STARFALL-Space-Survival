export function circlesOverlap(
  x1: number,
  z1: number,
  r1: number,
  x2: number,
  z2: number,
  r2: number
): boolean {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const combined = r1 + r2;
  return dx * dx + dz * dz <= combined * combined;
}
