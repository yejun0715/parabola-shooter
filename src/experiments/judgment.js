/**
 * Experiment 3: does integration error change the hit/miss verdict?
 * For random shots, a target is placed near the reference landing point so
 * that roughly half the shots hit. We count how often each integrator's
 * verdict disagrees with the reference verdict.
 */
import { makeParams } from '../core/physics.js';
import { INTEGRATORS } from '../core/integrators.js';
import { simulateShot, isHit } from '../core/simulate.js';
import { mulberry32, uniform, gaussian } from '../core/random.js';
import { WIND_STD, TARGET_RADIUS } from '../core/constants.js';
import { writeCsv, referenceLanding, METHOD_KEYS } from './common.js';

function makeShots(cfg) {
  const rng = mulberry32(cfg.seed);
  const shots = [];
  for (let i = 0; i < cfg.judgmentShots; i++) {
    const shot = { speed: uniform(rng, 15, 45), angleDeg: uniform(rng, 15, 70) };
    const params = makeParams({ wind: gaussian(rng, 0, WIND_STD) });
    const refX = referenceLanding(shot, params);
    const targetX = refX + uniform(rng, -2 * TARGET_RADIUS, 2 * TARGET_RADIUS);
    shots.push({ shot, params, refX, targetX, refHit: isHit(refX, targetX) });
  }
  return shots;
}

export function runJudgmentTest(cfg) {
  const shots = makeShots(cfg);
  const rows = [];
  for (const key of METHOD_KEYS) {
    for (const dt of cfg.judgmentDts) {
      let mismatches = 0;
      let sumAbsErr = 0;
      for (const s of shots) {
        const x = simulateShot(s.shot, s.params, INTEGRATORS[key].step, dt).landing.x;
        sumAbsErr += Math.abs(x - s.refX);
        if (isHit(x, s.targetX) !== s.refHit) mismatches++;
      }
      rows.push([key, dt, mismatches / shots.length, sumAbsErr / shots.length]);
    }
  }
  writeCsv('exp3_hit_judgment_mismatch', ['method', 'dt', 'mismatch_rate', 'mean_abs_landing_error_m'], rows);
  const refHitRate = shots.filter((s) => s.refHit).length / shots.length;
  const rate = (k, dt) => rows.find((r) => r[0] === k && r[1] === dt)[2];
  return { shots: shots.length, refHitRate, rk4MismatchAtDt002: rate('rk4', 0.02), eulerMismatchAtDt002: rate('euler', 0.02), eulerMismatchAtDt01: rate('euler', 0.1) };
}
