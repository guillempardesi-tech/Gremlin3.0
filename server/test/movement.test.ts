import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stepMovement, MoveState } from '../../shared/movement';

// (0,0) sits inside the arena's central obstacle, so tests spawn in open space instead.
function baseState(): MoveState {
  return { pos: { x: 0, y: 0, z: 25 }, velY: 0, onGround: true };
}

test('moving forward at yaw 0 decreases z', () => {
  const state = stepMovement(baseState(), {
    moveX: 0,
    moveZ: 1,
    yaw: 0,
    jump: false,
    sprint: false,
    dtMs: 1000,
  });
  assert.ok(state.pos.z < 25, `expected z < 25, got ${state.pos.z}`);
  assert.ok(Math.abs(state.pos.x) < 1e-6);
});

test('strafing right at yaw 0 increases x', () => {
  const state = stepMovement(baseState(), {
    moveX: 1,
    moveZ: 0,
    yaw: 0,
    jump: false,
    sprint: false,
    dtMs: 1000,
  });
  assert.ok(state.pos.x > 0, `expected x > 0, got ${state.pos.x}`);
});

test('sprinting covers more distance than walking', () => {
  const walk = stepMovement(baseState(), {
    moveX: 0,
    moveZ: 1,
    yaw: 0,
    jump: false,
    sprint: false,
    dtMs: 200,
  });
  const sprint = stepMovement(baseState(), {
    moveX: 0,
    moveZ: 1,
    yaw: 0,
    jump: false,
    sprint: true,
    dtMs: 200,
  });
  const walkDist = 25 - walk.pos.z;
  const sprintDist = 25 - sprint.pos.z;
  assert.ok(sprintDist > walkDist, `expected sprint (${sprintDist}) to cover more distance than walk (${walkDist})`);
});

test('jump launches player upward and gravity brings them back down', () => {
  let state = stepMovement(baseState(), {
    moveX: 0,
    moveZ: 0,
    yaw: 0,
    jump: true,
    sprint: false,
    dtMs: 16,
  });
  assert.ok(state.pos.y > 0, 'player should leave the ground after jumping');
  assert.equal(state.onGround, false);

  for (let i = 0; i < 200; i += 1) {
    state = stepMovement(state, {
      moveX: 0,
      moveZ: 0,
      yaw: 0,
      jump: false,
      sprint: false,
      dtMs: 16,
    });
  }
  assert.ok(state.onGround, 'player should land again');
  assert.equal(state.pos.y, 0);
});

test('player cannot walk through an obstacle', () => {
  let state: MoveState = { pos: { x: -12, y: 0, z: -10 }, velY: 0, onGround: true };
  // Walk toward the obstacle centered at (-10, -10) with half-extents ~2.4 for many steps.
  for (let i = 0; i < 500; i += 1) {
    state = stepMovement(state, {
      moveX: 1,
      moveZ: 0,
      yaw: 0,
      jump: false,
      sprint: false,
      dtMs: 16,
    });
  }
  assert.ok(state.pos.x < -10 - 2 + 0.4 + 0.05, `player should be stopped by the obstacle, got x=${state.pos.x}`);
});

test('player cannot leave the arena bounds', () => {
  let state: MoveState = { pos: { x: 0, y: 0, z: 0 }, velY: 0, onGround: true };
  for (let i = 0; i < 2000; i += 1) {
    state = stepMovement(state, {
      moveX: 1,
      moveZ: 0,
      yaw: 0,
      jump: false,
      sprint: true,
      dtMs: 16,
    });
  }
  assert.ok(state.pos.x <= 30, `player should be clamped inside arena, got x=${state.pos.x}`);
});
