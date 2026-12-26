import {
  addDaylightRig,
  createFollowCamera,
  createGameApp,
  createKeyboardInput,
  type FollowCameraProfile,
} from '@mandervia/engine';
import {
  MANDER_CITY_BOUNDS,
  buildManderviaGeography,
  getRegionName,
  isInManderCity,
} from './world/geography.ts';
import { buildManderCity } from './world/manderCity.ts';
import { createVehicle } from './vehicle.ts';
import { createMinimap } from './minimap.ts';

// --- 1. Engine Setup ---
const container = document.getElementById('app')!;
const app = createGameApp({
  container,
  background: 0x87c5eb,
  fog: { color: 0x87c5eb, near: 120, far: 380 },
  camera: { fov: 46, near: 0.3, far: 600, position: [-20, 62, 42] },
  controls: false, // Driven by our follow camera
  exposure: 1.06,
});

// Warm daylight with shadow frustum covering Mandervia & Mander City
const { sunLight } = addDaylightRig(app.scene, {
  sunPosition: [95, 110, 40],
  shadowMapSize: 2048,
  shadowBounds: 72,
  shadowNear: 10,
  shadowFar: 280,
});
sunLight.target.position.set(MANDER_CITY_BOUNDS.centerX, 0, MANDER_CITY_BOUNDS.centerZ);
app.scene.add(sunLight.target);

// --- 2. World & Mander City ---
const geography = buildManderviaGeography(app.scene);
const manderCity = buildManderCity(app.scene);
const allColliders = [...geography.colliders, ...manderCity.colliders];

// --- 3. Player VTOL Vehicle, Camera & Input ---
const vehicle = createVehicle(app.scene);
const followCamera = createFollowCamera(app.camera);
const input = createKeyboardInput(window);

// Auto-focus keyboard controls on load, hover, and click inside Hugo iframe
const focusGame = () => {
  window.focus();
  container.focus({ preventScroll: true });
};
focusGame();
window.addEventListener('load', focusGame);
container.addEventListener('pointerenter', focusGame);
container.addEventListener('pointerdown', focusGame);

// --- 4. HUD Elements & Minimap ---
const modeBadge = document.getElementById('mode-badge')!;
const locationLabel = document.getElementById('location-label')!;
const landmarkLabel = document.getElementById('landmark-label')!;
const telemetryEl = document.getElementById('telemetry')!;
const toggleModeBtn = document.getElementById('toggle-mode')!;
const gotoCityBtn = document.getElementById('goto-city')!;
const toastEl = document.getElementById('toast')!;
const minimap = createMinimap(document.getElementById('minimap') as HTMLCanvasElement);

let toastTimer: number | null = null;
function showToast(message: string) {
  toastEl.textContent = message;
  toastEl.classList.add('visible');
  if (toastTimer !== null) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toastEl.classList.remove('visible');
  }, 2400);
}

function handleToggleMode() {
  const err = vehicle.toggleMode();
  if (err) showToast(err);
  container.focus();
}

toggleModeBtn.addEventListener('click', handleToggleMode);
input.onKeyDown('KeyF', handleToggleMode);

gotoCityBtn.addEventListener('click', () => {
  // Approach Mander City from the south over Rehmer Park & Hansa Tower
  vehicle.teleport(MANDER_CITY_BOUNDS.centerX + 4, 18, MANDER_CITY_BOUNDS.centerZ + 22, 0, 'air');
  container.focus();
});

// Camera profiles for smooth transitions between high flight & street driving
function getCameraProfile(): FollowCameraProfile {
  if (vehicle.mode === 'ground') {
    return {
      distance: 9.5,
      height: 5.5,
      lookAhead: 7.0,
      lookHeight: 1.2,
      smoothness: 6.5,
    };
  }
  const alt = vehicle.position.y;
  return {
    distance: 14 + alt * 0.48,
    height: 9 + alt * 0.36,
    lookAhead: 12 + alt * 0.25,
    lookHeight: -alt * 0.15,
    smoothness: 4.5,
  };
}

followCamera.snap(vehicle.position, vehicle.heading, getCameraProfile());

// --- 5. Main Loop ---
app.start(({ dt, elapsed }) => {
  vehicle.update(dt, input, allColliders);
  followCamera.update(vehicle.position, vehicle.heading, dt, getCameraProfile());

  // Gentle ferry motion between Port of Mander and Leiden Island
  const ferryT = (Math.sin(elapsed * 0.18) + 1) * 0.5;
  geography.ferry.position.set(
    74 + (57 - 74) * ferryT,
    -0.32,
    -71 + (-77 - -71) * ferryT
  );
  geography.ferry.rotation.y = Math.cos(elapsed * 0.18) >= 0 ? 1.2 : 1.2 + Math.PI;

  // Update HUD text & button state
  if (vehicle.mode === 'air') {
    modeBadge.textContent = 'Aircraft';
    modeBadge.className = 'mode-badge';
    toggleModeBtn.textContent = 'Land (F)';
    toggleModeBtn.className = '';
  } else if (vehicle.mode === 'ground') {
    modeBadge.textContent = 'Car';
    modeBadge.className = 'mode-badge ground';
    toggleModeBtn.textContent = 'Take Off (F)';
    toggleModeBtn.className = 'air-btn';
  } else {
    modeBadge.textContent = vehicle.mode === 'landing' ? 'Landing' : 'Take Off';
    modeBadge.className = 'mode-badge transition';
    toggleModeBtn.textContent = vehicle.mode === 'landing' ? 'Abort / Lift (F)' : 'Lifting Off…';
    toggleModeBtn.className = 'secondary';
  }

  const px = vehicle.position.x;
  const pz = vehicle.position.z;
  locationLabel.textContent = getRegionName(px, pz);

  if (isInManderCity(px, pz)) {
    const near = manderCity.findNearestLandmark(px, pz, 16);
    landmarkLabel.textContent = near
      ? `Near ${near.name}${near.district ? ` · ${near.district}` : ''}`
      : 'Mander City Streets';
  } else if (vehicle.mode === 'air') {
    landmarkLabel.textContent = 'Fly northeast to explore Mander City';
  } else {
    landmarkLabel.textContent = 'Press F to take off';
  }

  const altMeters = Math.max(0, Math.round((vehicle.position.y - 0.22) * 3));
  const spdDisplay = Math.round(Math.abs(vehicle.speed) * 4);
  telemetryEl.textContent = `ALT ${altMeters} m · SPD ${spdDisplay}`;

  minimap.draw(px, pz, vehicle.heading);
});
