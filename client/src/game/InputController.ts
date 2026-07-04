const MOUSE_SENSITIVITY = 0.0022;
const MAX_PITCH = Math.PI / 2 - 0.05;

export class InputController {
  yaw = 0;
  pitch = 0;

  private keys = new Set<string>();
  private canvas: HTMLCanvasElement;
  private shootHandler: (() => void) | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;

    window.addEventListener('keydown', (e) => this.keys.add(e.code));
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));

    document.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement !== canvas) return;
      this.yaw -= e.movementX * MOUSE_SENSITIVITY;
      this.pitch -= e.movementY * MOUSE_SENSITIVITY;
      this.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, this.pitch));
    });

    canvas.addEventListener('mousedown', (e) => {
      if (e.button === 0 && document.pointerLockElement === canvas) {
        this.shootHandler?.();
      }
    });
  }

  get isLocked(): boolean {
    return document.pointerLockElement === this.canvas;
  }

  requestLock(): void {
    this.canvas.requestPointerLock();
  }

  onShoot(handler: () => void): void {
    this.shootHandler = handler;
  }

  /** Resets transient key state; call when losing pointer lock so keys don't get stuck "held". */
  reset(): void {
    this.keys.clear();
  }

  get moveX(): number {
    const left = this.keys.has('KeyA') ? 1 : 0;
    const right = this.keys.has('KeyD') ? 1 : 0;
    return right - left;
  }

  get moveZ(): number {
    // shared/movement.ts treats moveZ = +1 as "forward" (see stepMovement's forwardX/forwardZ).
    const forward = this.keys.has('KeyW') ? 1 : 0;
    const back = this.keys.has('KeyS') ? 1 : 0;
    return forward - back;
  }

  get jump(): boolean {
    return this.keys.has('Space');
  }

  get sprint(): boolean {
    return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
  }
}
