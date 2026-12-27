import type { PlayerInput } from '../core/types';

const KEYS: Record<string, keyof PlayerInput> = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  Space: 'heave',
  ArrowUp: 'heave',
  KeyW: 'heave',
};

/** Merges keyboard and touch buttons into one simple input. Several fingers can press at once. */
export class Controls {
  enabled = false;
  private readonly held = new Map<string, keyof PlayerInput>();
  private heaveQueued = false;
  private readonly current: PlayerInput = { left: false, right: false, heave: false };

  constructor(private readonly onChange: (action: keyof PlayerInput, down: boolean) => void) {
    window.addEventListener('keydown', (event) => {
      const action = KEYS[event.code];
      if (!action || !this.enabled) return;
      event.preventDefault();
      if (!event.repeat) this.press(event.code, action);
    });
    window.addEventListener('keyup', (event) => this.release(event.code));
    window.addEventListener('blur', () => this.releaseAll());
  }

  /** Turns a button on the page into a control. */
  bindButton(button: HTMLElement, action: keyof PlayerInput): void {
    button.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      if (this.enabled) this.press(`pointer-${event.pointerId}`, action);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
      button.addEventListener(type, (event) => this.release(`pointer-${event.pointerId}`));
    }
    button.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  /** What is held now. A heave is reported once for each press. */
  read(): PlayerInput {
    this.current.left = this.isHeld('left');
    this.current.right = this.isHeld('right');
    this.current.heave = this.heaveQueued;
    this.heaveQueued = false;
    return this.current;
  }

  /** Whether Pull Force is still held down. */
  get holdsForce(): boolean {
    return this.isHeld('heave');
  }

  releaseAll(): void {
    for (const source of [...this.held.keys()]) this.release(source);
    this.heaveQueued = false;
  }

  private isHeld(action: keyof PlayerInput): boolean {
    for (const held of this.held.values()) if (held === action) return true;
    return false;
  }

  private press(source: string, action: keyof PlayerInput): void {
    this.held.set(source, action);
    if (action === 'heave') this.heaveQueued = true;
    this.onChange(action, true);
  }

  private release(source: string): void {
    const action = this.held.get(source);
    if (!action) return;
    this.held.delete(source);
    if (!this.isHeld(action)) this.onChange(action, false);
  }
}
