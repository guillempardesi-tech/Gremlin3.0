import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GameRoom, Sendable } from '../src/game/GameRoom';
import type { ServerMessage } from '../../shared/protocol';

class FakeSocket implements Sendable {
  readyState = 1;
  messages: ServerMessage[] = [];

  send(data: string): void {
    this.messages.push(JSON.parse(data));
  }

  last(): ServerMessage {
    return this.messages[this.messages.length - 1];
  }
}

test('addPlayer sends a welcome message with an id', () => {
  const room = new GameRoom();
  const socket = new FakeSocket();
  const id = room.addPlayer(socket, 'Alice');

  assert.equal(socket.messages.length, 1);
  const welcome = socket.last();
  assert.equal(welcome.type, 'welcome');
  assert.equal((welcome as { id: string }).id, id);
});

test('shooting another player registers a hit and eventually a kill', () => {
  const room = new GameRoom();
  const shooterSocket = new FakeSocket();
  const targetSocket = new FakeSocket();
  const shooterId = room.addPlayer(shooterSocket, 'Shooter');
  const targetId = room.addPlayer(targetSocket, 'Target');

  // Force both players to a known, aligned position via one input tick.
  const room2 = room as unknown as {
    players: Map<
      string,
      { move: { pos: { x: number; y: number; z: number } }; alive: boolean; health: number }
    >;
  };
  const shooter = room2.players.get(shooterId)!;
  const target = room2.players.get(targetId)!;
  shooter.move.pos = { x: 0, y: 0, z: 0 };
  target.move.pos = { x: 0, y: 0, z: -5 };

  let kills = 0;
  for (let i = 0; i < 4; i += 1) {
    room.handleMessage(
      shooterId,
      JSON.stringify({
        type: 'shoot',
        seq: i,
        origin: { x: 0, y: 1, z: 0 },
        dir: { x: 0, y: 0, z: -1 },
      }),
    );
    const hitMsg = shooterSocket.messages.find(
      (m) => m.type === 'hit' && (m as { targetId: string }).targetId === targetId,
    );
    if (i === 0) {
      assert.ok(hitMsg, 'expected a hit message after shooting directly at the target');
    }
    const killMsg = shooterSocket.messages.find((m) => m.type === 'kill');
    if (killMsg) kills += 1;
    // Bypass the fire-rate cooldown between shots in this test.
    (shooter as unknown as { lastShotAt: number }).lastShotAt = 0;
  }

  assert.ok(target.health <= 0, `target should be dead, health=${target.health}`);
  assert.ok(kills >= 1, 'expected at least one kill message');
  assert.equal(target.alive, false);
});

test('shots fired too close together are rate limited', () => {
  const room = new GameRoom();
  const shooterSocket = new FakeSocket();
  const targetSocket = new FakeSocket();
  const shooterId = room.addPlayer(shooterSocket, 'Shooter');
  room.addPlayer(targetSocket, 'Target');

  room.handleMessage(
    shooterId,
    JSON.stringify({ type: 'shoot', seq: 0, origin: { x: 0, y: 1, z: 0 }, dir: { x: 0, y: 0, z: -1 } }),
  );
  const firstCount = shooterSocket.messages.length;
  room.handleMessage(
    shooterId,
    JSON.stringify({ type: 'shoot', seq: 1, origin: { x: 0, y: 1, z: 0 }, dir: { x: 0, y: 0, z: -1 } }),
  );
  assert.equal(shooterSocket.messages.length, firstCount, 'second immediate shot should be ignored');
});

test('removePlayer notifies remaining players', () => {
  const room = new GameRoom();
  const a = new FakeSocket();
  const b = new FakeSocket();
  const idA = room.addPlayer(a, 'A');
  room.addPlayer(b, 'B');

  room.removePlayer(idA);
  const left = b.messages.find((m) => m.type === 'playerLeft');
  assert.ok(left);
  assert.equal((left as { id: string }).id, idA);
  assert.equal(room.playerCount, 1);
});
