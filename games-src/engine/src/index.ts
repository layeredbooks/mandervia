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
