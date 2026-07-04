import { test } from 'node:test';
import assert from 'node:assert/strict';
import { raySphereIntersect } from '../../shared/collision';

test('ray pointing directly at a sphere hits it', () => {
  const dist = raySphereIntersect(
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: -1 },
    { x: 0, y: 0, z: -10 },
    0.5,
  );
  assert.ok(dist !== null);
  assert.ok(Math.abs((dist as number) - 9.5) < 1e-6);
});

test('ray missing a sphere returns null', () => {
  const dist = raySphereIntersect(
    { x: 5, y: 0, z: 0 },
    { x: 0, y: 0, z: -1 },
    { x: 0, y: 0, z: -10 },
    0.5,
  );
  assert.equal(dist, null);
});

test('sphere behind the ray origin is not hit', () => {
  const dist = raySphereIntersect(
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: -1 },
    { x: 0, y: 0, z: 10 },
    0.5,
  );
  assert.equal(dist, null);
});
