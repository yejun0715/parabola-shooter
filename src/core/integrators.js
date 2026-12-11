/**
 * Three time-stepping schemes with the same interface:
 *   step(state, dt, params) -> new state
 *
 * - euler:        s_{n+1} = s_n + dt f(s_n)                       (1st order)
 * - semiImplicit: v_{n+1} = v_n + dt a(v_n); x_{n+1} = x_n + dt v_{n+1}  (1st order, more stable)
 * - rk4:          classical 4th-order Runge–Kutta                 (4th order)
 *
 * Lecture 3 integrated a known v(t) with a midpoint sum. Here the velocity is
 * itself unknown (it depends on drag), so we integrate the whole state.
 */
import { derivative, acceleration } from './physics.js';

/** Returns a + h * b element-wise. */
function axpy(a, h, b) {
  return a.map((ai, i) => ai + h * b[i]);
}

/** Explicit (forward) Euler. */
export function euler(s, dt, p) {
  return axpy(s, dt, derivative(s, p));
}

/** Semi-implicit (symplectic) Euler: update velocity first, then position with the new velocity. */
export function semiImplicit(s, dt, p) {
  const [ax, ay] = acceleration(s[2], s[3], p);
  const vx = s[2] + dt * ax;
  const vy = s[3] + dt * ay;
  return [s[0] + dt * vx, s[1] + dt * vy, vx, vy];
}

/** Classical 4th-order Runge–Kutta. */
export function rk4(s, dt, p) {
  const k1 = derivative(s, p);
  const k2 = derivative(axpy(s, dt / 2, k1), p);
  const k3 = derivative(axpy(s, dt / 2, k2), p);
  const k4 = derivative(axpy(s, dt, k3), p);
  return s.map((si, i) => si + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
}

/** Registry used by the UI and the experiments. Keys are stable identifiers. */
export const INTEGRATORS = {
  euler: { name: 'Euler', order: 1, step: euler },
  semiImplicit: { name: 'Semi-implicit Euler', order: 1, step: semiImplicit },
  rk4: { name: 'RK4', order: 4, step: rk4 },
};

/**
 * Wraps a stepper so every state component is rounded to IEEE float32 after each
 * step. This mimics the `float` variables used in the lecture 3 C++ examples.
 */
export function withFloat32(step) {
  return (s, dt, p) => step(s, Math.fround(dt), p).map(Math.fround);
}
