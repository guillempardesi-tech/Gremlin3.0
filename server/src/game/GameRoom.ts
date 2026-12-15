import { randomUUID } from 'node:crypto';
import {
  ARENA,
  ClientMessage,
  HIT_DAMAGE,
  MAX_HEALTH,
  PlayerInput,
  PlayerState,
  RESPAWN_MS,
  ServerMessage,
  SHOOT_COOLDOWN_MS,
  SHOOT_RANGE,
  TICK_RATE,
  Vec3,
} from '../../../shared/protocol';
import { MoveState, PLAYER_EYE_HEIGHT, PLAYER_HIT_RADIUS, stepMovement } from '../../../shared/movement';
import { raySphereIntersect } from '../../../shared/collision';

const WS_OPEN = 1;

/** Minimal surface of a `ws` WebSocket that GameRoom depends on, so it can be
 * unit tested without a real socket. */
export interface Sendable {
  readyState: number;
  send(data: string): void;
}

interface ServerPlayer {
  id: string;
  name: string;
  socket: Sendable;
  move: MoveState;
  yaw: number;
  pitch: number;
  health: number;
  kills: number;
  deaths: number;
  alive: boolean;
  inputQueue: PlayerInput[];
  lastProcessedInputSeq: number;
  lastShotAt: number;
  respawnAt: number | null;
}

function randomSpawn(): Vec3 {
  const x = (Math.random() - 0.5) * (ARENA.width - 10);
  const z = (Math.random() - 0.5) * (ARENA.depth - 10);
  return { x, y: 0, z };
}

export class GameRoom {
  private players = new Map<string, ServerPlayer>();
  private tick = 0;
  private interval: ReturnType<typeof setInterval> | null = null;

  start(): void {
    const tickMs = 1000 / TICK_RATE;
    this.interval = setInterval(() => this.step(), tickMs);
  }

  stop(): void {
    if (this.interval) clearInterval(this.interval);
    this.interval = null;
  }

  get playerCount(): number {
    return this.players.size;
  }

  addPlayer(socket: Sendable, name: string): string {
    const id = randomUUID();
    const spawn = randomSpawn();
    const player: ServerPlayer = {
      id,
      name: (name || 'Player').slice(0, 20),
      socket,
      move: { pos: spawn, velY: 0, onGround: true },
      yaw: 0,
      pitch: 0,
      health: MAX_HEALTH,
      kills: 0,
      deaths: 0,
      alive: true,
      inputQueue: [],
      lastProcessedInputSeq: 0,
      lastShotAt: 0,
      respawnAt: null,
    };
    this.players.set(id, player);
    this.send(socket, { type: 'welcome', id, arena: ARENA, tickRate: TICK_RATE });
    return id;
  }

  removePlayer(id: string): void {
    if (!this.players.delete(id)) return;
    this.broadcast({ type: 'playerLeft', id });
  }

  handleMessage(id: string, raw: string): void {
    const player = this.players.get(id);
    if (!player) return;

    let msg: ClientMessage;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }

    switch (msg.type) {
      case 'input':
        if (player.inputQueue.length < 64) player.inputQueue.push(msg.input);
        break;
      case 'shoot':
        this.handleShoot(player, msg.origin, msg.dir);
        break;
      case 'ping':
        this.send(player.socket, { type: 'pong', t: msg.t });
        break;
    }
  }

  private handleShoot(shooter: ServerPlayer, origin: Vec3, rawDir: Vec3): void {
    if (!shooter.alive) return;
    const now = Date.now();
    if (now - shooter.lastShotAt < SHOOT_COOLDOWN_MS) return;
    shooter.lastShotAt = now;

    const originDist = Math.hypot(origin.x - shooter.move.pos.x, origin.z - shooter.move.pos.z);
    if (originDist > 3) return;

    const dirLen = Math.hypot(rawDir.x, rawDir.y, rawDir.z) || 1;
    const dir: Vec3 = { x: rawDir.x / dirLen, y: rawDir.y / dirLen, z: rawDir.z / dirLen };

    let closestId: string | null = null;
    let closestDist = SHOOT_RANGE;

    for (const target of this.players.values()) {
      if (target.id === shooter.id || !target.alive) continue;
      const center: Vec3 = {
        x: target.move.pos.x,
        y: target.move.pos.y + PLAYER_EYE_HEIGHT * 0.55,
        z: target.move.pos.z,
      };
      const dist = raySphereIntersect(origin, dir, center, PLAYER_HIT_RADIUS);
      if (dist !== null && dist < closestDist) {
        closestDist = dist;
        closestId = target.id;
      }
    }

    if (!closestId) return;
    const target = this.players.get(closestId)!;
    target.health = Math.max(0, target.health - HIT_DAMAGE);
    this.broadcast({
      type: 'hit',
      shooterId: shooter.id,
      targetId: target.id,
      damage: HIT_DAMAGE,
      targetHealthAfter: target.health,
    });

    if (target.health <= 0) {
      target.alive = false;
      target.deaths += 1;
      shooter.kills += 1;
      target.respawnAt = now + RESPAWN_MS;
      this.broadcast({
        type: 'kill',
        killerId: shooter.id,
        killerName: shooter.name,
        victimId: target.id,
        victimName: target.name,
      });
    }
  }

  private step(): void {
    this.tick += 1;
    const now = Date.now();

    for (const player of this.players.values()) {
      if (!player.alive) {
        if (player.respawnAt !== null && now >= player.respawnAt) {
          player.alive = true;
          player.health = MAX_HEALTH;
          player.move = { pos: randomSpawn(), velY: 0, onGround: true };
          player.respawnAt = null;
          this.broadcast({ type: 'respawn', id: player.id, pos: player.move.pos });
        }
        player.inputQueue.length = 0;
        continue;
      }

      for (const input of player.inputQueue) {
        player.move = stepMovement(player.move, input);
        player.yaw = input.yaw;
        player.pitch = input.pitch;
        player.lastProcessedInputSeq = input.seq;
      }
      player.inputQueue.length = 0;
    }

    const states: PlayerState[] = Array.from(this.players.values()).map((p) => ({
      id: p.id,
      name: p.name,
      pos: p.move.pos,
      yaw: p.yaw,
      pitch: p.pitch,
      health: p.health,
      kills: p.kills,
      deaths: p.deaths,
      alive: p.alive,
    }));

    for (const player of this.players.values()) {
      this.send(player.socket, {
        type: 'state',
        tick: this.tick,
        players: states,
        you: {
          pos: player.move.pos,
          health: player.health,
          lastProcessedInputSeq: player.lastProcessedInputSeq,
        },
      });
    }
  }

  private send(socket: Sendable, msg: ServerMessage): void {
    if (socket.readyState === WS_OPEN) socket.send(JSON.stringify(msg));
  }

  private broadcast(msg: ServerMessage): void {
    for (const player of this.players.values()) this.send(player.socket, msg);
  }
}
