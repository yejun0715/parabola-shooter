/**
 * Experiment 4: computer player on random stages.
 * The player aims using a chosen integrator; the shot is then judged by the
 * reference solver ("the real world"). An inaccurate integrator makes the
 * computer believe it will hit while it actually misses.
 */
import { makeParams } from '../core/physics.js';
import { INTEGRATORS } from '../core/integrators.js';
import { isHit } from '../core/simulate.js';
import { aim } from '../core/solver.js';
import { mulberry32, uniform, gaussian } from '../core/random.js';
import { WIND_STD, TARGET_MIN_DISTANCE, TARGET_MAX_DISTANCE, MAX_SPEED } from '../core/constants.js';
import { writeCsv, referenceLanding } from './common.js';

const START_SPEED = 30;
const SPEED_STEP = 2.5;

function makeStages(cfg) {
  const rng = mulberry32(cfg.seed + 1);
  return Array.from({ length: cfg.solverStages }, () => ({
    targetX: uniform(rng, TARGET_MIN_DISTANCE, TARGET_MAX_DISTANCE),
    wind: gaussian(rng, 0, WIND_STD),
  }));
}

/** Same strategy as the in-game computer: raise the speed until the target is reachable. */
function cpuAim(stage, step, dt) {
  const params = makeParams({ wind: stage.wind });
  for (let speed = START_SPEED; speed <= MAX_SPEED; speed += SPEED_STEP) {
    const r = aim(stage.targetX, speed, params, { step, dt });
    if (r.reachable) return { ...r, speed, params };
  }
  return { reachable: false, params };
}

export function runSolverTest(cfg) {
  const stages = makeStages(cfg);
  const rows = [];
  const summary = {};
  for (const { method, dt } of cfg.solverSettings) {
    let hits = 0;
    let reachable = 0;
    let iterSum = 0;
    stages.forEach((stage, i) => {
      const r = cpuAim(stage, INTEGRATORS[method].step, dt);
      if (!r.reachable) { rows.push([method, dt, i, stage.targetX, stage.wind, '', '', '', '', 0]); return; }
      reachable++;
      iterSum += r.iterations;
      const realX = referenceLanding({ speed: r.speed, angleDeg: r.angle }, r.params);
      const hit = isHit(realX, stage.targetX);
      if (hit) hits++;
      rows.push([method, dt, i, stage.targetX, stage.wind, r.speed, r.angle, r.iterations, realX - stage.targetX, hit ? 1 : 0]);
    });
    summary[`${method}_dt${dt}`] = { hitRate: hits / stages.length, reachable, meanIterations: iterSum / Math.max(reachable, 1) };
  }
  writeCsv('exp4_computer_player', ['method', 'dt', 'stage', 'target_x', 'wind', 'speed', 'angle_deg', 'iterations', 'real_miss_m', 'hit'], rows);
  return summary;
}
