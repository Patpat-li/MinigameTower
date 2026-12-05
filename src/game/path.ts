import { CatmullRomCurve3, Vector3 } from 'three';

const CONTROL_POINTS = [
  [-10, -5.2], [-7.2, -5.2], [-4.2, -5.2], [-1.2, -5.2], [1.8, -5.2],
  [4, -4.6], [5.2, -3], [5.2, -1], [4, 0.5], [1.5, 1.4], [-1.5, 1.4],
  [-4.1, 1.6], [-5.4, 2.7], [-5.2, 4.4], [-3.2, 5.1], [-0.2, 5.1],
  [2.8, 5.1], [5.3, 4.5], [7, 3], [8.2, 1.4], [9.4, 0.5], [10.3, 0]
];

export interface PathPoint {
  x: number;
  z: number;
  tangentX: number;
  tangentZ: number;
  heading: number;
}

export interface BuildNode {
  id: number;
  x: number;
  z: number;
}

const curve = new CatmullRomCurve3(
  CONTROL_POINTS.map(([x, z]) => new Vector3(x, 0, z)),
  false,
  'centripetal'
);

export const PATH_LENGTH = curve.getLength();
export const PATH_TABLE_SAMPLES = 1024;
const pathTable = new Float32Array((PATH_TABLE_SAMPLES + 1) * 4);

for (let index = 0; index <= PATH_TABLE_SAMPLES; index++) {
  const u = index / PATH_TABLE_SAMPLES;
  const point = curve.getPointAt(u);
  const tangent = curve.getTangentAt(u);
  const offset = index * 4;
  pathTable[offset] = point.x;
  pathTable[offset + 1] = point.z;
  pathTable[offset + 2] = tangent.x;
  pathTable[offset + 3] = tangent.z;
}

export function samplePath(distance: number, target: PathPoint): PathPoint {
  const ratio = Math.max(0, Math.min(distance / PATH_LENGTH, 1)) * PATH_TABLE_SAMPLES;
  const index = Math.min(Math.floor(ratio), PATH_TABLE_SAMPLES - 1);
  const mix = ratio - index;
  const offset = index * 4;
  const tangentX = pathTable[offset + 2] + (pathTable[offset + 6] - pathTable[offset + 2]) * mix;
  const tangentZ = pathTable[offset + 3] + (pathTable[offset + 7] - pathTable[offset + 3]) * mix;
  target.x = pathTable[offset] + (pathTable[offset + 4] - pathTable[offset]) * mix;
  target.z = pathTable[offset + 1] + (pathTable[offset + 5] - pathTable[offset + 1]) * mix;
  target.tangentX = tangentX;
  target.tangentZ = tangentZ;
  target.heading = Math.atan2(tangentX, tangentZ);
  return target;
}

export function samplePathFraction(fraction: number, target: PathPoint): PathPoint {
  return samplePath(PATH_LENGTH * Math.max(0, Math.min(fraction, 1)), target);
}

const NODE_FRACTIONS = [0.07, 0.16, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 0.94];
export const BUILD_NODES: BuildNode[] = NODE_FRACTIONS.map((fraction, index) => {
  const point = samplePathFraction(fraction, { x: 0, z: 0, tangentX: 0, tangentZ: 0, heading: 0 });
  const side = index % 2 === 0 ? 1 : -1;
  return {
    id: index,
    x: point.x + point.tangentZ * 2.05 * side,
    z: point.z - point.tangentX * 2.05 * side
  };
});

export function getPathDecorations(spacing: number, sideOffset: number, sideMultiplier = 1): Array<{ x: number; z: number; yaw: number; side: number }> {
  const decorations: Array<{ x: number; z: number; yaw: number; side: number }> = [];
  const count = Math.floor(PATH_LENGTH / spacing);
  for (let index = 0; index <= count; index++) {
    const distance = index * spacing;
    const point = samplePath(distance, { x: 0, z: 0, tangentX: 0, tangentZ: 0, heading: 0 });
    const side = (Math.floor(distance / 7) % 2 === 0 ? 1 : -1) * sideMultiplier;
    decorations.push({
      x: point.x + point.tangentZ * sideOffset * side,
      z: point.z - point.tangentX * sideOffset * side,
      yaw: point.heading,
      side
    });
  }
  return decorations;
}
