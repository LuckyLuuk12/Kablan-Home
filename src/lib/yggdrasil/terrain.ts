/**
 * Pure height functions shared by the tree generator (roots hug the hill)
 * and the environment renderer. No browser or Three.js dependencies.
 */

function hash(ix: number, iz: number): number {
  let h = Math.imul(ix | 0, 374761393) + Math.imul(iz | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function noise2(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash(ix, iz);
  const b = hash(ix + 1, iz);
  const c = hash(ix, iz + 1);
  const d = hash(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

export function fbm2(x: number, z: number, octaves = 4): number {
  let value = 0;
  let amplitude = 0.5;
  let total = 0;
  for (let i = 0; i < octaves; i++) {
    value += amplitude * noise2(x, z);
    total += amplitude;
    x = x * 2.03 + 17.1;
    z = z * 2.03 - 9.4;
    amplitude *= 0.5;
  }
  return value / total;
}

/** Rocky mound the tree stands on. The tree root sits at the origin. */
export function hillHeight(x: number, z: number): number {
  const sx = x < 0 ? 0.46 : 0.6;
  const r = Math.hypot(x * sx, (z + 0.5) * 0.82);
  const re = Math.sqrt(r * r + 5) - Math.sqrt(5);
  let h = -0.85 * Math.pow(re, 0.82);
  const rough = Math.min(1, r / 3);
  h += (fbm2(x * 0.16 + 3.1, z * 0.16 - 1.7) - 0.5) * 2.4 * rough;
  h += (fbm2(x * 0.55, z * 0.55) - 0.5) * 0.55 * rough;
  return h;
}

export const VALLEY_Y = -17;

export function valleyHeight(x: number, z: number): number {
  return VALLEY_Y + (fbm2(x * 0.018 + 5, z * 0.018 - 3) - 0.5) * 7 + (fbm2(x * 0.07, z * 0.07) - 0.5) * 1.5;
}

/** Smooth union of the hill and the surrounding valley floor. */
export function groundHeight(x: number, z: number): number {
  const a = hillHeight(x, z);
  const b = valleyHeight(x, z);
  const k = 2.5;
  return 0.5 * (a + b + Math.sqrt((a - b) * (a - b) + k * k));
}

/** 1D ridged noise used for mountain silhouettes, returns roughly 0..1. */
export function ridge1(x: number, seed: number): number {
  let value = 0;
  let amplitude = 0.5;
  let frequency = 1;
  for (let i = 0; i < 5; i++) {
    const n = 1 - Math.abs(noise2(x * frequency + seed * 13.1, seed * 7.7 + i * 3.3) * 2 - 1);
    value += amplitude * n * n;
    amplitude *= 0.5;
    frequency *= 2.1;
  }
  return value;
}
