import { THREE } from '@mandervia/engine';

export type MapLabelVariant = 'banner' | 'region' | 'water' | 'landmark';

export interface MapLabel {
  readonly sprite: THREE.Sprite;
  readonly variant: MapLabelVariant;
  readonly anchorX: number;
  readonly anchorZ: number;
  readonly airY: number;
  readonly groundY: number;
  /** Horizontal offset toward the car in ground mode so the label hovers on the street-facing side */
  readonly groundOffset: number;
  readonly airTexture: THREE.CanvasTexture;
  readonly groundTexture: THREE.CanvasTexture | null;
  readonly airScale: readonly [number, number];
  readonly groundScale: readonly [number, number];
  /** Horizontal distance (in ground/car mode) at which the sign starts fading in */
  readonly groundFadeStart: number;
  /** Horizontal distance (in ground/car mode) at which the sign is fully visible */
  readonly groundFullDist: number;
  currentOpacity: number;
  usingGroundStyle: boolean;
}

export interface MapLabelOptions {
  text: string;
  position: [number, number, number];
  variant?: MapLabelVariant;
  scale?: number;
  groundY?: number;
  groundOffset?: number;
  groundFadeStart?: number;
  groundFullDist?: number;
}

function renderLabelTexture(
  text: string,
  variant: MapLabelVariant,
  textOnly: boolean
): { texture: THREE.CanvasTexture; aspect: number } {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;

  const fontSize = textOnly
    ? 26
    : variant === 'banner'
      ? 38
      : variant === 'region'
        ? 30
        : variant === 'water'
          ? 28
          : 24;
  const fontStyle = variant === 'water' ? 'italic 600' : '700';
  const fontFamily = 'Georgia, "Times New Roman", serif';
  ctx.font = `${fontStyle} ${fontSize}px ${fontFamily}`;

  const textWidth = Math.ceil(ctx.measureText(text).width);
  const padX = textOnly ? 14 : variant === 'banner' ? 28 : 18;
  const padY = textOnly ? 8 : variant === 'banner' ? 14 : 10;
  // Extra bottom room on ground text-only labels for a downward pointer arrow
  const arrowSpace = textOnly ? 18 : 0;
  canvas.width = textWidth + padX * 2;
  canvas.height = fontSize + padY * 2 + arrowSpace;

  ctx.font = `${fontStyle} ${fontSize}px ${fontFamily}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const w = canvas.width;
  const h = canvas.height;
  const r = variant === 'banner' ? 10 : 8;

  if (!textOnly && variant !== 'water') {
    ctx.beginPath();
    ctx.moveTo(r, 2);
    ctx.lineTo(w - r, 2);
    ctx.quadraticCurveTo(w - 2, 2, w - 2, r);
    ctx.lineTo(w - 2, h - r);
    ctx.quadraticCurveTo(w - 2, h - 2, w - r, h - 2);
    ctx.lineTo(r, h - 2);
    ctx.quadraticCurveTo(2, h - 2, 2, h - r);
    ctx.lineTo(2, r);
    ctx.quadraticCurveTo(2, 2, r, 2);
    ctx.closePath();

    if (variant === 'banner') {
      ctx.fillStyle = 'rgba(244, 232, 200, 0.96)';
      ctx.fill();
      ctx.strokeStyle = '#4a3b2c';
      ctx.lineWidth = 4;
      ctx.stroke();
    } else if (variant === 'region') {
      ctx.fillStyle = 'rgba(246, 237, 214, 0.88)';
      ctx.fill();
      ctx.strokeStyle = '#5a4a38';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(248, 240, 222, 0.92)';
      ctx.fill();
      ctx.strokeStyle = '#6c5a46';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  if (variant === 'water') {
    ctx.fillStyle = 'rgba(28, 56, 72, 0.88)';
    ctx.strokeStyle = 'rgba(235, 244, 246, 0.78)';
    ctx.lineWidth = 5;
    ctx.strokeText(text, w / 2, h / 2);
    ctx.fillText(text, w / 2, h / 2);
  } else if (textOnly) {
    // Crisp text-only street-level label with warm parchment halo + downward pointer arrow
    const textY = padY + fontSize / 2;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(248, 241, 224, 0.95)';
    ctx.lineWidth = 6;
    ctx.strokeText(text, w / 2, textY);
    ctx.fillStyle = '#241b12';
    ctx.fillText(text, w / 2, textY);

    // Downward triangle pointer pointing directly at the building/landmark
    const tipY = h - 4;
    const baseY = tipY - 11;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 8, baseY);
    ctx.lineTo(w / 2 + 8, baseY);
    ctx.lineTo(w / 2, tipY);
    ctx.closePath();
    ctx.strokeStyle = 'rgba(248, 241, 224, 0.95)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#a8553e';
    ctx.fill();
  } else {
    ctx.fillStyle = '#2b2117';
    ctx.fillText(text, w / 2, h / 2 + 1);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;

  return { texture, aspect: w / h };
}

/**
 * Renders a crisp hand-drawn cartographic label onto a CanvasTexture sprite.
 * Landmark labels get a street-level text-only + arrow variant placed low on
 * the street-facing side of the building so it stays cleanly in view on desktop and phones.
 */
export function createMapLabel(
  parent: THREE.Object3D,
  options: MapLabelOptions
): MapLabel {
  const {
    text,
    position,
    variant = 'region',
    scale = 1,
    groundY = 2.4,
    groundOffset = 4.0,
    groundFadeStart = 28,
    groundFullDist = 16,
  } = options;

  const air = renderLabelTexture(text, variant, false);
  const ground = variant === 'landmark' ? renderLabelTexture(text, variant, true) : null;

  const material = new THREE.SpriteMaterial({
    map: air.texture,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  });

  const airHeight =
    (variant === 'banner' ? 5.6 : variant === 'region' ? 3.8 : variant === 'water' ? 4.2 : 2.2) *
    scale;
  const airScale: [number, number] = [airHeight * air.aspect, airHeight];

  // Compact street-level height (includes the downward pointer arrow)
  const groundHeight = 1.25 * scale;
  const groundScale: [number, number] = ground
    ? [groundHeight * ground.aspect, groundHeight]
    : airScale;

  const sprite = new THREE.Sprite(material);
  sprite.position.set(position[0], position[1], position[2]);
  sprite.scale.set(airScale[0], airScale[1], 1);
  parent.add(sprite);

  return {
    sprite,
    variant,
    anchorX: position[0],
    anchorZ: position[2],
    airY: position[1],
    groundY,
    groundOffset,
    airTexture: air.texture,
    groundTexture: ground ? ground.texture : null,
    airScale,
    groundScale,
    groundFadeStart,
    groundFullDist,
    currentOpacity: 1,
    usingGroundStyle: false,
  };
}

/**
 * - In the air: signs sit above roofs with their map-styled sign plaques.
 * - On the ground (car mode): landmark signs drop to eye height (y ≈ 2.4) on the
 *   street-facing side of the building with a pointer arrow, staying below the top HUD
 *   on both desktop and phones and fading in only as you approach.
 */
export function updateMapLabels(
  labels: readonly MapLabel[],
  vehiclePos: THREE.Vector3,
  isAirborne: boolean,
  dt: number
): void {
  const fadeRate = Math.min(1, dt * 6.5);

  for (const label of labels) {
    const mat = label.sprite.material as THREE.SpriteMaterial;
    const wantGroundStyle = !isAirborne && label.groundTexture !== null;

    if (wantGroundStyle !== label.usingGroundStyle) {
      label.usingGroundStyle = wantGroundStyle;
      mat.map = wantGroundStyle ? label.groundTexture : label.airTexture;
      mat.depthTest = !wantGroundStyle;
      mat.needsUpdate = true;
      label.sprite.renderOrder = wantGroundStyle ? 10 : 0;
      const [sw, sh] = wantGroundStyle ? label.groundScale : label.airScale;
      label.sprite.scale.set(sw, sh, 1);
    }

    let targetOpacity = 0;

    if (isAirborne) {
      label.sprite.position.set(label.anchorX, label.airY, label.anchorZ);
      if (label.variant === 'banner') {
        const alt = vehiclePos.y;
        if (alt >= 60) {
          targetOpacity = 1;
        } else if (alt > 40) {
          targetOpacity = (alt - 40) / 20;
        } else {
          targetOpacity = 0;
        }
      } else {
        targetOpacity = 1;
      }
    } else if (label.variant === 'landmark') {
      const dx = vehiclePos.x - label.anchorX;
      const dz = vehiclePos.z - label.anchorZ;
      const dist = Math.hypot(dx, dz);

      if (dist <= label.groundFullDist) {
        targetOpacity = 1;
      } else if (dist < label.groundFadeStart) {
        targetOpacity =
          (label.groundFadeStart - dist) /
          Math.max(0.001, label.groundFadeStart - label.groundFullDist);
      }

      // Place on the street-facing side of the building at low eye height (well below top HUD)
      const invDist = dist > 0.001 ? 1 / dist : 0;
      const shift = Math.min(label.groundOffset, dist * 0.42);
      label.sprite.position.set(
        label.anchorX + dx * invDist * shift,
        label.groundY,
        label.anchorZ + dz * invDist * shift
      );
    }

    label.currentOpacity += (targetOpacity - label.currentOpacity) * fadeRate;

    if (label.currentOpacity < 0.02) {
      label.currentOpacity = 0;
      label.sprite.visible = false;
    } else {
      label.sprite.visible = true;
      mat.opacity = label.currentOpacity;
    }
  }
}
