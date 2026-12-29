import * as THREE from 'three';
import type { Vec3Tuple } from './app.ts';

export interface DaylightRigOptions {
  skyColor?: THREE.ColorRepresentation;
  groundColor?: THREE.ColorRepresentation;
  hemiIntensity?: number;
  sunColor?: THREE.ColorRepresentation;
  sunIntensity?: number;
  sunPosition?: Vec3Tuple;
  shadowMapSize?: number;
  shadowBounds?: number;
  shadowNear?: number;
  shadowFar?: number;
  shadowBias?: number;
  shadowNormalBias?: number;
}

export interface DaylightRig {
  hemiLight: THREE.HemisphereLight;
  sunLight: THREE.DirectionalLight;
}

export function addDaylightRig(
  scene: THREE.Scene,
  options: DaylightRigOptions = {}
): DaylightRig {
  const {
    skyColor = 0xdff4ff,
    groundColor = 0x4b7043,
    hemiIntensity = 0.9,
    sunColor = 0xfff1d0,
    sunIntensity = 2.0,
    sunPosition = [12, 20, 10],
    shadowMapSize = 2048,
    shadowBounds = 12,
    shadowNear = 2,
    shadowFar = 45,
    shadowBias = -0.0005,
    shadowNormalBias = 0.05,
  } = options;

  const hemiLight = new THREE.HemisphereLight(skyColor, groundColor, hemiIntensity);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(sunColor, sunIntensity);
  sunLight.position.set(sunPosition[0], sunPosition[1], sunPosition[2]);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(shadowMapSize, shadowMapSize);
  sunLight.shadow.camera.near = shadowNear;
  sunLight.shadow.camera.far = shadowFar;
  sunLight.shadow.camera.left = -shadowBounds;
  sunLight.shadow.camera.right = shadowBounds;
  sunLight.shadow.camera.top = shadowBounds;
  sunLight.shadow.camera.bottom = -shadowBounds;
  sunLight.shadow.bias = shadowBias;
  sunLight.shadow.normalBias = shadowNormalBias;
  scene.add(sunLight);

  return { hemiLight, sunLight };
}
