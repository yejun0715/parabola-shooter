/**
 * The computer player: finds a launch angle that lands on the target.
 *
 * With wind and drag there is no closed-form answer to lecture 3's
 * "How to hit? v0? θ?". We define the miss function
 *     e(θ) = landingX(θ) - targetX
 * and solve e(θ) = 0 with Newton's method, where e'(θ) is approximated by a
 * central difference (lecture 3, Example 5). If a Newton step leaves the
 * bracket, we fall back to bisection so the search always converges.
 */
import { simulateShot } from './simulate.js';
import { INTEGRATORS } from './integrators.js';
import { DEFAULT_DT, MIN_ANGLE_DEG, MAX_ANGLE_DEG } from './constants.js';

const GOLDEN = (Math.sqrt(5) - 1) / 2;
const DEFAULT_TOLERANCE = 0.05; // [m]
const DERIVATIVE_STEP_DEG = 0.01;
const MAX_ITERATIONS = 50;

/** Landing distance [m] for a given angle, or -Infinity if it never lands. */
export function makeRangeFunction(speed, params, step = INTEGRATORS.rk4.step, dt = DEFAULT_DT) {
  return (angleDeg) => {
    const { landing } = simulateShot({ speed, angleDeg }, params, step, dt);
    return landing ? landing.x : -Infinity;
  };
}

/** Golden-section search for the angle of maximum range in [lo, hi]. */
export function maxRangeAngle(range, lo = MIN_ANGLE_DEG, hi = MAX_ANGLE_DEG, tol = 0.01) {
  let a = lo;
  let b = hi;
  let c = b - GOLDEN * (b - a);
  let d = a + GOLDEN * (b - a);
  let fc = range(c);
  let fd = range(d);
  while (b - a > tol) {
    if (fc > fd) {
      b = d; d = c; fd = fc;
      c = b - GOLDEN * (b - a); fc = range(c);
    } else {
      a = c; c = d; fc = fd;
      d = a + GOLDEN * (b - a); fd = range(d);
    }
  }
  const angle = 0.5 * (a + b);
  return { angle, range: range(angle) };
}

/** Central-difference derivative de/dθ [m/deg]. */
export function centralDifference(f, x, h = DERIVATIVE_STEP_DEG) {
  return (f(x + h / 2) - f(x - h / 2)) / h;
}

/**
 * Safeguarded Newton iteration on a bracket [lo, hi] where e(lo) and e(hi)
 * have opposite signs.
 * @returns {{angle:number, error:number, iterations:number, newtonSteps:number}}
 */
export function newtonBisection(e, lo, hi, tol = DEFAULT_TOLERANCE) {
  let eLo = e(lo);
  let x = 0.5 * (lo + hi);
  let ex = e(x);
  let newtonSteps = 0;
  for (let it = 1; it <= MAX_ITERATIONS; it++) {
    if (Math.abs(ex) < tol) return { angle: x, error: ex, iterations: it, newtonSteps };
    // keep the sign change inside [lo, hi]
    if (Math.sign(ex) === Math.sign(eLo)) { lo = x; eLo = ex; } else { hi = x; }

    const slope = centralDifference(e, x);
    let next = slope !== 0 ? x - ex / slope : NaN;
    if (Number.isFinite(next) && next > lo && next < hi) newtonSteps++;
    else next = 0.5 * (lo + hi); // bisection fallback
    x = next;
    ex = e(x);
  }
  return { angle: x, error: ex, iterations: MAX_ITERATIONS, newtonSteps };
}

/**
 * Finds a launch angle for a fixed speed. Prefers the low (flat) trajectory.
 * @returns {{reachable:boolean, angle?:number, error?:number, iterations?:number,
 *            newtonSteps?:number, maxRange:number}}
 */
export function aim(targetX, speed, params, opts = {}) {
  const { step, dt, tol = DEFAULT_TOLERANCE } = opts;
  const range = makeRangeFunction(speed, params, step, dt);
  const best = maxRangeAngle(range);
  const e = (a) => range(a) - targetX;

  // low branch: range increases from MIN_ANGLE_DEG up to the best angle
  if (e(MIN_ANGLE_DEG) <= 0 && e(best.angle) >= 0) {
    return { reachable: true, maxRange: best.range, ...newtonBisection(e, MIN_ANGLE_DEG, best.angle, tol) };
  }
  // high branch: range decreases from the best angle up to MAX_ANGLE_DEG
  if (e(best.angle) >= 0 && e(MAX_ANGLE_DEG) <= 0) {
    return { reachable: true, maxRange: best.range, ...newtonBisection(e, best.angle, MAX_ANGLE_DEG, tol) };
  }
  return { reachable: false, maxRange: best.range };
}
