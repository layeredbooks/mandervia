export interface VirtualJoystickOptions {
  /** Max pixel displacement from center (defaults to half base width minus knob radius) */
  maxRadius?: number;
  /** Normalized deadzone in [0, 1) (defaults to 0.12) */
  deadzone?: number;
}

export interface VirtualJoystick {
  /** Normalized horizontal axis: -1 (left) to +1 (right) */
  readonly x: number;
  /** Normalized vertical axis: -1 (down/back) to +1 (up/forward) */
  readonly y: number;
  readonly active: boolean;
  dispose(): void;
}

export interface HoldButton {
  readonly pressed: boolean;
  dispose(): void;
}

export function isTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(pointer: coarse)').matches ||
    navigator.maxTouchPoints > 0
  );
}

/**
 * Binds a multi-touch-safe virtual thumbstick to a base ring element and knob element.
 */
export function createVirtualJoystick(
  baseEl: HTMLElement,
  knobEl: HTMLElement,
  options: VirtualJoystickOptions = {}
): VirtualJoystick {
  const deadzone = options.deadzone ?? 0.12;
  let activePointerId: number | null = null;
  let originX = 0;
  let originY = 0;
  let valueX = 0;
  let valueY = 0;

  const getMaxRadius = () => {
    if (options.maxRadius !== undefined) return options.maxRadius;
    const baseRect = baseEl.getBoundingClientRect();
    const knobRect = knobEl.getBoundingClientRect();
    return Math.max(20, (baseRect.width - knobRect.width) / 2);
  };

  const setKnobOffset = (dx: number, dy: number) => {
    knobEl.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
  };

  const applyDeadzone = (v: number): number => {
    const abs = Math.abs(v);
    if (abs <= deadzone) return 0;
    return Math.sign(v) * ((abs - deadzone) / (1 - deadzone));
  };

  const updateFromClient = (clientX: number, clientY: number) => {
    const maxR = getMaxRadius();
    let dx = clientX - originX;
    let dy = clientY - originY;
    const dist = Math.hypot(dx, dy);

    if (dist > maxR) {
      const scale = maxR / dist;
      dx *= scale;
      dy *= scale;
    }

    setKnobOffset(dx, dy);
    valueX = applyDeadzone(dx / maxR);
    // Screen Y grows downward; invert so pushing thumb up gives +1 forward
    valueY = applyDeadzone(-dy / maxR);
  };

  const reset = () => {
    activePointerId = null;
    valueX = 0;
    valueY = 0;
    baseEl.classList.remove('active');
    setKnobOffset(0, 0);
  };

  const onPointerDown = (event: PointerEvent) => {
    if (activePointerId !== null) return;
    event.preventDefault();
    activePointerId = event.pointerId;
    baseEl.setPointerCapture(event.pointerId);
    baseEl.classList.add('active');

    const rect = baseEl.getBoundingClientRect();
    originX = rect.left + rect.width / 2;
    originY = rect.top + rect.height / 2;
    updateFromClient(event.clientX, event.clientY);
  };

  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerId !== activePointerId) return;
    event.preventDefault();
    updateFromClient(event.clientX, event.clientY);
  };

  const onPointerUp = (event: PointerEvent) => {
    if (event.pointerId !== activePointerId) return;
    event.preventDefault();
    reset();
  };

  baseEl.addEventListener('pointerdown', onPointerDown);
  baseEl.addEventListener('pointermove', onPointerMove);
  baseEl.addEventListener('pointerup', onPointerUp);
  baseEl.addEventListener('pointercancel', onPointerUp);
  baseEl.addEventListener('lostpointercapture', reset);

  return {
    get x() {
      return valueX;
    },
    get y() {
      return valueY;
    },
    get active() {
      return activePointerId !== null;
    },
    dispose() {
      baseEl.removeEventListener('pointerdown', onPointerDown);
      baseEl.removeEventListener('pointermove', onPointerMove);
      baseEl.removeEventListener('pointerup', onPointerUp);
      baseEl.removeEventListener('pointercancel', onPointerUp);
      baseEl.removeEventListener('lostpointercapture', reset);
      reset();
    },
  };
}

/**
 * Multi-touch-safe hold button (e.g., Climb / Descend on touch screens).
 */
export function createHoldButton(el: HTMLElement): HoldButton {
  let activePointerId: number | null = null;

  const release = () => {
    activePointerId = null;
    el.classList.remove('pressed');
  };

  const onPointerDown = (event: PointerEvent) => {
    if (activePointerId !== null) return;
    event.preventDefault();
    activePointerId = event.pointerId;
    el.setPointerCapture(event.pointerId);
    el.classList.add('pressed');
  };

  const onPointerUp = (event: PointerEvent) => {
    if (event.pointerId !== activePointerId) return;
    event.preventDefault();
    release();
  };

  el.addEventListener('pointerdown', onPointerDown);
  el.addEventListener('pointerup', onPointerUp);
  el.addEventListener('pointercancel', onPointerUp);
  el.addEventListener('lostpointercapture', release);

  return {
    get pressed() {
      return activePointerId !== null;
    },
    dispose() {
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('pointerup', onPointerUp);
      el.removeEventListener('pointercancel', onPointerUp);
      el.removeEventListener('lostpointercapture', release);
      release();
    },
  };
}
