import { MoveState, stepMovement } from '../../../shared/movement';
import type { PlayerInput, Vec3 } from '../../../shared/protocol';

export class LocalPlayer {
  move: MoveState;
  private seq = 0;
  private pending: PlayerInput[] = [];

  constructor(spawn: Vec3) {
    this.move = { pos: { ...spawn }, velY: 0, onGround: true };
  }

  /** Applies a locally-predicted step and records it for later reconciliation. Returns
   * the input to send to the server. */
  applyInput(params: {
    moveX: number;
    moveZ: number;
    yaw: number;
    pitch: number;
    jump: boolean;
    sprint: boolean;
    dtMs: number;
  }): PlayerInput {
    this.seq += 1;
    const input: PlayerInput = { seq: this.seq, ...params };
    this.move = stepMovement(this.move, input);
    this.pending.push(input);
    if (this.pending.length > 240) this.pending.shift();
    return input;
  }

  /** Reconciles local prediction against an authoritative server snapshot, replaying
   * any inputs the server hasn't processed yet. */
  reconcile(serverPos: Vec3, lastProcessedSeq: number): void {
    this.pending = this.pending.filter((i) => i.seq > lastProcessedSeq);

    let state: MoveState = { pos: { ...serverPos }, velY: this.move.velY, onGround: this.move.onGround };
    for (const input of this.pending) {
      state = stepMovement(state, input);
    }
    this.move = state;
  }

  teleport(pos: Vec3): void {
    this.move = { pos: { ...pos }, velY: 0, onGround: true };
    this.pending = [];
  }
}
