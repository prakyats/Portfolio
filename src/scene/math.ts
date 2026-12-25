export const clamp = (x: number, min = 0, max = 1) => Math.min(max, Math.max(min, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smoothstep = (from: number, to: number, x: number) => {
  const t = clamp((x - from) / (to - from));
  return t * t * (3 - 2 * t);
};

/** Seeded random numbers, so the valley is identical on every visit. */
export const createRandom = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

/** The river's gentle meander: sideways position for a given distance down the valley. */
export const riverX = (z: number) => 2.4 * Math.sin(z * 0.03);

/** The boat follows the river, but steers wide of Money Mentor's columns. */
export const boatX = (z: number) => riverX(z) - 5 * smoothstep(-330, -343, z) * (1 - smoothstep(-372, -402, z));
export const boatHeading = (z: number) => Math.atan(boatX(z + 0.5) - boatX(z - 0.5));
