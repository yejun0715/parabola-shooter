/**
 * Experiment 5: performance = accuracy / computation time (lecture 3).
 * Accuracy is the trajectory SNR in dB against the reference:
 *   SNR = 10 log10( sum |p_ref|^2 / sum |p - p_ref|^2 )
 * sampled every 0.1 s over the first 2 s of flight.
 */
import { performance } from 'node:perf_hooks';
import { makeParams, launchState } from '../core/physics.js';
import { INTEGRATORS } from '../core/integrators.js';
import { writeCsv, METHOD_KEYS } from './common.js';

const SAMPLE_INTERVAL = 0.1;
const REFERENCE_DT = 1e-5;

/** Positions at every SAMPLE_INTERVAL up to `duration` (dt must divide SAMPLE_INTERVAL). */
function sampledPositions(shot, params, step, dt, duration) {
  const perSample = Math.round(SAMPLE_INTERVAL / dt);
  const samples = Math.round(duration / SAMPLE_INTERVAL);
  let s = launchState(shot.speed, shot.angleDeg);
  const out = [];
  for (let k = 0; k < samples; k++) {
    for (let n = 0; n < perSample; n++) s = step(s, dt, params);
    out.push([s[0], s[1]]);
  }
  return out;
}

function snrDb(ref, test) {
  let sig = 0;
  let noise = 0;
  ref.forEach(([x, y], i) => {
    sig += x * x + y * y;
    noise += (test[i][0] - x) ** 2 + (test[i][1] - y) ** 2;
  });
  return 10 * Math.log10(sig / noise);
}

export function runPerformanceTest(cfg) {
  const params = makeParams({ wind: cfg.windForOrderTest });
  const T = cfg.orderTestDuration;
  const ref = sampledPositions(cfg.baseShot, params, INTEGRATORS.rk4.step, REFERENCE_DT, T);
  const rows = [];
  for (const key of METHOD_KEYS) {
    const step = INTEGRATORS[key].step;
    for (const dt of cfg.orderDts) {
      const test = sampledPositions(cfg.baseShot, params, step, dt, T);
      const t0 = performance.now();
      for (let r = 0; r < cfg.timingRepeats; r++) sampledPositions(cfg.baseShot, params, step, dt, T);
      const msPerRun = (performance.now() - t0) / cfg.timingRepeats;
      rows.push([key, dt, snrDb(ref, test), msPerRun]);
    }
  }
  writeCsv('exp5_snr_vs_time', ['method', 'dt', 'snr_db', 'ms_per_run'], rows);
  // cheapest run of each method that reaches 40 dB
  const cheapest = {};
  for (const key of METHOD_KEYS) {
    const ok = rows.filter((r) => r[0] === key && r[2] >= 40).sort((a, b) => a[3] - b[3]);
    cheapest[key] = ok.length ? { dt: ok[0][1], snrDb: ok[0][2], ms: ok[0][3] } : null;
  }
  return { cheapestAt40dB: cheapest };
}
