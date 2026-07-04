import * as THREE from 'three';
import { SHOOT_COOLDOWN_MS } from '../../../shared/protocol';
import type { Vec3 } from '../../../shared/protocol';

const TRACER_LIFETIME_MS = 90;

interface Tracer {
  line: THREE.Line;
  expiresAt: number;
}

export class Weapon {
  private scene: THREE.Scene;
  private lastShotAt = 0;
  private seq = 0;
  private tracers: Tracer[] = [];

  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }

  canFire(): boolean {
    return performance.now() - this.lastShotAt >= SHOOT_COOLDOWN_MS;
  }

  /** Fires from the camera's current position/orientation. Returns the shoot message to
   * send to the server, or null if still on cooldown. */
  fire(camera: THREE.Camera): { seq: number; origin: Vec3; dir: Vec3 } | null {
    if (!this.canFire()) return null;
    this.lastShotAt = performance.now();
    this.seq += 1;

    const origin = camera.position.clone();
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);

    this.spawnTracer(origin, dir);

    return {
      seq: this.seq,
      origin: { x: origin.x, y: origin.y, z: origin.z },
      dir: { x: dir.x, y: dir.y, z: dir.z },
    };
  }

  update(): void {
    const now = performance.now();
    this.tracers = this.tracers.filter((t) => {
      if (now >= t.expiresAt) {
        this.scene.remove(t.line);
        return false;
      }
      return true;
    });
  }

  private spawnTracer(origin: THREE.Vector3, dir: THREE.Vector3): void {
    const end = origin.clone().add(dir.clone().multiplyScalar(60));
    const geometry = new THREE.BufferGeometry().setFromPoints([origin, end]);
    const material = new THREE.LineBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.85 });
    const line = new THREE.Line(geometry, material);
    this.scene.add(line);
    this.tracers.push({ line, expiresAt: performance.now() + TRACER_LIFETIME_MS });
  }
}
