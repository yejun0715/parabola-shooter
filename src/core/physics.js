/**
 * Equations of motion for a projectile with gravity, quadratic air drag and wind.
 *
 * State vector s = [x, y, vx, vy].
 *   dx/dt  = vx
 *   dy/dt  = vy
 *   dvx/dt = -k |v - w| (vx - w)
 *   dvy/dt = -g - k |v - w| vy
 * where w is the horizontal wind speed. With k = 0 the motion is the
 * constant-acceleration parabola from lecture 3 and has a closed-form solution.
 */
import { GRAVITY, DEFAULT_DRAG_K } from './constants.js';

/**
 * @typedef {Object} PhysicsParams
 * @property {number} g      gravitational acceleration [m/s^2]
 * @property {number} dragK  lumped drag constant k [1/m] (0 disables drag)
 * @property {number} wind   horizontal wind speed [m/s], positive = to the right
 */

/** @returns {PhysicsParams} */
export function makeParams({ g = GRAVITY, dragK = DEFAULT_DRAG_K, wind = 0 } = {}) {
  return { g, dragK, wind };
}

/**
 * Acceleration of the projectile.
 * @param {number} vx
 * @param {number} vy
 * @param {PhysicsParams} p
 * @returns {[number, number]} [ax, ay]
 */
export function acceleration(vx, vy, p) {
  const relVx = vx - p.wind;
  const relSpeed = Math.hypot(relVx, vy);
  const ax = -p.dragK * relSpeed * relVx;
  const ay = -p.g - p.dragK * relSpeed * vy;
  return [ax, ay];
}

/**
 * Right-hand side f(s) of ds/dt = f(s).
 * @param {number[]} s state [x, y, vx, vy]
 * @param {PhysicsParams} p
 * @returns {number[]}
 */
export function derivative(s, p) {
  const [ax, ay] = acceleration(s[2], s[3], p);
  return [s[2], s[3], ax, ay];
}

/**
 * Initial state for a launch from the origin.
 * @param {number} speed  launch speed [m/s]
 * @param {number} angleDeg launch angle [deg]
 */
export function launchState(speed, angleDeg) {
  const th = (angleDeg * Math.PI) / 180;
  return [0, 0, speed * Math.cos(th), speed * Math.sin(th)];
}

/** Closed-form range without drag: R = v^2 sin(2θ) / g (lecture 3). */
export function analyticRange(speed, angleDeg, g = GRAVITY) {
  const th = (angleDeg * Math.PI) / 180;
  return (speed * speed * Math.sin(2 * th)) / g;
}

/** Closed-form position at time t without drag. */
export function analyticPosition(speed, angleDeg, t, g = GRAVITY) {
  const th = (angleDeg * Math.PI) / 180;
  return [speed * Math.cos(th) * t, speed * Math.sin(th) * t - 0.5 * g * t * t];
}
