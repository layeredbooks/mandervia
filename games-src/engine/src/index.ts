export * as THREE from 'three';

export {
  createGameApp,
  type CameraOptions,
  type FogOptions,
  type FrameContext,
  type GameApp,
  type GameAppOptions,
  type OrbitControlsOptions,
  type Vec3Tuple,
} from './app.ts';

export {
  addDaylightRig,
  type DaylightRig,
  type DaylightRigOptions,
} from './lighting.ts';

export {
  createMatteMaterial,
  type MatteMaterialOptions,
} from './materials.ts';

export {
  loadGLTFModel,
  type LoadGLTFOptions,
} from './assets.ts';

export {
  createKeyboardInput,
  type KeyboardInput,
} from './input.ts';

export {
  createFollowCamera,
  type FollowCamera,
  type FollowCameraProfile,
} from './camera.ts';

export {
  placeLandmark,
  resolveCircleBoxCollisions,
  type BoxCollider2D,
  type LandmarkDefinition,
  type PlacedLandmark,
} from './landmarks.ts';

export {
  createHoldButton,
  createVirtualJoystick,
  isTouchDevice,
  type HoldButton,
  type VirtualJoystick,
  type VirtualJoystickOptions,
} from './touch.ts';
