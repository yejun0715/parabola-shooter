/**
 * Seeded random numbers so that experiments are reproducible (lecture 5).
 */

/** Mulberry32: small, fast 32-bit PRNG returning uniform numbers in [0, 1). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Uniform number in [lo, hi). */
export function uniform(rng, lo, hi) {
  return lo + (hi - lo) * rng();
}

/**
 * Gaussian sample with the Box–Muller transform:
 *   z = sqrt(-2 ln u1) cos(2π u2)
 */
export function gaussian(rng, mean = 0, std = 1) {
  const u1 = 1 - rng(); // in (0, 1], avoids log(0)
  const u2 = rng();
  return mean + std * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}
