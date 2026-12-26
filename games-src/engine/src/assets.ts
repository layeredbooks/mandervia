import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import type { Vec3Tuple } from './app.ts';

const DEFAULT_DRACO_PATH = 'https://www.gstatic.com/draco/versioned/decoders/1.5.6/';

let sharedLoader: GLTFLoader | null = null;

function getGLTFLoader(dracoPath = DEFAULT_DRACO_PATH): GLTFLoader {
  if (!sharedLoader) {
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath(dracoPath);
    sharedLoader = new GLTFLoader();
    sharedLoader.setDRACOLoader(dracoLoader);
  }
  return sharedLoader;
}

export interface LoadGLTFOptions {
  castShadow?: boolean;
  receiveShadow?: boolean;
  position?: Vec3Tuple;
  scale?: number | Vec3Tuple;
  dracoPath?: string;
}

export async function loadGLTFModel(
  url: string,
  options: LoadGLTFOptions = {}
): Promise<THREE.Group> {
  const {
    castShadow = true,
    receiveShadow = true,
    position,
    scale,
    dracoPath,
  } = options;

  const gltf: GLTF = await getGLTFLoader(dracoPath).loadAsync(url);
  const model = gltf.scene;

  if (castShadow || receiveShadow) {
    model.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = castShadow;
        child.receiveShadow = receiveShadow;
      }
    });
  }

  if (position) {
    model.position.set(position[0], position[1], position[2]);
  }

  if (typeof scale === 'number') {
    model.scale.setScalar(scale);
  } else if (scale) {
    model.scale.set(scale[0], scale[1], scale[2]);
  }

  return model;
}
