/**
 * Shared helpers for the experiment scripts: config loading, CSV output,
 * reference solutions and least-squares slope fitting.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { INTEGRATORS } from '../core/integrators.js';
import { simulateShot } from '../core/simulate.js';
import { REFERENCE_DT } from '../core/constants.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const RESULTS_DIR = join(ROOT, 'results');
export const CSV_DIR = join(RESULTS_DIR, 'csv');
export const METHOD_KEYS = Object.keys(INTEGRATORS);

export function loadConfig() {
  return JSON.parse(readFileSync(join(ROOT, 'data', 'experiment_config.json'), 'utf8'));
}

/** Writes rows (arrays) to results/csv/<name>.csv with a header line. */
export function writeCsv(name, header, rows) {
  mkdirSync(CSV_DIR, { recursive: true });
  const body = rows.map((r) => r.join(',')).join('\n');
  writeFileSync(join(CSV_DIR, `${name}.csv`), `${header.join(',')}\n${body}\n`);
}

/** Landing x of the reference solver (RK4 with REFERENCE_DT). */
export function referenceLanding(shot, params) {
  return simulateShot(shot, params, INTEGRATORS.rk4.step, REFERENCE_DT).landing.x;
}

/**
 * Least-squares fit y = a + b x (lecture 4-2). Returns the slope b.
 * Used on (log dt, log error) to estimate the order of accuracy.
 */
export function fitSlope(xs, ys) {
  const n = xs.length;
  const mx = xs.reduce((s, v) => s + v, 0) / n;
  const my = ys.reduce((s, v) => s + v, 0) / n;
  let sxy = 0;
  let sxx = 0;
  for (let i = 0; i < n; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my);
    sxx += (xs[i] - mx) ** 2;
  }
  return sxy / sxx;
}
