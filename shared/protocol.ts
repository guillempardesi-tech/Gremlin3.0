export const TICK_RATE = 30;
export const MAX_HEALTH = 100;
export const HIT_DAMAGE = 25;
export const SHOOT_RANGE = 100;
export const RESPAWN_MS = 3000;
export const SHOOT_COOLDOWN_MS = 150;

export const ARENA = {
  width: 60,
  depth: 60,
  wallHeight: 6,
  obstacles: [
    { x: -10, z: -10, w: 4, d: 4, h: 3 },
    { x: 10, z: 10, w: 4, d: 4, h: 3 },
    { x: 0, z: 0, w: 6, d: 2, h: 2 },
    { x: -15, z: 15, w: 3, d: 8, h: 3 },
    { x: 15, z: -15, w: 3, d: 8, h: 3 },
    { x: 18, z: 0, w: 2, d: 10, h: 2.5 },
    { x: -18, z: 0, w: 2, d: 10, h: 2.5 },
  ],
} as const;

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface PlayerInput {
  seq: number;
  moveX: number;
  moveZ: number;
  yaw: number;
  pitch: number;
  jump: boolean;
  sprint: boolean;
  dtMs: number;
}

export type ClientMessage =
  | { type: 'join'; name: string }
  | { type: 'input'; input: PlayerInput }
  | { type: 'shoot'; seq: number; origin: Vec3; dir: Vec3 }
  | { type: 'ping'; t: number };

export interface PlayerState {
  id: string;
  name: string;
  pos: Vec3;
  yaw: number;
  pitch: number;
  health: number;
  kills: number;
  deaths: number;
  alive: boolean;
}

export type ServerMessage =
  | { type: 'welcome'; id: string; arena: typeof ARENA; tickRate: number }
  | {
      type: 'state';
      tick: number;
      players: PlayerState[];
      you: { pos: Vec3; health: number; lastProcessedInputSeq: number };
    }
  | { type: 'hit'; shooterId: string; targetId: string; damage: number; targetHealthAfter: number }
  | { type: 'kill'; killerId: string; killerName: string; victimId: string; victimName: string }
  | { type: 'respawn'; id: string; pos: Vec3 }
  | { type: 'playerLeft'; id: string }
  | { type: 'pong'; t: number };
