import { THREE, loadGLTFModel } from '@mandervia/engine';
import type { CharacterDefinition } from '../data/characters.ts';

export interface GhostCharacter {
  readonly def: CharacterDefinition;
  readonly group: THREE.Group;
  readonly ring: THREE.Mesh;
  readonly nameplate: THREE.Sprite;
  visibility: number; // 0 = completely hidden, 1 = fully materialized
  completed: boolean;
  setCompleted(done: boolean): void;
}

export interface CharacterSystem {
  readonly characters: readonly GhostCharacter[];
  /** Updates ghostly materialization and returns the closest interactable character, if within talk range */
  update(
    vehiclePos: THREE.Vector3,
    isAirborne: boolean,
    dt: number,
    elapsed: number
  ): GhostCharacter | null;
  resetCompleted(): void;
}

const APPEAR_START_DIST = 15.5;
const APPEAR_FULL_DIST = 7.5;
const TALK_DIST = 9.5;
const MAX_MATERIALIZE_ALT = 6.5;

function createNameplateTexture(text: string, completed: boolean): {
  texture: THREE.CanvasTexture;
  aspect: number;
} {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  const label = completed ? `✓ ${text}` : text;
  const fontSize = 24;
  ctx.font = `700 ${fontSize}px Georgia, "Times New Roman", serif`;
  const textW = Math.ceil(ctx.measureText(label).width);
  canvas.width = textW + 24;
  canvas.height = fontSize + 16;

  ctx.font = `700 ${fontSize}px Georgia, "Times New Roman", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(248, 241, 224, 0.94)';
  ctx.lineWidth = 6;
  ctx.strokeText(label, canvas.width / 2, canvas.height / 2);
  ctx.fillStyle = completed ? '#2d6a4f' : '#241b12';
  ctx.fillText(label, canvas.width / 2, canvas.height / 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  return { texture, aspect: canvas.width / canvas.height };
}

/**
 * Stylized low-poly human avatar placeholder (ready to be swapped for a rigged Meshy .glb).
 * Uses transparent materials so it can materialize smoothly like a ghost when approached.
 */
function buildProceduralAvatar(def: CharacterDefinition): {
  root: THREE.Group;
  materials: THREE.MeshStandardMaterial[];
} {
  const root = new THREE.Group();
  const materials: THREE.MeshStandardMaterial[] = [];

  const ghostMat = (color: number, roughness = 0.78) => {
    const m = new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness: 0.06,
      transparent: true,
      opacity: 0,
      emissive: new THREE.Color(0x9be7f5),
      emissiveIntensity: 0.4,
    });
    materials.push(m);
    return m;
  };

  const { coatColor, trouserColor, hairColor, skinColor, accentColor } = def.appearance;
  const coatMat = ghostMat(coatColor);
  const trouserMat = ghostMat(trouserColor);
  const skinMat = ghostMat(skinColor, 0.7);
  const hairMat = ghostMat(hairColor, 0.85);
  const accentMat = ghostMat(accentColor, 0.65);

  // Legs
  for (const lx of [-0.14, 0.14]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.72, 8), trouserMat);
    leg.position.set(lx, 0.36, 0);
    leg.castShadow = true;
    root.add(leg);
  }

  // Torso / Coat
  const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.82, 10), coatMat);
  coat.position.y = 1.08;
  coat.castShadow = true;
  root.add(coat);

  // Scarf / Collar accent
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.055, 8, 14), accentMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.48;
  root.add(scarf);

  // Arms
  for (const [ax, rotZ] of [
    [-0.31, 0.15],
    [0.31, -0.15],
  ]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.62, 8), coatMat);
    arm.position.set(ax, 1.12, 0);
    arm.rotation.z = rotZ;
    arm.castShadow = true;
    root.add(arm);
  }

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), skinMat);
  head.position.y = 1.72;
  head.castShadow = true;
  root.add(head);

  // Hair cap
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.255, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hair.position.set(0, 1.74, -0.02);
  hair.rotation.x = -0.15;
  root.add(hair);

  // Scale slightly so characters read comfortably next to the stylized cruiser & buildings
  root.scale.setScalar(1.15);

  return { root, materials };
}

export function createCharacterSystem(
  scene: THREE.Scene,
  definitions: readonly CharacterDefinition[]
): CharacterSystem {
  const container = new THREE.Group();
  container.name = 'book-characters';
  scene.add(container);

  interface InternalCharacter extends GhostCharacter {
    avatarPivot: THREE.Group;
    materials: THREE.MeshStandardMaterial[];
  }

  const items: InternalCharacter[] = [];

  for (const def of definitions) {
    const group = new THREE.Group();
    group.name = `character-${def.id}`;
    group.position.set(def.position[0], def.position[1], def.position[2]);
    group.visible = false;

    const avatarPivot = new THREE.Group();
    group.add(avatarPivot);

    const { root: placeholder, materials } = buildProceduralAvatar(def);
    avatarPivot.add(placeholder);

    // Optional Meshy/Blender .glb swap-in (automatically sets transparency for ghostly fade!)
    if (def.modelUrl) {
      loadGLTFModel(def.modelUrl, { scale: def.modelScale ?? 1 })
        .then((model) => {
          const loadedMats: THREE.MeshStandardMaterial[] = [];
          model.traverse((child) => {
            const mesh = child as THREE.Mesh;
            if (mesh.isMesh && mesh.material) {
              const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
              for (const m of mats) {
                if (m instanceof THREE.MeshStandardMaterial) {
                  m.transparent = true;
                  m.opacity = item.visibility;
                  loadedMats.push(m);
                }
              }
            }
          });
          avatarPivot.remove(placeholder);
          avatarPivot.add(model);
          if (loadedMats.length > 0) {
            item.materials = loadedMats;
          }
        })
        .catch(() => {
          // Keep procedural avatar if .glb is unavailable
        });
    }

    // Subtle ghostly apparition mist ring on the cobblestones beneath the character
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xa5e8f2,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.65, 1.05, 28), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.32;
    group.add(ring);

    // Floating dainty nameplate (text-only)
    const np = createNameplateTexture(def.name, false);
    const npMat = new THREE.SpriteMaterial({
      map: np.texture,
      transparent: true,
      opacity: 0,
      depthTest: true,
      depthWrite: false,
    });
    const nameplate = new THREE.Sprite(npMat);
    const npH = 0.72;
    nameplate.scale.set(npH * np.aspect, npH, 1);
    nameplate.position.set(0, 2.75, 0);
    group.add(nameplate);

    container.add(group);

    const item: InternalCharacter = {
      def,
      group,
      ring,
      nameplate,
      avatarPivot,
      materials,
      visibility: 0,
      completed: false,
      setCompleted(done: boolean) {
        this.completed = done;
        const updated = createNameplateTexture(def.name, done);
        const mat = this.nameplate.material as THREE.SpriteMaterial;
        mat.map?.dispose();
        mat.map = updated.texture;
        mat.needsUpdate = true;
        this.nameplate.scale.set(npH * updated.aspect, npH, 1);
        (this.ring.material as THREE.MeshBasicMaterial).color.setHex(
          done ? 0x6ee7b7 : 0xa5e8f2
        );
      },
    };

    items.push(item);
  }

  return {
    characters: items,
    resetCompleted() {
      for (const item of items) {
        item.setCompleted(false);
      }
    },
    update(vehiclePos, isAirborne, dt, elapsed) {
      let closestTalkable: GhostCharacter | null = null;
      let closestDist = TALK_DIST;

      const lowEnough = !isAirborne || vehiclePos.y <= MAX_MATERIALIZE_ALT;
      const lerpRate = Math.min(1, dt * 3.8);

      for (const item of items) {
        const dx = vehiclePos.x - item.def.position[0];
        const dz = vehiclePos.z - item.def.position[2];
        const dist = Math.hypot(dx, dz);

        let targetVis = 0;
        if (lowEnough && dist < APPEAR_START_DIST) {
          if (dist <= APPEAR_FULL_DIST) {
            targetVis = 1;
          } else {
            targetVis =
              (APPEAR_START_DIST - dist) / (APPEAR_START_DIST - APPEAR_FULL_DIST);
          }
        }

        item.visibility += (targetVis - item.visibility) * lerpRate;

        if (item.visibility < 0.015) {
          item.visibility = 0;
          item.group.visible = false;
          continue;
        }

        item.group.visible = true;
        const v = item.visibility;

        // Ghostly rise from mist + subtle idle float/breath
        const riseY = -(1 - v) * 0.45 + Math.sin(elapsed * 2.2 + item.def.position[0]) * 0.04;
        item.avatarPivot.position.y = riseY;

        // Smoothly face toward the approaching player
        const targetAngle = Math.atan2(dx, dz);
        let diff = targetAngle - item.avatarPivot.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        item.avatarPivot.rotation.y += diff * Math.min(1, dt * 4.5);

        // Ethereal glow peaks mid-apparition and settles into solid presence up close
        const ghostlyGlow = (1 - v) * 0.7 + 0.08;
        for (const m of item.materials) {
          m.opacity = v;
          m.emissiveIntensity = ghostlyGlow;
        }

        // Shimmering apparition ring under feet
        const ringMat = item.ring.material as THREE.MeshBasicMaterial;
        const pulse = 1 + Math.sin(elapsed * 3.5 + item.def.position[2]) * 0.09;
        item.ring.scale.setScalar((0.6 + v * 0.45) * pulse);
        ringMat.opacity = v * 0.65;

        // Nameplate fades in cleanly once the character is mostly materialized
        const npMat = item.nameplate.material as THREE.SpriteMaterial;
        npMat.opacity = Math.max(0, (v - 0.35) / 0.65);

        if (dist < closestDist && v > 0.45) {
          closestDist = dist;
          closestTalkable = item;
        }
      }

      return closestTalkable;
    },
  };
}
