import {
  THREE,
  createMatteMaterial,
  resolveCircleBoxCollisions,
  type BoxCollider2D,
} from '@mandervia/engine';
import { WORLD_BOUNDS, isOnLand } from './world/geography.ts';

export type VehicleMode = 'air' | 'landing' | 'ground' | 'taking-off';

export interface VehicleControlsInput {
  /** Forward/reverse throttle in [-1, 1] */
  throttle: number;
  /** Steering in [-1, 1] (+1 turns left / CCW, -1 turns right / CW) */
  steer: number;
  /** Vertical climb/descend in [-1, 1] (+1 climbs, -1 descends) */
  vertical: number;
}

export interface VehicleState {
  readonly group: THREE.Group;
  readonly targetRing: THREE.Mesh;
  readonly position: THREE.Vector3;
  heading: number; // radians; 0 faces -Z, positive turns left (CCW)
  speed: number;
  mode: VehicleMode;
  toggleMode(): string | null; // returns optional feedback message if blocked
  teleport(x: number, y: number, z: number, heading: number, mode: VehicleMode): void;
  update(
    dt: number,
    controls: VehicleControlsInput,
    colliders: readonly BoxCollider2D[]
  ): void;
}

const AIR_MIN_ALT = 4.5;
const AIR_MAX_ALT = 155.0;
const TAKEOFF_ALT = 18.0;
const GROUND_Y = 0.28;
const VEHICLE_RADIUS = 0.95;

