import { THREE } from '@mandervia/engine';

export type Point2D = readonly [number, number];

export interface RoadSegment {
  readonly x1: number;
  readonly z1: number;
  readonly x2: number;
  readonly z2: number;
  readonly width: number;
  /** Direction angle along the segment (radians for rotation.y) */
  readonly angle: number;
}

export interface SplineRoadOptions {
  points: readonly Point2D[];
  width: number;
  closed?: boolean;
  /** Samples per control segment (higher = smoother curves) */
  samplesPerSegment?: number;
  surfaceMat: THREE.Material;
  curbMat: THREE.Material;
  curbExtraWidth?: number;
  surfaceY?: number;
  curbY?: number;
}

function buildRibbonGeometry(
  pts: readonly THREE.Vector3[],
  width: number,
  y: number,
  closed: boolean
): THREE.BufferGeometry {
  const count = pts.length;
  const hw = width / 2;
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < count; i++) {
    const prev = pts[i === 0 ? (closed ? count - 2 : 0) : i - 1];
    const next = pts[i === count - 1 ? (closed ? 1 : count - 1) : i + 1];

    let tx = next.x - prev.x;
    let tz = next.z - prev.z;
    const len = Math.hypot(tx, tz) || 1;
    tx /= len;
    tz /= len;

    // Perpendicular in XZ plane
    const nx = -tz;
    const nz = tx;

    const p = pts[i];
    positions.push(p.x + nx * hw, y, p.z + nz * hw);
    positions.push(p.x - nx * hw, y, p.z - nz * hw);
    normals.push(0, 1, 0, 0, 1, 0);
  }

  for (let i = 0; i < count - 1; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    // CCW when viewed from +Y looking down onto XZ
    indices.push(a, c, b);
    indices.push(b, c, d);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setIndex(indices);
  return geo;
}

/**
 * Generates a smooth curved road ribbon (curb + surface) along a Catmull-Rom spline
 * and returns fine line segments for exact street-clearance and building alignment.
 */
export function addSplineRoad(
  parent: THREE.Object3D,
  options: SplineRoadOptions
): RoadSegment[] {
  const {
    points,
    width,
    closed = false,
    samplesPerSegment = 8,
    surfaceMat,
    curbMat,
    curbExtraWidth = 0.7,
    surfaceY = 0.23,
    curbY = 0.19,
  } = options;

  if (points.length < 2) return [];

  const ctrlPts = points.map(([x, z]) => new THREE.Vector3(x, 0, z));
  const curve = new THREE.CatmullRomCurve3(ctrlPts, closed, 'centripetal', 0.5);
  const divisions = Math.max(8, (closed ? points.length : points.length - 1) * samplesPerSegment);
  const sampled = curve.getPoints(divisions);

  const curbMesh = new THREE.Mesh(
    buildRibbonGeometry(sampled, width + curbExtraWidth, curbY, closed),
    curbMat
  );
  curbMesh.receiveShadow = true;
  parent.add(curbMesh);

  const surfaceMesh = new THREE.Mesh(
    buildRibbonGeometry(sampled, width, surfaceY, closed),
    surfaceMat
  );
  surfaceMesh.receiveShadow = true;
  parent.add(surfaceMesh);

  // Rounded end-caps for open roads so junctions join cleanly
  if (!closed) {
    const capGeoCurb = new THREE.CircleGeometry((width + curbExtraWidth) / 2, 12);
    capGeoCurb.rotateX(-Math.PI / 2);
    const capGeoSurf = new THREE.CircleGeometry(width / 2, 12);
    capGeoSurf.rotateX(-Math.PI / 2);

    for (const endPt of [sampled[0], sampled[sampled.length - 1]]) {
      const cCap = new THREE.Mesh(capGeoCurb, curbMat);
      cCap.position.set(endPt.x, curbY, endPt.z);
      cCap.receiveShadow = true;
      parent.add(cCap);

      const sCap = new THREE.Mesh(capGeoSurf, surfaceMat);
      sCap.position.set(endPt.x, surfaceY, endPt.z);
      sCap.receiveShadow = true;
      parent.add(sCap);
    }
  }

  // Record coarser collision/alignment segments (~half the sampling density for fast queries)
  const segments: RoadSegment[] = [];
  const step = Math.max(1, Math.floor(samplesPerSegment / 3));
  for (let i = 0; i < sampled.length - 1; i += step) {
    const a = sampled[i];
    const b = sampled[Math.min(sampled.length - 1, i + step)];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    if (Math.hypot(dx, dz) < 0.05) continue;
    segments.push({
      x1: a.x,
      z1: a.z,
      x2: b.x,
      z2: b.z,
      width,
      angle: Math.atan2(dx, dz),
    });
  }

  return segments;
}

export interface NearestRoadResult {
  dist: number;
  clearanceDist: number;
  angle: number;
}

export function queryNearestRoad(
  px: number,
  pz: number,
  segments: readonly RoadSegment[]
): NearestRoadResult {
  let bestClearance = Infinity;
  let bestDist = Infinity;
  let bestAngle = 0;

  for (const s of segments) {
    const vx = s.x2 - s.x1;
    const vz = s.z2 - s.z1;
    const lenSq = vx * vx + vz * vz;
    const t =
      lenSq > 1e-6
        ? Math.max(0, Math.min(1, ((px - s.x1) * vx + (pz - s.z1) * vz) / lenSq))
        : 0;
    const dist = Math.hypot(px - (s.x1 + vx * t), pz - (s.z1 + vz * t));
    const clearance = dist - s.width / 2;
    if (clearance < bestClearance) {
      bestClearance = clearance;
      bestDist = dist;
      bestAngle = s.angle;
    }
  }

  return { dist: bestDist, clearanceDist: bestClearance, angle: bestAngle };
}
