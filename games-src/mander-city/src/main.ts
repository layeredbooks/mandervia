import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

// --- 1. Scene, Camera & Renderer ---
const container = document.getElementById('app')!;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87c5eb);
scene.fog = new THREE.Fog(0x87c5eb, 28, 60);

const camera = new THREE.PerspectiveCamera(
  32,
  container.clientWidth / container.clientHeight,
  0.1,
  100
);
camera.position.set(16, 15, 16);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(container.clientWidth, container.clientHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.target.set(0, 2.5, 0);
controls.minDistance = 10;
controls.maxDistance = 35;
controls.maxPolarAngle = Math.PI / 2.15;

// --- 2. Supercell-Style Lighting (Warm Sun + Cool Sky Fill) ---
const hemiLight = new THREE.HemisphereLight(0xdff4ff, 0x4b7043, 0.9);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff1d0, 2.0);
sunLight.position.set(12, 20, 10);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 2;
sunLight.shadow.camera.far = 45;
const d = 12;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

// Helper for matte stylized materials
const mat = (color: number, roughness = 0.85, metalness = 0.05) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

// --- 3. Rehmer Park Diorama Base ---
const diorama = new THREE.Group();
scene.add(diorama);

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
  new THREE.MeshStandardMaterial({ color: 0x3ea6d6, roughness: 0.2, metalness: 0.1 })
);
pond.position.set(3.6, 0.04, 2.8);
pond.receiveShadow = true;
diorama.add(pond);

// --- 4. Hansa Tower (Loaded from Blender .glb) ---
const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');

const gltfLoader = new GLTFLoader();
gltfLoader.setDRACOLoader(dracoLoader);

gltfLoader.load(
  '/models/mandervia/hansa-tower.glb',
  (gltf) => {
    const tower = gltf.scene;

    // Enable shadows on every mesh exported from Blender
    tower.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });

    // Sit flush on top of the cobblestone plaza (top surface is y = 0.14)
    tower.position.set(0, 0.14, 0);
    // Adjust scale here if your Blender model looks too big or too small
    tower.scale.setScalar(1);

    diorama.add(tower);
  },
  undefined,
  (error) => {
    console.error('Failed to load hansa-tower.glb:', error);
  }
);

// --- 4. Hansa Tower (Stylized Hanseatic Brick Clock Tower) ---
// const tower = new THREE.Group();
// diorama.add(tower);

// const brickMat = mat(0xc8553d, 0.82);
// const trimMat = mat(0xefe6d5, 0.8);
// const roofMat = mat(0x2f7d7a, 0.65);

// // Stone plinth
// const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.0, 2.8), trimMat);
// plinth.position.y = 0.5;
// plinth.castShadow = true;
// plinth.receiveShadow = true;
// tower.add(plinth);

// // Main brick shaft
// const shaft = new THREE.Mesh(new THREE.BoxGeometry(2.3, 4.6, 2.3), brickMat);
// shaft.position.y = 3.3;
// shaft.castShadow = true;
// shaft.receiveShadow = true;
// tower.add(shaft);

// // Belfry collar
// const collar = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.45, 2.65), trimMat);
// collar.position.y = 5.7;
// collar.castShadow = true;
// tower.add(collar);

// // Steep copper spire
// const roof = new THREE.Mesh(new THREE.ConeGeometry(2.05, 2.8, 4), roofMat);
// roof.position.y = 7.3;
// roof.rotation.y = Math.PI / 4;
// roof.castShadow = true;
// tower.add(roof);

// // Glowing clock faces (4 sides)
// const clockGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.12, 16);
// const clockMat = new THREE.MeshStandardMaterial({
//   color: 0xfff8dc,
//   emissive: 0xffe08a,
//   emissiveIntensity: 0.35,
//   roughness: 0.4,
// });
// [
//   [0, 4.4, 1.16, Math.PI / 2, 0],
//   [0, 4.4, -1.16, Math.PI / 2, 0],
//   [1.16, 4.4, 0, 0, Math.PI / 2],
//   [-1.16, 4.4, 0, 0, Math.PI / 2],
// ].forEach(([x, y, z, rx, rz]) => {
//   const face = new THREE.Mesh(clockGeo, clockMat);
//   face.position.set(x, y, z);
//   face.rotation.set(rx, 0, rz);
//   tower.add(face);
// });

// --- 5. Stylized Park Trees ---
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

// --- 6. Five-Pointed Star Fixed-Wing Drone Formation ---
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
  scene.add(dMesh);
  drones.push(dMesh);
  droneSeeds.push(i * 1.7 + 0.5);
}

// --- 7. Glitch Toggle ---
let glitchActive = false;
const toggleBtn = document.getElementById('toggleGlitch')!;
toggleBtn.addEventListener('click', () => {
  glitchActive = !glitchActive;
  toggleBtn.textContent = glitchActive ? 'Restore Star Formation' : 'Trigger Guidance Glitch';
  toggleBtn.classList.toggle('glitch', glitchActive);
});

// --- 8. Animation Loop ---
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const t = clock.getElapsedTime();

  // Orbit center moves smoothly around Hansa Tower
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

  controls.update();
  renderer.render(scene, camera);
}

animate();

// Handle resize cleanly inside Hugo iframe
window.addEventListener('resize', () => {
  camera.aspect = container.clientWidth / container.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(container.clientWidth, container.clientHeight);
});