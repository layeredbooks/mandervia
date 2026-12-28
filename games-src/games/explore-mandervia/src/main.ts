import {
  addDaylightRig,
  createFollowCamera,
  createGameApp,
  createHoldButton,
  createKeyboardInput,
  createVirtualJoystick,
  isTouchDevice,
  type FollowCameraProfile,
} from '@mandervia/engine';
import {
  MANDER_CITY_BOUNDS,
  buildManderviaGeography,
  getRegionName,
  isInManderCity,
} from './world/geography.ts';
import { buildManderCity } from './world/manderCity.ts';
import { updateMapLabels } from './world/labels.ts';
import { CHARACTERS } from './data/characters.ts';
import { createCharacterSystem } from './world/characters.ts';
import { createQuizController } from './quiz.ts';
import { createVehicle } from './vehicle.ts';
import { createMinimap } from './minimap.ts';

// --- 1. Engine Setup ---
const container = document.getElementById('app')!;
const app = createGameApp({
  container,
  background: 0xd4e2e6,
  fog: { color: 0xd4e2e6, near: 145, far: 420 },
  camera: { fov: 46, near: 0.3, far: 650, position: [-20, 62, 42] },
  controls: false, // Driven by our follow camera
  exposure: 1.04,
});

// Warm parchment daylight matching the Mandervia maps
const { sunLight } = addDaylightRig(app.scene, {
  skyColor: 0xf4f0e4,
  groundColor: 0x8a996e,
  hemiIntensity: 1.0,
  sunColor: 0xfff3d6,
  sunIntensity: 1.75,
  sunPosition: [95, 115, 45],
  shadowMapSize: 2048,
  shadowBounds: 78,
  shadowNear: 10,
  shadowFar: 290,
});
sunLight.target.position.set(MANDER_CITY_BOUNDS.centerX, 0, MANDER_CITY_BOUNDS.centerZ);
app.scene.add(sunLight.target);

// --- 2. World, Mander City & Ghostly Book Characters ---
const geography = buildManderviaGeography(app.scene);
const manderCity = buildManderCity(app.scene);
const characterSystem = createCharacterSystem(app.scene, CHARACTERS);
const allColliders = [...geography.colliders, ...manderCity.colliders];
const allLabels = [...geography.labels, ...manderCity.labels];

// --- 3. Player VTOL Vehicle, Camera & Input ---
const vehicle = createVehicle(app.scene);
const followCamera = createFollowCamera(app.camera);
const input = createKeyboardInput(window);

// Auto-focus keyboard controls on load, hover, and click inside Hugo iframe
const focusGame = () => {
  if (quiz.isModalOpen()) return;
  window.focus();
  container.focus({ preventScroll: true });
};

const quiz = createQuizController(CHARACTERS, characterSystem, focusGame);

focusGame();
window.addEventListener('load', focusGame);
container.addEventListener('pointerenter', focusGame);
container.addEventListener('pointerdown', focusGame);

// --- 4. HUD Elements, Touch Controls & Minimap ---
const modeBadge = document.getElementById('mode-badge')!;
const locationLabel = document.getElementById('location-label')!;
const landmarkLabel = document.getElementById('landmark-label')!;
const telemetryEl = document.getElementById('telemetry')!;
const toggleModeBtn = document.getElementById('toggle-mode')!;
const gotoCityBtn = document.getElementById('goto-city')!;
const toastEl = document.getElementById('toast')!;
const altitudeControlsEl = document.getElementById('altitude-controls')!;
const desktopButtonsEl = document.getElementById('desktop-buttons')!;
const touchActionSlotEl = document.getElementById('touch-action-slot')!;
const minimap = createMinimap(document.getElementById('minimap') as HTMLCanvasElement);

const joystick = createVirtualJoystick(
  document.getElementById('joystick-base')!,
  document.getElementById('joystick-knob')!
);
const climbBtn = createHoldButton(document.getElementById('btn-climb')!);
const descendBtn = createHoldButton(document.getElementById('btn-descend')!);

let touchUiActive = false;
function enableTouchUi() {
  if (touchUiActive) return;
  touchUiActive = true;
  document.body.classList.add('touch-ui');
  touchActionSlotEl.appendChild(gotoCityBtn);
  touchActionSlotEl.appendChild(toggleModeBtn);
  desktopButtonsEl.style.display = 'none';
}

if (isTouchDevice()) {
  enableTouchUi();
} else {
  window.addEventListener(
    'pointerdown',
    (e) => {
      if (e.pointerType === 'touch') enableTouchUi();
    },
    { passive: true }
  );
}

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
  if (quiz.isModalOpen()) return;
  const err = vehicle.toggleMode();
  if (err) showToast(err);
  focusGame();
}

