/**
 * Runs every experiment, writes CSV files to results/csv/ and a summary to
 * results/summary.json. Usage: node src/experiments/run_all.js
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { loadConfig, RESULTS_DIR } from './common.js';
import { runAnalyticTest, runOrderTest, runFloat32Test } from './accuracy.js';
import { runJudgmentTest } from './judgment.js';
import { runSolverTest } from './solver_test.js';
import { runPerformanceTest } from './performance.js';

const cfg = loadConfig();
const experiments = [
  ['exp1_analytic', runAnalyticTest],
  ['exp2_order', runOrderTest],
  ['exp3_judgment', runJudgmentTest],
  ['exp4_solver', runSolverTest],
  ['exp5_performance', runPerformanceTest],
  ['exp6_float32', runFloat32Test],
];

const summary = { config: cfg, generatedAt: new Date().toISOString() };
for (const [name, run] of experiments) {
  const t0 = Date.now();
  summary[name] = run(cfg);
  console.log(`${name} done in ${((Date.now() - t0) / 1000).toFixed(1)} s`, JSON.stringify(summary[name]));
}
mkdirSync(RESULTS_DIR, { recursive: true });
writeFileSync(join(RESULTS_DIR, 'summary.json'), JSON.stringify(summary, null, 2));
