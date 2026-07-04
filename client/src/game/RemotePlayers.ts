import * as THREE from 'three';
import type { PlayerState, Vec3 } from '../../../shared/protocol';

const SMOOTHING = 12; // higher = snappier convergence to the latest server position

interface RemoteEntity {
  mesh: THREE.Group;
  target: Vec3;
  targetYaw: number;
}

export class RemotePlayers {
  private scene: THREE.Scene;
  private entities = new Map<string, RemoteEntity>();

  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }

  sync(players: PlayerState[], selfId: string): void {
    const seen = new Set<string>();

    for (const p of players) {
      if (p.id === selfId) continue;
      seen.add(p.id);

      let entity = this.entities.get(p.id);
      if (!entity) {
        entity = { mesh: this.buildMesh(), target: p.pos, targetYaw: p.yaw };
        entity.mesh.position.set(p.pos.x, p.pos.y, p.pos.z);
        this.scene.add(entity.mesh);
        this.entities.set(p.id, entity);
      }

      entity.target = p.pos;
      entity.targetYaw = p.yaw;
      entity.mesh.visible = p.alive;
    }

    for (const [id, entity] of this.entities) {
      if (!seen.has(id)) {
        this.scene.remove(entity.mesh);
        this.entities.delete(id);
      }
    }
  }

  remove(id: string): void {
    const entity = this.entities.get(id);
    if (!entity) return;
    this.scene.remove(entity.mesh);
    this.entities.delete(id);
  }

  update(dt: number): void {
    const alpha = 1 - Math.exp(-SMOOTHING * dt);
    for (const entity of this.entities.values()) {
      entity.mesh.position.x += (entity.target.x - entity.mesh.position.x) * alpha;
      entity.mesh.position.y += (entity.target.y - entity.mesh.position.y) * alpha;
      entity.mesh.position.z += (entity.target.z - entity.mesh.position.z) * alpha;

      let diff = entity.targetYaw - entity.mesh.rotation.y;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      entity.mesh.rotation.y += diff * alpha;
    }
  }

  /** All meshes, used as raycast targets for the local weapon's visual hit test. */
  get meshes(): THREE.Object3D[] {
    return Array.from(this.entities.values()).map((e) => e.mesh);
  }

  private buildMesh(): THREE.Group {
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xd94848 });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 1.0, 4, 8), bodyMat);
    body.position.y = 0.9;
    group.add(body);

    const headMat = new THREE.MeshStandardMaterial({ color: 0xe8b98a });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), headMat);
    head.position.y = 1.65;
    group.add(head);

    return group;
  }
}
