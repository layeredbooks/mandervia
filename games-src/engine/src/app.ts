import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export type Vec3Tuple = [number, number, number];

export interface FogOptions {
  color: THREE.ColorRepresentation;
  near: number;
  far: number;
}

export interface CameraOptions {
  fov?: number;
  near?: number;
  far?: number;
  position?: Vec3Tuple;
}

export interface OrbitControlsOptions {
  enabled?: boolean;
  target?: Vec3Tuple;
  enableDamping?: boolean;
  dampingFactor?: number;
  minDistance?: number;
  maxDistance?: number;
  maxPolarAngle?: number;
}

export interface GameAppOptions {
  container: HTMLElement;
  background?: THREE.ColorRepresentation;
  fog?: FogOptions | false;
  camera?: CameraOptions;
  controls?: OrbitControlsOptions | false;
  exposure?: number;
  logarithmicDepthBuffer?: boolean;
}

export interface FrameContext {
  dt: number;
  elapsed: number;
}

export interface GameApp {
  readonly container: HTMLElement;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly renderer: THREE.WebGLRenderer;
  readonly controls: OrbitControls | null;
  start(onUpdate?: (frame: FrameContext) => void): void;
  stop(): void;
  resize(): void;
  dispose(): void;
}

export function createGameApp(options: GameAppOptions): GameApp {
  const {
    container,
    background = 0x87c5eb,
    fog = false,
    camera: camOpts = {},
    controls: ctrlOpts = {},
    exposure = 1.08,
    logarithmicDepthBuffer = false,
  } = options;

  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(background);
  if (fog) {
    scene.fog = new THREE.Fog(fog.color, fog.near, fog.far);
  }

  const camera = new THREE.PerspectiveCamera(
    camOpts.fov ?? 35,
    width / Math.max(height, 1),
    camOpts.near ?? 0.1,
    camOpts.far ?? 100
  );
  const [cx, cy, cz] = camOpts.position ?? [16, 15, 16];
  camera.position.set(cx, cy, cz);

  const renderer = new THREE.WebGLRenderer({ antialias: true, logarithmicDepthBuffer });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  container.appendChild(renderer.domElement);

  let controls: OrbitControls | null = null;
  if (ctrlOpts !== false && ctrlOpts.enabled !== false) {
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = ctrlOpts.enableDamping ?? true;
    controls.dampingFactor = ctrlOpts.dampingFactor ?? 0.06;
    const [tx, ty, tz] = ctrlOpts.target ?? [0, 0, 0];
    controls.target.set(tx, ty, tz);
    if (ctrlOpts.minDistance !== undefined) controls.minDistance = ctrlOpts.minDistance;
    if (ctrlOpts.maxDistance !== undefined) controls.maxDistance = ctrlOpts.maxDistance;
    if (ctrlOpts.maxPolarAngle !== undefined) controls.maxPolarAngle = ctrlOpts.maxPolarAngle;
  }

  const resize = () => {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (w === 0 || h === 0) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };

  window.addEventListener('resize', resize);
  const resizeObserver =
    typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  resizeObserver?.observe(container);

  const clock = new THREE.Clock();
  let rafId: number | null = null;

  const stop = () => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  };

  const start = (onUpdate?: (frame: FrameContext) => void) => {
    stop();
    clock.start();

    const tick = () => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.elapsedTime;
      onUpdate?.({ dt, elapsed });
      controls?.update();
      renderer.render(scene, camera);
    };

    tick();
  };

  const dispose = () => {
    stop();
    window.removeEventListener('resize', resize);
    resizeObserver?.disconnect();
    controls?.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };

  return {
    container,
    scene,
    camera,
    renderer,
    controls,
    start,
    stop,
    resize,
    dispose,
  };
}
