import * as THREE from 'three';
import type { Vec3Tuple } from './app.ts';
import { loadGLTFModel } from './assets.ts';

export interface BoxCollider2D {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface LandmarkDefinition {
  id: string;
  name: string;
  district?: string;
  position: Vec3Tuple;
  rotationY?: number;
  /** Width (X) and depth (Z) used for optional 2D ground collision */
  footprint?: [number, number];
  /** Set to false for parks, plazas, or flat areas you can drive over */
  collidable?: boolean;
  /** Optional Blender .glb URL; swaps out the procedural fallback once loaded */
  modelUrl?: string;
  modelScale?: number | Vec3Tuple;
  modelOffsetY?: number;
  /** Procedural placeholder mesh/group rendered immediately */
  fallback: () => THREE.Object3D;
}

export interface PlacedLandmark {
  readonly def: LandmarkDefinition;
  readonly group: THREE.Group;
  readonly collider: BoxCollider2D | null;
}

export function placeLandmark(
  parent: THREE.Object3D,
  def: LandmarkDefinition
): PlacedLandmark {
  const group = new THREE.Group();
  group.name = def.id;
  group.position.set(def.position[0], def.position[1], def.position[2]);
  if (def.rotationY) {
    group.rotation.y = def.rotationY;
  }

  const placeholder = def.fallback();
  group.add(placeholder);
  parent.add(group);

  if (def.modelUrl) {
    loadGLTFModel(def.modelUrl, {
      position: [0, def.modelOffsetY ?? 0, 0],
      scale: def.modelScale ?? 1,
    })
      .then((model) => {
        group.remove(placeholder);
        group.add(model);
      })
      .catch(() => {
        // Keep procedural fallback if model isn't reachable (e.g. standalone Vite dev)
      });
  }

  let collider: BoxCollider2D | null = null;
  if (def.footprint && def.collidable !== false) {
    const [w, d] = def.footprint;
    const hw = w / 2;
    const hd = d / 2;
    collider = {
      id: def.id,
      minX: def.position[0] - hw,
      maxX: def.position[0] + hw,
      minZ: def.position[2] - hd,
      maxZ: def.position[2] + hd,
    };
  }

  return { def, group, collider };
}

/**
 * Pushes a 2D circle (x, z, radius) out of any overlapping AABB colliders.
 * Returns true if any collision occurred.
 */
export function resolveCircleBoxCollisions(
  position: THREE.Vector3,
  radius: number,
  colliders: readonly BoxCollider2D[]
): boolean {
  let collided = false;

  for (const box of colliders) {
    const closestX = Math.max(box.minX, Math.min(position.x, box.maxX));
    const closestZ = Math.max(box.minZ, Math.min(position.z, box.maxZ));

    const dx = position.x - closestX;
    const dz = position.z - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq < radius * radius) {
      collided = true;
      if (distSq > 1e-6) {
        const dist = Math.sqrt(distSq);
        const overlap = radius - dist;
        position.x += (dx / dist) * overlap;
        position.z += (dz / dist) * overlap;
      } else {
        // Center is inside the box; push out along the shortest axis
        const penLeft = position.x - box.minX;
        const penRight = box.maxX - position.x;
        const penTop = position.z - box.minZ;
        const penBottom = box.maxZ - position.z;
        const minPen = Math.min(penLeft, penRight, penTop, penBottom);

        if (minPen === penLeft) position.x = box.minX - radius;
        else if (minPen === penRight) position.x = box.maxX + radius;
        else if (minPen === penTop) position.z = box.minZ - radius;
        else position.z = box.maxZ + radius;
      }
    }
  }

  return collided;
}
