export interface KeyboardInput {
  isDown(code: string): boolean;
  isAnyDown(codes: readonly string[]): boolean;
  onKeyDown(code: string, handler: () => void): () => void;
  dispose(): void;
}

const PREVENT_DEFAULT_CODES = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space',
]);

export function createKeyboardInput(target: Window = window): KeyboardInput {
  const pressed = new Set<string>();
  const handlers = new Map<string, Set<() => void>>();

  const handleKeyDown = (event: KeyboardEvent) => {
    const el = event.target as HTMLElement | null;
    if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) {
      return;
    }
    if (PREVENT_DEFAULT_CODES.has(event.code)) {
      event.preventDefault();
    }
    const wasDown = pressed.has(event.code);
    pressed.add(event.code);

    if (!wasDown) {
      const listeners = handlers.get(event.code);
      if (listeners) {
        listeners.forEach((fn) => fn());
      }
    }
  };

  const handleKeyUp = (event: KeyboardEvent) => {
    pressed.delete(event.code);
  };

  const handleBlur = () => {
    pressed.clear();
  };

  target.addEventListener('keydown', handleKeyDown, { passive: false });
  target.addEventListener('keyup', handleKeyUp);
  target.addEventListener('blur', handleBlur);

  return {
    isDown(code: string) {
      return pressed.has(code);
    },
    isAnyDown(codes: readonly string[]) {
      return codes.some((code) => pressed.has(code));
    },
    onKeyDown(code: string, handler: () => void) {
      let set = handlers.get(code);
      if (!set) {
        set = new Set();
        handlers.set(code, set);
      }
      set.add(handler);
      return () => {
        set?.delete(handler);
      };
    },
    dispose() {
      target.removeEventListener('keydown', handleKeyDown);
      target.removeEventListener('keyup', handleKeyUp);
      target.removeEventListener('blur', handleBlur);
      pressed.clear();
      handlers.clear();
    },
  };
}
