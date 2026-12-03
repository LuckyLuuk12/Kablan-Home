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
  // A rocky outcrop rather than a smooth mound: the slope breaks into ledges with
  // steep, cliff-like risers and crags. The trunk's footing stays smooth.
  const cliff = Math.min(1, Math.max(0, (r - 3.2) / 4));
  if (cliff > 0) {
    const wobble = (fbm2(x * 0.11 + 7, z * 0.11 - 2) - 0.5) * 2.6;
    const step = 1.5;
    const t = (h + wobble) / step;
    const base = Math.floor(t);
    const f = t - base;
    const riser = f < 0.6 ? 0 : (f - 0.6) / 0.4;
    const terraced = (base + riser * riser * (3 - 2 * riser)) * step - wobble;
    h += (terraced - h) * 0.8 * cliff;
    h += (ridgedFbm2(x * 0.2 + 1.3, z * 0.2 - 4.1, 3) - 0.45) * 0.9 * cliff;
  }
  return h;
}

export const VALLEY_Y = -17;

/** A broad second hill left of the tree: the home view's left side rolls on into it. */
function leftHill(x: number, z: number): number {
  const d = Math.hypot((x + 62) / 46, (z + 18) / 38);
  const body = Math.exp(-d * d * 1.6);
  return body * (11 + (fbm2(x * 0.05 - 3, z * 0.05 + 8) - 0.5) * 7);
}

export function valleyHeight(x: number, z: number): number {
  return VALLEY_Y + (fbm2(x * 0.018 + 5, z * 0.018 - 3) - 0.5) * 7 + (fbm2(x * 0.07, z * 0.07) - 0.5) * 1.5 + leftHill(x, z);
}

/** Smooth union of the hill and the surrounding valley floor. */
export function groundHeight(x: number, z: number): number {
  const a = hillHeight(x, z);
  const b = valleyHeight(x, z);
  const k = 2.5;
  return 0.5 * (a + b + Math.sqrt((a - b) * (a - b) + k * k));
}

