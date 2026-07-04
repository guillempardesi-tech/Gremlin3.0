import { ARENA, Vec3 } from './protocol';

export const PLAYER_RADIUS = 0.4;
export const PLAYER_EYE_HEIGHT = 1.6;
export const PLAYER_HIT_RADIUS = 0.5;

const MOVE_SPEED = 6;
const SPRINT_MULT = 1.6;
const JUMP_VELOCITY = 6.5;
const GRAVITY = -18;
const MAX_DT_MS = 100;

export interface MoveState {
  pos: Vec3;
  velY: number;
  onGround: boolean;
}

export interface MoveInput {
  moveX: number;
  moveZ: number;
  yaw: number;
  jump: boolean;
  sprint: boolean;
  dtMs: number;
}

export function stepMovement(state: MoveState, input: MoveInput): MoveState {
  const dt = Math.min(Math.max(input.dtMs, 0), MAX_DT_MS) / 1000;
  const speed = MOVE_SPEED * (input.sprint ? SPRINT_MULT : 1);

  const sinYaw = Math.sin(input.yaw);
  const cosYaw = Math.cos(input.yaw);
  const forwardX = -sinYaw;
  const forwardZ = -cosYaw;
  const rightX = cosYaw;
  const rightZ = -sinYaw;

  let dx = forwardX * input.moveZ + rightX * input.moveX;
  let dz = forwardZ * input.moveZ + rightZ * input.moveX;
  const len = Math.hypot(dx, dz);
  if (len > 1e-4) {
    dx /= len;
    dz /= len;
  }

  let x = state.pos.x + dx * speed * dt;
  let z = state.pos.z + dz * speed * dt;
  let y = state.pos.y;
  let velY = state.velY;
  let onGround = state.onGround;

  if (input.jump && onGround) {
    velY = JUMP_VELOCITY;
    onGround = false;
  }
  velY += GRAVITY * dt;
  y += velY * dt;
  if (y <= 0) {
    y = 0;
    velY = 0;
    onGround = true;
  }

  for (const ob of ARENA.obstacles) {
    if (y >= ob.h) continue;
    const halfW = ob.w / 2 + PLAYER_RADIUS;
    const halfD = ob.d / 2 + PLAYER_RADIUS;
    const dxo = x - ob.x;
    const dzo = z - ob.z;
    if (Math.abs(dxo) < halfW && Math.abs(dzo) < halfD) {
      const overlapX = halfW - Math.abs(dxo);
      const overlapZ = halfD - Math.abs(dzo);
      if (overlapX < overlapZ) {
        x += overlapX * (dxo >= 0 ? 1 : -1);
      } else {
        z += overlapZ * (dzo >= 0 ? 1 : -1);
      }
    }
  }

  const boundX = ARENA.width / 2 - PLAYER_RADIUS;
  const boundZ = ARENA.depth / 2 - PLAYER_RADIUS;
  x = Math.max(-boundX, Math.min(boundX, x));
  z = Math.max(-boundZ, Math.min(boundZ, z));

  return { pos: { x, y, z }, velY, onGround };
}