toggleModeBtn.addEventListener('click', handleToggleMode);
input.onKeyDown('KeyF', handleToggleMode);

// Press E (on ground) or Enter near a materialized character to talk
input.onKeyDown('KeyE', () => {
  if (vehicle.mode === 'ground' && !quiz.isModalOpen()) {
    quiz.tryOpenNearby();
  }
});
input.onKeyDown('Enter', () => {
  if (!quiz.isModalOpen()) {
    quiz.tryOpenNearby();
  }
});

gotoCityBtn.addEventListener('click', () => {
  if (quiz.isModalOpen()) return;
  vehicle.teleport(MANDER_CITY_BOUNDS.centerX + 4, 18, MANDER_CITY_BOUNDS.centerZ + 22, 0, 'air');
  focusGame();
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
  const modalOpen = quiz.isModalOpen();

  if (!modalOpen) {
    const kbThrottle =
      (input.isAnyDown(['ArrowUp', 'KeyW']) ? 1 : 0) -
      (input.isAnyDown(['ArrowDown', 'KeyS']) ? 1 : 0);
    const kbSteer =
      (input.isAnyDown(['ArrowLeft', 'KeyA']) ? 1 : 0) -
      (input.isAnyDown(['ArrowRight', 'KeyD']) ? 1 : 0);
    const kbVertical =
      (input.isAnyDown(['KeyE', 'Space']) ? 1 : 0) -
      (input.isAnyDown(['KeyQ', 'ShiftLeft', 'ShiftRight']) ? 1 : 0);

    const touchVertical = (climbBtn.pressed ? 1 : 0) - (descendBtn.pressed ? 1 : 0);

    vehicle.update(
      dt,
      {
        throttle: kbThrottle + joystick.y,
        steer: kbSteer - joystick.x,
        vertical: kbVertical + touchVertical,
      },
      allColliders
    );
  }

  const isAirborne = vehicle.mode !== 'ground';
  followCamera.update(vehicle.position, vehicle.heading, dt, getCameraProfile());
  updateMapLabels(allLabels, vehicle.position, isAirborne, dt);

  // Update ghostly book characters & proximity talk prompt
  const nearbyChar = characterSystem.update(vehicle.position, isAirborne, dt, elapsed);
  quiz.setNearbyCharacter(nearbyChar, touchUiActive);

  // Gentle ferry motion between Port of Mander and Leiden Island
  const ferryT = (Math.sin(elapsed * 0.18) + 1) * 0.5;
  geography.ferry.position.set(
    74 + (57 - 74) * ferryT,
    -0.32,
    -71 + (-77 - -71) * ferryT
  );
  geography.ferry.rotation.y = Math.cos(elapsed * 0.18) >= 0 ? 1.2 : 1.2 + Math.PI;

  // Update HUD text, altitude button visibility & Land/Take Off button
  const keySuffix = touchUiActive ? '' : ' (F)';
  if (vehicle.mode === 'air') {
    modeBadge.textContent = 'Aircraft';
    modeBadge.className = 'mode-badge';
    toggleModeBtn.textContent = `Land${keySuffix}`;
    toggleModeBtn.className = '';
    altitudeControlsEl.classList.remove('hidden');
  } else if (vehicle.mode === 'ground') {
    modeBadge.textContent = 'Car';
    modeBadge.className = 'mode-badge ground';
    toggleModeBtn.textContent = `Take Off${keySuffix}`;
    toggleModeBtn.className = 'air-btn';
    altitudeControlsEl.classList.add('hidden');
  } else {
    modeBadge.textContent = vehicle.mode === 'landing' ? 'Landing' : 'Take Off';
    modeBadge.className = 'mode-badge transition';
    toggleModeBtn.textContent =
      vehicle.mode === 'landing' ? `Lift${keySuffix}` : 'Lifting Off…';
    toggleModeBtn.className = 'secondary';
    altitudeControlsEl.classList.add('hidden');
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
    landmarkLabel.textContent = touchUiActive ? 'Tap Take Off to fly' : 'Press F to take off';
  }

  const altMeters = Math.max(0, Math.round((vehicle.position.y - 0.22) * 3));
  const spdDisplay = Math.round(Math.abs(vehicle.speed) * 4);
  telemetryEl.textContent = `ALT ${altMeters} m · SPD ${spdDisplay}`;

  minimap.draw(px, pz, vehicle.heading);
});