/** 2D ridged multifractal: sharp crests and eroded valleys, roughly 0..1. */
export function ridgedFbm2(x: number, z: number, octaves = 5): number {
  let value = 0;
  let amplitude = 0.5;
  let weight = 1;
  let total = 0;
  for (let i = 0; i < octaves; i++) {
    let n = 1 - Math.abs(noise2(x, z) * 2 - 1);
    n *= n;
    n *= weight;
    weight = Math.min(1, n * 2);
    value += n * amplitude;
    total += amplitude;
    x = x * 2.07 + 31.7;
    z = z * 2.07 - 12.3;
    amplitude *= 0.5;
  }
  return value / total;
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Ground starts its rise into the mountains beyond this radius from the tree. */
export const MOUNTAIN_INNER_RADIUS = 255;
/** The near terrain disc around the tree; mountains take over beyond it. */
export const TERRAIN_RADIUS = MOUNTAIN_INNER_RADIUS + 6;

/**
 * Mountain ranges that surround the whole valley (so every camera view sees a
 * complete horizon). Azimuth 0 looks from the tree towards -z, positive is to
 * the right. The big range rises to the right of the setting sun, a low gap lets
 * the sun through, and softer ranges close the circle.
 */
export function mountainHeight(x: number, z: number): number {
  const r = Math.hypot(x, z);
  const azimuth = Math.atan2(x, -z);
  const sunGap = 1 - smooth(0.12, 0.3, azimuth) * (1 - smooth(0.36, 0.55, azimuth)) * 0.8;
  const bigRange = smooth(0.38, 0.58, azimuth) * (1 - smooth(1.9, 2.5, azimuth));
  const leftRange = smooth(-0.35, -0.9, azimuth) * (1 - smooth(-2.0, -2.6, azimuth)) * 0.4;
  const behind = smooth(1.9, 2.6, Math.abs(azimuth)) * 0.6;
  const envelope = Math.max(0.2, bigRange * 1.05, leftRange, behind) * sunGap;
  const rise = smooth(MOUNTAIN_INNER_RADIUS + 30, MOUNTAIN_INNER_RADIUS + 260, r);
  const crest = ridgedFbm2(x * 0.0075, z * 0.0075, 6);
  const foothills = fbm2(x * 0.02, z * 0.02, 3);
  // Starts just below the valley floor where it tucks under the edge of the near terrain.
  const tuck = smooth(MOUNTAIN_INNER_RADIUS, MOUNTAIN_INNER_RADIUS + 25, r);
  const height = rise * envelope * (16 + 78 * crest) + (rise * 12 + 4 * tuck) * foothills;
  return valleyHeight(x, z) - 0.6 + height;
}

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

/** Roughly where the home view's camera stands (in front of the hill, looking at -z). */
export const HOME_CAMERA_Z = 48;

/**
 * A point on the hill for ground cover (grass, shrubs, stones). Covers the
 * whole slope facing the home camera, down to its foot, but never right in front
 * of the lens. `spread` 0..1 picks how far out from the trunk.
 */
export function hillScatter(random: () => number, spread: number, reach = 30): { x: number; z: number } {
  const angle = random() * Math.PI * 2;
  const r = 1.4 + spread * reach;
  const front = Math.sin(angle) > 0;
  const x = Math.cos(angle) * r * (Math.cos(angle) < 0 ? 1.55 : 1.35);
  const z = Math.min(HOME_CAMERA_Z - 22, Math.sin(angle) * r * (front ? 0.95 : 0.6));
  return { x, z };
}

export const LAKE = { x: 80, y: -15.6, z: -150, rx: 115, rz: 34 };

export interface ForestTree {
  x: number;
  z: number;
  ground: number;
  scale: number;
  /** 0 = deep shadow (framing foreground), 1 = normal woodland. */
  shade: number;
}

/**
 * Deterministic positions for the broadleaf woodland: dense stands packed so
 * tightly that the crowns merge into one canopy (no trunks show), mostly in the
 * valley to the right and around the far side. The home view's left side is
 * left open: there the hill rolls on into the next one.
 */
export function forestTrees(low: boolean, terrainRadius: number): ForestTree[] {
  let state = 1234;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const trees: ForestTree[] = [];
  const stands = low ? 26 : 44;
  for (let k = 0; k < stands; k++) {
    // Bias stand centres to the right of the home view (azimuth > 0) and the far side.
    const azimuth = k < stands * 0.3 ? 0.7 + random() * 0.9 : random() < 0.65 ? 0.15 + random() * 1.9 : 1.6 + random() * 3.1;
    const near = k < stands * 0.3; // a few stands on the right slopes close to the hill
    const r = near ? 52 + random() * 40 : 80 + Math.pow(random(), 0.8) * (terrainRadius - 95);
    const cx = Math.sin(azimuth) * r;
    const cz = -Math.cos(azimuth) * r;
    const size = 10 + random() * 16;
    const members = Math.round(size * (low ? 1.5 : 2.5));
    for (let i = 0; i < members; i++) {
      const a = random() * Math.PI * 2;
      const d = Math.sqrt(random()) * size;
      const x = cx + Math.cos(a) * d * 1.3;
      const z = cz + Math.sin(a) * d;
      if (hillHeight(x, z) > -9) continue;
      if (x < 0 && z > -150) continue; // open, rolling hills on the home view's left
      if (Math.hypot(x / 1.2, z - HOME_CAMERA_Z) < (x > 20 ? 58 : 82)) continue;
      if (((x - LAKE.x) / (LAKE.rx + 6)) ** 2 + ((z - LAKE.z) / (LAKE.rz + 5)) ** 2 < 1) continue;
      trees.push({ x, z, ground: groundHeight(x, z), scale: 0.75 + random() * 0.55, shade: 1 });
    }
  }
  return trees;
}

/** Steepness of the ground (rise per unit), used to keep grass and loose stones off cliff faces. */
export function slopeAt(x: number, z: number): number {
  const e = 0.35;
  const dx = groundHeight(x + e, z) - groundHeight(x - e, z);
  const dz = groundHeight(x, z + e) - groundHeight(x, z - e);
  return Math.hypot(dx, dz) / (2 * e);
}
