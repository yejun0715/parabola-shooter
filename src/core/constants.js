/**
 * Physical and game constants shared by the game and the experiments.
 * All values are SI units (m, s, kg) unless the name says otherwise.
 */

/** Gravitational acceleration [m/s^2] (lecture 3 uses g = 9.8). */
export const GRAVITY = 9.8;

/** Air density at sea level, 15 °C [kg/m^3] (NASA Glenn, "The Drag Equation"). */
export const AIR_DENSITY = 1.225;

/** Drag coefficient of a smooth sphere [-]. */
export const SPHERE_DRAG_COEFFICIENT = 0.47;

/** Projectile: a 1 kg ball with a 10 cm radius. */
export const BALL_MASS = 1.0;
export const BALL_RADIUS = 0.1;

/**
 * Lumped drag constant k [1/m] so that a_drag = -k * |v_rel| * v_rel.
 * k = (1/2) * rho * Cd * A / m
 */
export const DEFAULT_DRAG_K =
  (0.5 * AIR_DENSITY * SPHERE_DRAG_COEFFICIENT * Math.PI * BALL_RADIUS ** 2) / BALL_MASS;

/** Default simulation step [s] used by the game. */
export const DEFAULT_DT = 0.02;

/** Upper bound on simulated flight time [s], protects against endless loops. */
export const MAX_FLIGHT_TIME = 60;

/** Game limits. */
export const MIN_ANGLE_DEG = 5;
export const MAX_ANGLE_DEG = 85;
export const MIN_SPEED = 10;
export const MAX_SPEED = 45;

/** Target placement range and size [m]. */
export const TARGET_MIN_DISTANCE = 20;
export const TARGET_MAX_DISTANCE = 90;
export const TARGET_RADIUS = 1.5;

/** Standard deviation of the random horizontal wind [m/s] (lecture 5, Gaussian). */
export const WIND_STD = 4;

/** Reference solution: RK4 with a very small step stands in for the exact answer. */
export const REFERENCE_DT = 1e-4;
