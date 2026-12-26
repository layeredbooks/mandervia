import {
  THREE,
  addDaylightRig,
  createGameApp,
  createMatteMaterial,
  loadGLTFModel,
} from '@mandervia/engine';

// --- 1. Engine Setup (Scene, Camera, Renderer, Controls & Lighting) ---
const container = document.getElementById('app')!;
const app = createGameApp({
  container,
  background: 0x87c5eb,
  fog: { color: 0x87c5eb, near: 28, far: 60 },
  camera: { fov: 32, position: [16, 15, 16] },
  controls: {
    target: [0, 2.5, 0],
    minDistance: 10,
    maxDistance: 35,
    maxPolarAngle: Math.PI / 2.15,
  },
});

addDaylightRig(app.scene);

const mat = (color: number, roughness = 0.85, metalness = 0.05) =>
  createMatteMaterial(color, { roughness, metalness });

// --- 2. Rehmer Park Diorama Base ---
const diorama = new THREE.Group();
app.scene.add(diorama);

// Grass top
const grass = new THREE.Mesh(new THREE.BoxGeometry(14, 0.7, 14), mat(0x69b34c));
grass.position.y = -0.35;
grass.receiveShadow = true;
diorama.add(grass);

// Chunky earth/stone foundation
const baseRock = new THREE.Mesh(new THREE.BoxGeometry(13.6, 1.4, 13.6), mat(0x7d6552));
baseRock.position.y = -1.4;
diorama.add(baseRock);

// Cobblestone plaza under Hansa Tower
const plaza = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.4, 0.14, 16), mat(0xcfc4b0));
plaza.position.y = 0.07;
plaza.receiveShadow = true;
diorama.add(plaza);

// Small Rehmer Park pond
const pond = new THREE.Mesh(
  new THREE.CylinderGeometry(1.7, 1.7, 0.08, 20),
  createMatteMaterial(0x3ea6d6, { roughness: 0.2, metalness: 0.1 })
);
pond.position.set(3.6, 0.04, 2.8);
pond.receiveShadow = true;
diorama.add(pond);

// --- 3. Hansa Tower (Loaded from Blender .glb) ---
loadGLTFModel('/models/mandervia/hansa-tower.glb', {
  position: [0, 0.14, 0],
  scale: 1,
})
  .then((tower) => {
    diorama.add(tower);
  })
  .catch((error) => {
    console.error('Failed to load hansa-tower.glb:', error);
  });

// --- 4. Stylized Park Trees ---
function addTree(x: number, z: number, scale = 1) {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.2, 8), mat(0x7c4f2b));
  trunk.position.y = 0.6;
  trunk.castShadow = true;
  tree.add(trunk);

  const foliage1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 1), mat(0x3f8f3b));
  foliage1.position.y = 1.65;
  foliage1.castShadow = true;
  tree.add(foliage1);

  const foliage2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 1), mat(0x52a847));
  foliage2.position.set(0.35, 2.25, 0.2);
  foliage2.castShadow = true;
  tree.add(foliage2);

  tree.position.set(x, 0, z);
  tree.scale.setScalar(scale);
  diorama.add(tree);
}

[
  [-4.5, -4.2, 1.1],
  [-5.2, -1.5, 0.85],
  [-4.4, 3.8, 1.0],
  [-2.0, 5.0, 0.9],
  [4.8, -4.4, 1.15],
  [5.3, -1.4, 0.85],
  [1.2, -5.0, 0.95],
].forEach(([x, z, s]) => addTree(x, z, s));

// --- 5. Five-Pointed Star Fixed-Wing Drone Formation ---
function createFixedWingDrone(): THREE.Group {
  const drone = new THREE.Group();
  const bodyMat = mat(0xd8dee6, 0.35, 0.5);
  const accentMat = mat(0x2b3a4a, 0.5, 0.3);

  // Fuselage (pointing along +Z)
  const fuselage = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.9, 8), bodyMat);
  fuselage.rotation.x = Math.PI / 2;
  fuselage.castShadow = true;
  drone.add(fuselage);

  // Swept fixed wings
  const wing = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.05, 0.26), bodyMat);
  wing.position.set(0, 0, -0.05);
  wing.castShadow = true;
  drone.add(wing);

  // Tail fin
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.26, 0.22), accentMat);
  tail.position.set(0, 0.12, -0.35);
  drone.add(tail);

  return drone;
}

const droneCount = 5;
const drones: THREE.Group[] = [];
const droneSeeds: number[] = [];

for (let i = 0; i < droneCount; i++) {
  const dMesh = createFixedWingDrone();
  app.scene.add(dMesh);
  drones.push(dMesh);
  droneSeeds.push(i * 1.7 + 0.5);
}

// --- 6. Glitch Toggle ---
let glitchActive = false;
const toggleBtn = document.getElementById('toggleGlitch')!;
toggleBtn.addEventListener('click', () => {
  glitchActive = !glitchActive;
  toggleBtn.textContent = glitchActive ? 'Restore Star Formation' : 'Trigger Guidance Glitch';
  toggleBtn.classList.toggle('glitch', glitchActive);
});

// --- 7. Animation Loop ---
app.start(({ elapsed: t }) => {
  const orbitRadius = 4.6;
  const orbitSpeed = 0.55;

  drones.forEach((drone, i) => {
    const baseAngle = t * orbitSpeed + (i * Math.PI * 2) / droneCount;
    const seed = droneSeeds[i];

    // Target position: clean star ring vs. erratic guidance glitch
    const rOffset = glitchActive ? Math.sin(t * 3.1 + seed) * 2.4 : 0;
    const yOffset = glitchActive
      ? Math.cos(t * 2.7 + seed * 2) * 1.8
      : Math.sin(t * 2 + i) * 0.15;

    const r = orbitRadius + rOffset;
    const x = Math.cos(baseAngle) * r;
    const z = Math.sin(baseAngle) * r;
    const y = 7.6 + yOffset;

    // Smoothly interpolate toward target position
    const target = new THREE.Vector3(x, y, z);
    const prevPos = drone.position.clone();
    drone.position.lerp(target, 0.08);

    // Point nose in direction of travel and bank slightly
    if (prevPos.distanceTo(drone.position) > 0.001) {
      drone.lookAt(drone.position.clone().add(drone.position.clone().sub(prevPos)));
      drone.rotateZ(glitchActive ? Math.sin(t * 6 + seed) * 0.7 : 0.35);
    }
  });
});
