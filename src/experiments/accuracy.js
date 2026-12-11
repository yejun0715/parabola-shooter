/**
 * Experiments 1, 2 and 6: accuracy of the integrators.
 *  1. No drag: landing error against the closed-form range (lecture 3 parabola).
 *  2. Drag + wind: error at a fixed time against a fine RK4 reference -> order of accuracy.
 *  6. float32 vs float64: rounding error grows when dt becomes very small.
 */
import { makeParams, analyticRange, analyticPosition } from '../core/physics.js';
import { INTEGRATORS, withFloat32 } from '../core/integrators.js';
import { simulateShot, stateAtTime } from '../core/simulate.js';
import { writeCsv, fitSlope, METHOD_KEYS } from './common.js';

const ORDER_REFERENCE_DT = 1e-5;
const ORDER_FIT_MIN_ERROR = 1e-10; // below this, round-off dominates and is excluded from the fit

export function runAnalyticTest(cfg) {
  const params = makeParams({ dragK: 0 });
  const { speed, angleDeg } = cfg.baseShot;
  const exact = analyticRange(speed, angleDeg, params.g);
  const rows = [];
  for (const dt of cfg.analyticDts) {
    for (const key of METHOD_KEYS) {
      const x = simulateShot(cfg.baseShot, params, INTEGRATORS[key].step, dt).landing.x;
      rows.push([key, dt, x, Math.abs(x - exact), Math.abs(x - exact) / exact]);
    }
  }
  writeCsv('exp1_analytic_range', ['method', 'dt', 'landing_x', 'abs_error_m', 'rel_error'], rows);
  const rk4 = rows.find((r) => r[0] === 'rk4' && r[1] === 0.0125);
  return { exactRange: exact, rk4RelErrorAtDt0125: rk4[4] };
}

export function runOrderTest(cfg) {
  const params = makeParams({ wind: cfg.windForOrderTest });
  const T = cfg.orderTestDuration;
  const ref = stateAtTime(cfg.baseShot, params, INTEGRATORS.rk4.step, ORDER_REFERENCE_DT, T);
  const rows = [];
  const slopes = {};
  for (const key of METHOD_KEYS) {
    const logDt = [];
    const logErr = [];
    for (const dt of cfg.orderDts) {
      const s = stateAtTime(cfg.baseShot, params, INTEGRATORS[key].step, dt, T);
      const err = Math.hypot(s[0] - ref[0], s[1] - ref[1]);
      rows.push([key, dt, err]);
      if (err > ORDER_FIT_MIN_ERROR) { logDt.push(Math.log10(dt)); logErr.push(Math.log10(err)); }
    }
    slopes[key] = fitSlope(logDt, logErr);
  }
  writeCsv('exp2_order_of_accuracy', ['method', 'dt', 'position_error_m'], rows);
  return { slopes, duration: T, wind: cfg.windForOrderTest };
}

export function runFloat32Test(cfg) {
  const params = makeParams({ dragK: 0 });
  const T = cfg.orderTestDuration;
  const exact = analyticPosition(cfg.baseShot.speed, cfg.baseShot.angleDeg, T, params.g);
  const rows = [];
  for (const key of ['euler', 'rk4']) {
    for (const precision of ['float64', 'float32']) {
      const base = INTEGRATORS[key].step;
      const step = precision === 'float32' ? withFloat32(base) : base;
      for (const dt of cfg.float32Dts) {
        const s = stateAtTime(cfg.baseShot, params, step, dt, T);
        rows.push([key, precision, dt, Math.hypot(s[0] - exact[0], s[1] - exact[1])]);
      }
    }
  }
  writeCsv('exp6_float32_vs_float64', ['method', 'precision', 'dt', 'position_error_m'], rows);
  const best = (m, p) => Math.min(...rows.filter((r) => r[0] === m && r[1] === p).map((r) => r[3]));
  return { bestError: { euler32: best('euler', 'float32'), euler64: best('euler', 'float64'), rk4_32: best('rk4', 'float32'), rk4_64: best('rk4', 'float64') } };
}
