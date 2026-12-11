/**
 * Trajectory simulation, landing-point detection and hit judgment.
 */
import { launchState } from './physics.js';
import { MAX_FLIGHT_TIME, TARGET_RADIUS } from './constants.js';

/**
 * Cubic Hermite interpolation on u in [0, 1] using end values and end slopes
 * (slopes already multiplied by the interval length). Its error is O(dt^4),
 * so it does not spoil the accuracy of RK4 when we locate the landing point.
 */
export function hermite(y0, y1, m0, m1, u) {
  const u2 = u * u;
  const u3 = u2 * u;
  return (
    (2 * u3 - 3 * u2 + 1) * y0 +
    (u3 - 2 * u2 + u) * m0 +
    (-2 * u3 + 3 * u2) * y1 +
    (u3 - u2) * m1
  );
}

/**
 * Finds where the flight crosses y = 0 between states a (time t0) and b (t0 + dt).
 * Uses bisection on the Hermite cubic of y(t).
 * @returns {{t: number, x: number}}
 */
export function locateLanding(a, b, t0, dt) {
  const yAt = (u) => hermite(a[1], b[1], a[3] * dt, b[3] * dt, u);
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 60; i++) {
    const mid = 0.5 * (lo + hi);
    if (yAt(mid) > 0) lo = mid;
    else hi = mid;
  }
  const u = 0.5 * (lo + hi);
  return { t: t0 + u * dt, x: hermite(a[0], b[0], a[2] * dt, b[2] * dt, u) };
}

/**
 * Simulates one shot from the origin until it hits the ground.
 * Time is computed as n * dt (not by repeatedly adding dt) to avoid the
 * accumulated rounding error discussed in lecture 3, Example 2.
 *
 * @param {object} shot
 * @param {number} shot.speed     launch speed [m/s]
 * @param {number} shot.angleDeg  launch angle [deg]
 * @param {import('./physics.js').PhysicsParams} params
 * @param {(s:number[], dt:number, p:object)=>number[]} step integrator step function
 * @param {number} dt time step [s]
 * @param {{record?: boolean, maxTime?: number}} [opts]
 * @returns {{landing: {t:number, x:number}|null, points: number[][], steps: number}}
 *          points are [t, x, y] samples (only when record is true)
 */
export function simulateShot(shot, params, step, dt, opts = {}) {
  const { record = false, maxTime = MAX_FLIGHT_TIME } = opts;
  const maxSteps = Math.ceil(maxTime / dt);
  let s = launchState(shot.speed, shot.angleDeg);
  const points = record ? [[0, s[0], s[1]]] : [];

  for (let n = 0; n < maxSteps; n++) {
    const next = step(s, dt, params);
    const t1 = (n + 1) * dt;
    if (next[1] < 0 && n > 0) {
      const landing = locateLanding(s, next, n * dt, dt);
      if (record) points.push([landing.t, landing.x, 0]);
      return { landing, points, steps: n + 1 };
    }
    if (record) points.push([t1, next[0], next[1]]);
    s = next;
  }
  return { landing: null, points, steps: maxSteps };
}

/**
 * Integrates for exactly `duration` seconds (duration must be a multiple of dt)
 * and returns the final state. Used for order-of-accuracy measurements.
 */
export function stateAtTime(shot, params, step, dt, duration) {
  const steps = Math.round(duration / dt);
  let s = launchState(shot.speed, shot.angleDeg);
  for (let n = 0; n < steps; n++) s = step(s, dt, params);
  return s;
}

/** A shot hits when it lands within `radius` of the target centre. */
export function isHit(landingX, targetX, radius = TARGET_RADIUS) {
  return landingX !== null && Math.abs(landingX - targetX) <= radius;
}
