import * as THREE from 'three';

export interface FollowCameraProfile {
  /** Distance behind the target along its facing direction */
  distance: number;
  /** Height above the target */
  height: number;
  /** Forward look-ahead distance along the target's facing direction */
  lookAhead: number;
  /** Vertical offset for the lookAt point */
  lookHeight?: number;
  /** Smoothing factor (higher = snappier) */
  smoothness?: number;
}

export interface FollowCamera {
  update(
    targetPosition: THREE.Vector3,
    headingRad: number,
    dt: number,
    profile: FollowCameraProfile
  ): void;
  snap(
    targetPosition: THREE.Vector3,
    headingRad: number,
    profile: FollowCameraProfile
  ): void;
}

export function createFollowCamera(camera: THREE.PerspectiveCamera): FollowCamera {
  const desiredPos = new THREE.Vector3();
  const desiredLook = new THREE.Vector3();
  const currentLook = new THREE.Vector3();
  let initialized = false;

  const computeDesired = (
    targetPosition: THREE.Vector3,
    headingRad: number,
    profile: FollowCameraProfile
  ) => {
    // Heading 0 faces -Z; positive heading turns left (counter-clockwise around +Y)
    const forwardX = -Math.sin(headingRad);
    const forwardZ = -Math.cos(headingRad);

    desiredPos.set(
      targetPosition.x - forwardX * profile.distance,
      targetPosition.y + profile.height,
      targetPosition.z - forwardZ * profile.distance
    );

    desiredLook.set(
      targetPosition.x + forwardX * profile.lookAhead,
      targetPosition.y + (profile.lookHeight ?? 0),
      targetPosition.z + forwardZ * profile.lookAhead
    );
  };

  return {
    snap(targetPosition, headingRad, profile) {
      computeDesired(targetPosition, headingRad, profile);
      camera.position.copy(desiredPos);
      currentLook.copy(desiredLook);
      camera.lookAt(currentLook);
      initialized = true;
    },
    update(targetPosition, headingRad, dt, profile) {
      computeDesired(targetPosition, headingRad, profile);
      if (!initialized) {
        camera.position.copy(desiredPos);
        currentLook.copy(desiredLook);
        camera.lookAt(currentLook);
        initialized = true;
        return;
      }

      const alpha = 1 - Math.exp(-(profile.smoothness ?? 5) * dt);
      camera.position.lerp(desiredPos, alpha);
      currentLook.lerp(desiredLook, alpha);
      camera.lookAt(currentLook);
    },
  };
}