export function createVehicle(scene: THREE.Scene): VehicleState {
  const root = new THREE.Group();
  root.name = 'vtol-cruiser';

  // Visual sub-group so we can pitch/bank smoothly without disturbing heading
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const hullMat = createMatteMaterial(0xf2b705, { roughness: 0.4, metalness: 0.2 });
  const cabinMat = createMatteMaterial(0x223344, { roughness: 0.25, metalness: 0.5 });
  const wingMat = createMatteMaterial(0xe4eaf0, { roughness: 0.4, metalness: 0.35 });
  const wheelMat = createMatteMaterial(0x25282e, { roughness: 0.9 });
  const rotorMat = createMatteMaterial(0x1b222c, { roughness: 0.5, metalness: 0.4 });

  // Main chassis (oriented along -Z forward)
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.42, 2.05), hullMat);
  chassis.position.y = 0.34;
  chassis.castShadow = true;
  bodyPivot.add(chassis);

  // Tapered canopy
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.34, 1.1), cabinMat);
  canopy.position.set(0, 0.66, 0.05);
  canopy.castShadow = true;
  bodyPivot.add(canopy);

  // Subtle glowing headlights on front (-Z)
  const lightMat = new THREE.MeshStandardMaterial({
    color: 0xfff8d6,
    emissive: 0xffe484,
    emissiveIntensity: 0.9,
  });
  for (const sx of [-0.36, 0.36]) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.08), lightMat);
    lamp.position.set(sx, 0.36, -1.03);
    bodyPivot.add(lamp);
  }

  // Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.16, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelOffsets: [number, number][] = [
    [-0.6, -0.62],
    [0.6, -0.62],
    [-0.6, 0.62],
    [0.6, 0.62],
  ];
  for (const [wx, wz] of wheelOffsets) {
    const wheel = new THREE.Mesh(wheelGeo, wheelMat);
    wheel.position.set(wx, 0.22, wz);
    wheel.castShadow = true;
    bodyPivot.add(wheel);
  }

  // Fold-out VTOL wings + rotors
  const leftWing = new THREE.Group();
  const rightWing = new THREE.Group();
  leftWing.position.set(-0.58, 0.44, 0.05);
  rightWing.position.set(0.58, 0.44, 0.05);

  const wingGeo = new THREE.BoxGeometry(1.15, 0.08, 0.62);
  const lwMesh = new THREE.Mesh(wingGeo, wingMat);
  lwMesh.position.x = -0.58;
  lwMesh.castShadow = true;
  leftWing.add(lwMesh);

  const rwMesh = new THREE.Mesh(wingGeo, wingMat);
  rwMesh.position.x = 0.58;
  rwMesh.castShadow = true;
  rightWing.add(rwMesh);

  // Wingtip VTOL rotors
  const rotors: THREE.Mesh[] = [];
  const makeRotor = () => {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.04, 0.1), rotorMat);
    rotors.push(blade);
    return blade;
  };

  const leftRotor = makeRotor();
  leftRotor.position.set(-1.05, 0.12, 0);
  leftWing.add(leftRotor);

  const rightRotor = makeRotor();
  rightRotor.position.set(1.05, 0.12, 0);
  rightWing.add(rightRotor);

  const tailRotor = makeRotor();
  tailRotor.position.set(0, 0.65, 0.98);
  tailRotor.scale.setScalar(0.7);
  bodyPivot.add(tailRotor);

  bodyPivot.add(leftWing, rightWing);
  scene.add(root);

  // Landing reticle ring projected onto the ground directly below when airborne
  const targetRing = new THREE.Mesh(
    new THREE.RingGeometry(1.0, 1.45, 28),
    new THREE.MeshBasicMaterial({
      color: 0xffe066,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.78,
    })
  );
  targetRing.rotation.x = -Math.PI / 2;
  targetRing.position.y = 0.14;
  scene.add(targetRing);

  const position = new THREE.Vector3(24, 72, 26);
  let heading = -0.82; // Initially aimed northeast toward the expanded Mander City peninsula
  let speed = 0;
  let mode: VehicleMode = 'air';
  let wingDeploy = 1; // 1 = extended (air), 0 = folded (car)
  let visualRoll = 0;
  let visualPitch = 0;
  const landingSpot = new THREE.Vector3();

  const syncTransform = () => {
    root.position.copy(position);
    root.rotation.y = heading;
    bodyPivot.rotation.z = visualRoll;
    bodyPivot.rotation.x = visualPitch;

    // Fold wings upward/inward when transitioning to car mode
    leftWing.scale.x = 0.15 + wingDeploy * 0.85;
    rightWing.scale.x = 0.15 + wingDeploy * 0.85;
    leftWing.visible = wingDeploy > 0.08;
    rightWing.visible = wingDeploy > 0.08;
    tailRotor.visible = wingDeploy > 0.08;

    const airborne = mode !== 'ground';
    targetRing.visible = airborne;
    if (airborne) {
      targetRing.position.set(position.x, 0.34, position.z);
      const canLandHere = isOnLand(position.x, position.z);
      (targetRing.material as THREE.MeshBasicMaterial).color.setHex(
        canLandHere ? 0xffe066 : 0xff595e
      );
      const pulse = 1 + Math.sin(performance.now() * 0.006) * 0.08;
      targetRing.scale.setScalar(pulse);
    }
  };

  syncTransform();

  return {
    group: root,
    targetRing,
    position,
    get heading() {
      return heading;
    },
    set heading(v: number) {
      heading = v;
    },
    get speed() {
      return speed;
    },
    set speed(v: number) {
      speed = v;
    },
    get mode() {
      return mode;
    },
    set mode(v: VehicleMode) {
      mode = v;
    },

    toggleMode() {
      if (mode === 'air') {
        if (!isOnLand(position.x, position.z)) {
          return 'Fly over land or Mander City to land.';
        }
        landingSpot.set(position.x, GROUND_Y, position.z);
        mode = 'landing';
        return null;
      }
      if (mode === 'ground') {
        mode = 'taking-off';
        return null;
      }
      if (mode === 'landing') {
        mode = 'taking-off';
        return null;
      }
      return null;
    },

    teleport(x, y, z, newHeading, newMode) {
      position.set(x, y, z);
      heading = newHeading;
      speed = 0;
      mode = newMode;
      wingDeploy = newMode === 'ground' ? 0 : 1;
      visualRoll = 0;
      visualPitch = 0;
      syncTransform();
    },

    update(dt, controls, colliders) {
      const clamp1 = (v: number) => Math.max(-1, Math.min(1, v));
      // Gentle response curve gives finer precision for small thumbstick movements
      // while keeping keyboard (±1) and full deflection at identical top speeds.
      const shape = (v: number) => {
        const c = clamp1(v);
        return Math.sign(c) * Math.pow(Math.abs(c), 1.45);
      };

      const throttle = shape(controls.throttle);
      const steer = shape(controls.steer);
      const vertical = clamp1(controls.vertical);

      if (mode === 'air') {
        // Relaxed flight speed scaling gently with altitude
        const altFactor = 1 + (position.y - AIR_MIN_ALT) / 42;
        const maxAirSpeed = 15 * altFactor;
        const targetSpeed =
          throttle >= 0 ? maxAirSpeed * throttle : maxAirSpeed * 0.4 * throttle;

        const accelRate = Math.abs(targetSpeed) > Math.abs(speed) ? 2.2 : 3.4;
        speed += (targetSpeed - speed) * Math.min(1, dt * accelRate);
        heading += steer * 1.15 * dt;

        const fx = -Math.sin(heading);
        const fz = -Math.cos(heading);
        position.x += fx * speed * dt;
        position.z += fz * speed * dt;

        // Smooth, controlled vertical climb/descend
        const vSpeed = 12 + position.y * 0.12;
        position.y = Math.max(
          AIR_MIN_ALT,
          Math.min(AIR_MAX_ALT, position.y + vertical * vSpeed * dt)
        );

        // Soft world boundary clamp
        position.x = Math.max(WORLD_BOUNDS.minX, Math.min(WORLD_BOUNDS.maxX, position.x));
        position.z = Math.max(WORLD_BOUNDS.minZ, Math.min(WORLD_BOUNDS.maxZ, position.z));

        wingDeploy = Math.min(1, wingDeploy + dt * 3);
        const targetRoll = steer * 0.32;
        const targetPitch = -throttle * 0.1;
        visualRoll += (targetRoll - visualRoll) * Math.min(1, dt * 6);
        visualPitch += (targetPitch - visualPitch) * Math.min(1, dt * 6);
      } else if (mode === 'landing') {
        // Nudge away from any building roof while descending vertically
        resolveCircleBoxCollisions(landingSpot, VEHICLE_RADIUS + 0.35, colliders);
        position.x += (landingSpot.x - position.x) * Math.min(1, dt * 6);
        position.z += (landingSpot.z - position.z) * Math.min(1, dt * 6);

        const descentRate = Math.max(10, (position.y - GROUND_Y) * 2.2);
        position.y = Math.max(GROUND_Y, position.y - descentRate * dt);
        speed *= Math.max(0, 1 - dt * 5);

        visualRoll += (0 - visualRoll) * Math.min(1, dt * 8);
        visualPitch += (0 - visualPitch) * Math.min(1, dt * 8);

        if (position.y <= GROUND_Y + 0.05) {
          position.y = GROUND_Y;
          speed = 0;
          mode = 'ground';
        }
      } else if (mode === 'taking-off') {
        wingDeploy = Math.min(1, wingDeploy + dt * 3.5);
        const climbRate = Math.max(9, (TAKEOFF_ALT - position.y) * 2.2);
        position.y = Math.min(TAKEOFF_ALT, position.y + climbRate * dt);
        speed *= Math.max(0, 1 - dt * 4);

        visualRoll += (0 - visualRoll) * Math.min(1, dt * 8);
        visualPitch += (0 - visualPitch) * Math.min(1, dt * 8);

        if (position.y >= TAKEOFF_ALT - 0.15) {
          position.y = TAKEOFF_ALT;
          mode = 'air';
        }
      } else if (mode === 'ground') {
        const maxCarSpeed = 11.5;
        const targetSpeed =
          throttle >= 0 ? maxCarSpeed * throttle : maxCarSpeed * 0.45 * throttle;

        // Gentle acceleration, crisp braking when you let go
        const accelRate = Math.abs(targetSpeed) > Math.abs(speed) ? 2.8 : 4.6;
        speed += (targetSpeed - speed) * Math.min(1, dt * accelRate);

        // Smooth car-like steering along curved streets
        const dirSign = speed < -0.4 ? -1 : 1;
        const steerScale = Math.abs(speed) > 0.4 ? 1.0 : 0.6;
        heading += steer * dirSign * 1.35 * steerScale * dt;

        const prevX = position.x;
        const prevZ = position.z;

        const fx = -Math.sin(heading);
        const fz = -Math.cos(heading);
        position.x += fx * speed * dt;
        position.z += fz * speed * dt;
        position.y = GROUND_Y;

        // Prevent driving into buildings
        const hitBuilding = resolveCircleBoxCollisions(position, VEHICLE_RADIUS, colliders);
        if (hitBuilding) {
          speed *= 0.6;
        }

        // Prevent driving off land into the sea or lagoons
        if (!isOnLand(position.x, position.z)) {
          position.x = prevX;
          position.z = prevZ;
          speed *= -0.2;
        }

        wingDeploy = Math.max(0, wingDeploy - dt * 3.5);
        visualRoll += (0 - visualRoll) * Math.min(1, dt * 10);
        visualPitch += (0 - visualPitch) * Math.min(1, dt * 10);
      }

      // Spin rotors proportional to wing deployment
      const rotorSpeed = wingDeploy > 0.05 ? 24 * wingDeploy : 0;
      for (const r of rotors) {
        r.rotation.y += rotorSpeed * dt;
      }

      syncTransform();
    },
  };
}
