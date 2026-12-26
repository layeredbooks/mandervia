import * as THREE from 'three';

export interface MatteMaterialOptions {
  roughness?: number;
  metalness?: number;
}

export function createMatteMaterial(
  color: THREE.ColorRepresentation,
  options: MatteMaterialOptions = {}
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: options.roughness ?? 0.85,
    metalness: options.metalness ?? 0.05,
  });
}
