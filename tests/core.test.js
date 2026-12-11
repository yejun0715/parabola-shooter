import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeParams, analyticRange, analyticPosition } from '../src/core/physics.js';
import { INTEGRATORS } from '../src/core/integrators.js';
import { simulateShot, stateAtTime, isHit, hermite } from '../src/core/simulate.js';
import { aim, centralDifference } from '../src/core/solver.js';
import { mulberry32, gaussian } from '../src/core/random.js';

const noDrag = makeParams({ dragK: 0 });
const shot = { speed: 30, angleDeg: 40 };

test('RK4 matches the analytic range without drag (relative error < 1e-6)', () => {
  const { landing } = simulateShot(shot, noDrag, INTEGRATORS.rk4.step, 0.01);
  const exact = analyticRange(shot.speed, shot.angleDeg);
  assert.ok(Math.abs(landing.x - exact) / exact < 1e-6, `got ${landing.x}, exact ${exact}`);
});

test('Euler error shrinks roughly by half when dt is halved (first order)', () => {
  const T = 2;
  const exact = analyticPosition(shot.speed, shot.angleDeg, T);
  const err = (dt) => {
    const s = stateAtTime(shot, noDrag, INTEGRATORS.euler.step, dt, T);
    return Math.hypot(s[0] - exact[0], s[1] - exact[1]);
  };
  const ratio = err(0.01) / err(0.005);
  assert.ok(ratio > 1.9 && ratio < 2.1, `ratio ${ratio}`);
});

test('drag shortens the range and tail wind lengthens it', () => {
  const step = INTEGRATORS.rk4.step;
  const still = simulateShot(shot, makeParams(), step, 0.01).landing.x;
  const tail = simulateShot(shot, makeParams({ wind: 5 }), step, 0.01).landing.x;
  assert.ok(still < analyticRange(shot.speed, shot.angleDeg));
  assert.ok(tail > still);
});

test('hermite reproduces a cubic exactly', () => {
  // y(u) = u^3 on [0,1]: y0=0, y1=1, m0=0, m1=3
  assert.ok(Math.abs(hermite(0, 1, 0, 3, 0.5) - 0.125) < 1e-12);
});

test('central difference of sin is cos', () => {
  const d = centralDifference(Math.sin, 0.3, 1e-4);
  assert.ok(Math.abs(d - Math.cos(0.3)) < 1e-8);
});

test('computer player hits a target with wind and drag', () => {
  const params = makeParams({ wind: -3 });
  const result = aim(55, 35, params);
  assert.ok(result.reachable);
  const landed = simulateShot({ speed: 35, angleDeg: result.angle }, params, INTEGRATORS.rk4.step, 0.02).landing.x;
  assert.ok(isHit(landed, 55));
});

test('unreachable targets are reported', () => {
  assert.equal(aim(500, 20, makeParams()).reachable, false);
});

test('seeded gaussian has the requested mean and std', () => {
  const rng = mulberry32(1);
  const xs = Array.from({ length: 20000 }, () => gaussian(rng, 2, 3));
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
  const std = Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / xs.length);
  assert.ok(Math.abs(mean - 2) < 0.1 && Math.abs(std - 3) < 0.1, `${mean} ${std}`);
});
