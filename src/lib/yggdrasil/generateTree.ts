import { createRandom, type Random } from './random';
import { hillHeight } from './terrain';

export type V3 = [number, number, number];
export type BranchKind = 'trunk' | 'limb' | 'root' | 'strand';

/**
 * Every ring stores two centre positions: `young` (a straight, upright sapling
 * shape) and `final` (the twisted, spreading mature shape). The renderer
 * blends between them as the tree matures, so a young tree is not simply a
 * scaled-down old one.
 */
export interface BranchRing {
  young: V3;
  final: V3;
  radius: number;
  /** Growth value (0..1, may be negative for the initial sapling) at which this ring is reached. */
  birth: number;
  /** How much this ring moves in the wind. */
  flex: number;
}

export interface TreeBranch {
  id: number;
  parentId: number | null;
  depth: number;
  kind: BranchKind;
  rings: BranchRing[];
}

export interface TreeLeaf {
  young: V3;
  final: V3;
  offset: V3;
  normal: V3;
  birth: number;
  death: number;
  size: number;
  tint: number;
  angle: number;
  flex: number;
}

export interface TreeOptions {
  seed: number;
  /** Multiplier for the amount of foliage cards. */
  leafDensity?: number;
  /** Deepest branch level (1 = limbs only). */
  maxDepth?: number;
}

export interface GeneratedTree {
  seed: number;
  branches: TreeBranch[];
  leaves: TreeLeaf[];
  canopyCenter: V3;
}

interface Child {
  node: Node;
  at: number;
}

interface Node {
  id: number;
  parent: Node | null;
  depth: number;
  kind: BranchKind;
  young: V3[];
  final: V3[];
  arc: number[];
  length: number;
  children: Child[];
  attachAt: number;
  ringT: number[];
  births: number[];
  radii: number[];
  flex: number[];
  terminals: number;
}

interface WalkSpec {
  startY: V3;
  startF: V3;
  dirY: V3;
  dirF: V3;
  targetY?: V3;
  targetF?: V3;
  length: number;
  segments: number;
  upY: (s: number) => number;
  upF: (s: number) => number;
  jitter: number;
  curlAmp: number;
  curlFreq: number;
  pull: number;
  ground?: boolean;
  /** Sapling only: bend the young path abruptly every few segments (zig-zag growth). */
  kink?: number;
  /** Mature shape never heads lower than this (y component of the unit direction). */
  minUpF?: number;
}

const TAU = Math.PI * 2;
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const length3 = (a: V3) => Math.hypot(a[0], a[1], a[2]);
const norm = (a: V3): V3 => {
  const l = length3(a);
  return l > 1e-8 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 1, 0];
};
const lerp3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function basis(d: V3): [V3, V3] {
  const ref: V3 = Math.abs(d[1]) < 0.92 ? [0, 1, 0] : [1, 0, 0];
  const a = norm(cross(d, ref));
  return [a, cross(d, a)];
}

function deflect(d: V3, theta: number, phi: number): V3 {
  const [a, b] = basis(d);
  const side = add(mul(a, Math.cos(phi)), mul(b, Math.sin(phi)));
  return norm(add(mul(d, Math.cos(theta)), mul(side, Math.sin(theta))));
}

function at3(points: V3[], t: number): V3 {
  const i = Math.max(0, Math.min(points.length - 2, Math.floor(t)));
  return lerp3(points[i], points[i + 1], Math.max(0, Math.min(1, t - i)));
}

function at1(values: number[], t: number): number {
  const i = Math.max(0, Math.min(values.length - 2, Math.floor(t)));
  const f = Math.max(0, Math.min(1, t - i));
  return values[i] + (values[i + 1] - values[i]) * f;
}

function tangentAt(points: V3[], t: number): V3 {
  const i = Math.round(t);
  return norm(sub(points[Math.min(points.length - 1, i + 1)], points[Math.max(0, i - 1)]));
}

function walk(rng: Random, spec: WalkSpec): { young: V3[]; final: V3[] } {
  let dy = norm(spec.dirY);
  let df = norm(spec.dirF);
  const targetY = norm(spec.targetY ?? dy);
  const targetF = norm(spec.targetF ?? df);
  const [ca, cb] = basis(df);
  const phase = rng() * TAU;
  const step = spec.length / spec.segments;
  let py = spec.startY;
  let pf = spec.startF;
  const young: V3[] = [py];
  const final: V3[] = [pf];
  // Young wood grows in spurts: each spurt ends in a node where the shoot changes direction.
  const kinkEvery = Math.max(2, Math.round(spec.segments / rng.range(2.6, 3.6)));
  let kinkPhase = rng() * TAU;

  for (let i = 1; i <= spec.segments; i++) {
    const s = i / spec.segments;
    const jitter: V3 = [rng.range(-1, 1), rng.range(-1, 1), rng.range(-1, 1)];
    dy = norm(add(add(add(dy, mul(jitter, spec.jitter * 0.6)), [0, spec.upY(s), 0]), mul(sub(targetY, dy), spec.pull)));
    if (spec.kink && i % kinkEvery === 0 && i < spec.segments) {
      dy = deflect(dy, spec.kink * rng.range(0.6, 1.2), kinkPhase);
      kinkPhase += Math.PI + rng.range(-0.9, 0.9);
    }
    const angle = phase + s * spec.curlFreq * TAU;
    const curl = add(mul(ca, Math.cos(angle)), mul(cb, Math.sin(angle)));
    df = norm(
      add(add(add(add(df, mul(jitter, spec.jitter)), mul(curl, spec.curlAmp)), [0, spec.upF(s), 0]), mul(sub(targetF, df), spec.pull))
    );
    if (spec.minUpF !== undefined && df[1] < spec.minUpF) {
      const flat = Math.hypot(df[0], df[2]) || 1;
      const k = Math.sqrt(1 - spec.minUpF * spec.minUpF) / flat;
      df = [df[0] * k, spec.minUpF, df[2] * k];
    }
    py = add(py, mul(dy, step));
    pf = add(pf, mul(df, step));
    if (spec.ground) {
      pf = [pf[0], hillHeight(pf[0], pf[2]) + 0.12 - s * 0.25, pf[2]];
      py = [py[0], pf[1] - 0.7 - s * 1.4, py[2]];
    }
    young.push(py);
    final.push(pf);
  }
  return { young, final };
}

const DEPTH = [
  null,
  null,
  { perLength: 0.58, lenFactor: [0.44, 0.62], theta: [0.5, 0.95], segments: 16, jitter: 0.05, curl: 0.11, sMin: 0.12, sMax: 0.95, minLen: 2 },
  { perLength: 0.86, lenFactor: [0.48, 0.66], theta: [0.5, 0.9], segments: 10, jitter: 0.06, curl: 0.07, sMin: 0.12, sMax: 0.95, minLen: 1.1 },
  { perLength: 1.0, lenFactor: [0.5, 0.72], theta: [0.45, 0.85], segments: 7, jitter: 0.08, curl: 0.05, sMin: 0.18, sMax: 0.98, minLen: 0.7 }
] as const;

const PACE = [0.085, 0.1, 0.12, 0.14, 0.16];
const DELAY = [0, 0.12, 0.22, 0.28, 0.3];
const FLEX = [0, 0.012, 0.03, 0.055, 0.085];
const LEAF = [
  null,
  { density: 1.0, sMin: 0.55, bias: 2.8, dist: [0.2, 0.6], size: [0.8, 1.15] },
  { density: 0.85, sMin: 0.45, bias: 2.4, dist: [0.18, 0.55], size: [0.75, 1.1] },
  { density: 1.6, sMin: 0.35, bias: 1.5, dist: [0.12, 0.5], size: [0.72, 1.05] },
  { density: 3.0, sMin: 0.3, bias: 1.3, dist: [0.1, 0.45], size: [0.66, 0.98] }
] as const;

/**
 * Builds a deterministic, Yggdrasil-inspired tree. The same seed and options
 * always produce the same structure, growth schedule and foliage.
 */
export function generateYggdrasil(options: TreeOptions): GeneratedTree {
  const seed = options.seed >>> 0;
  const rng = createRandom(seed);
  const leafDensity = options.leafDensity ?? 1;
  const maxDepth = Math.max(1, Math.min(4, options.maxDepth ?? 4));
  const nodes: Node[] = [];
  const roots: Node[] = [];
  const strands: Array<{ node: Node; trunkT: number[] }> = [];

  const createNode = (kind: BranchKind, depth: number, parent: Node | null, attachAt: number, path: { young: V3[]; final: V3[] }, link = true): Node => {
    const arc = [0];
    for (let i = 1; i < path.final.length; i++) arc.push(arc[i - 1] + length3(sub(path.final[i], path.final[i - 1])));
    const node: Node = {
      id: -1,
      parent,
      depth,
      kind,
      young: path.young,
      final: path.final,
      arc,
      length: arc[arc.length - 1],
      children: [],
      attachAt,
      ringT: [],
      births: [],
      radii: [],
      flex: [],
      terminals: 1
    };
    if (link) {
      nodes.push(node);
      parent?.children.push({ node, at: attachAt });
    }
    return node;
  };

  const spawnChildren = (node: Node) => {
    if (node.depth >= maxDepth) return;
    const depth = node.depth + 1;
    const cfg = DEPTH[depth];
    if (!cfg) return;
    const count = Math.max(2, Math.round(node.length * cfg.perLength * rng.range(0.85, 1.15)));
    let phi = rng.range(0, TAU);
    const last = node.final.length - 1;
    for (let c = 0; c < count; c++) {
      const s = cfg.sMin + (cfg.sMax - cfg.sMin) * ((c + rng.range(0.2, 0.8)) / count);
      const at = s * last;
      phi += 2.39996 + rng.range(-0.45, 0.45);
      const theta = rng.range(cfg.theta[0], cfg.theta[1]);
      let dirF = deflect(tangentAt(node.final, at), theta, phi);
      const dirY = deflect(tangentAt(node.young, at), theta * 0.85, phi);
      dirF = norm([dirF[0] + 0.1, dirF[1] + 0.12, dirF[2] * 0.8]);
      const floor = depth === 2 ? 0.12 : -0.3;
      if (dirF[1] < floor) dirF = norm([dirF[0], floor, dirF[2]]);
      const length = Math.max(cfg.minLen, node.length * rng.range(cfg.lenFactor[0], cfg.lenFactor[1]) * (1 - 0.35 * s)) * (1 + 0.15 * dirF[0]);
      const path = walk(rng, {
        startY: at3(node.young, at),
        startF: at3(node.final, at),
        dirY,
        dirF,
        targetY: dirY,
        targetF: add(dirF, [0, 0.15, 0]),
        length,
        segments: cfg.segments,
        upY: () => 0.02,
        upF: (t) => 0.008 + 0.03 * t,
        jitter: cfg.jitter,
        curlAmp: cfg.curl,
        curlFreq: rng.range(1, 2),
        pull: 0.03,
        kink: [0, 0, 0.32, 0.36, 0.3][depth],
        minUpF: depth === 2 ? 0.08 : undefined
      });
      spawnChildren(createNode('limb', depth, node, at, path));
    }
  };

  // Trunk: young is a straight sapling stem; final is a leaning S-curve.
  const trunkHeight = rng.range(9.4, 11);
  const lean = rng.range(0.1, 0.22);
  const trunk = createNode('trunk', 0, null, 0, walk(rng, {
    startY: [0, -2.6, 0],
    startF: [0, -2.6, 0],
    dirY: [lean * 0.4, 1, 0],
    dirF: [-lean * 0.9, 1, rng.range(-0.08, 0.08)],
    targetY: [lean * 0.4, 1, 0],
    targetF: [lean * 1.1, 1, 0],
    length: trunkHeight + 2,
    segments: 30,
    upY: () => 0,
    upF: () => 0,
    jitter: 0.015,
    curlAmp: 0.045,
    curlFreq: rng.range(0.7, 1.2),
    pull: 0.07,
    kink: 0.1
  }));

  // Primary limbs: spread wide (spreading more as the tree matures), biased to the right.
  const limbCount = rng.int(5, 6);
  const azBase = rng.range(0, TAU);
  const trunkLast = trunk.final.length - 1;
  const limbs = Array.from({ length: limbCount }, (_, i) => ({
    az: azBase + (i / limbCount) * TAU + rng.range(-0.35, 0.35),
    order: rng()
  })).sort((a, b) => a.order - b.order);

  limbs.forEach((limb, i) => {
    const t = i / Math.max(1, limbCount - 1);
    const at = trunkLast * (0.52 + 0.4 * t) + rng.range(-0.5, 0.5);
    const hx = Math.cos(limb.az);
    const elevF = 0.2 + 0.44 * t + rng.range(-0.04, 0.08);
    const elevY = elevF + rng.range(0.22, 0.4);
    const dirF: V3 = [Math.cos(elevF) * Math.cos(limb.az), Math.sin(elevF), Math.cos(elevF) * Math.sin(limb.az) * 0.7];
    const dirY: V3 = [Math.cos(elevY) * Math.cos(limb.az), Math.sin(elevY), Math.cos(elevY) * Math.sin(limb.az) * 0.7];
    const length = rng.range(12.5, 15.5) * (1 + 0.06 * hx) * (1.1 - 0.2 * t);
    const path = walk(rng, {
      startY: at3(trunk.young, at),
      startF: at3(trunk.final, at),
      dirY,
      dirF,
      targetY: dirY,
      targetF: add(dirF, [0, 0.12, 0]),
      length,
      segments: 24,
      upY: () => 0.01,
      upF: (s) => 0.005 + 0.04 * s,
      jitter: 0.035,
      curlAmp: 0.13,
      curlFreq: rng.range(1.1, 1.9),
      pull: 0.035,
      kink: 0.3,
      minUpF: 0.14
    });
    spawnChildren(createNode('limb', 1, trunk, at, path));
  });

  // Leader continues the trunk upwards and to the right.
  {
    const elevF = rng.range(0.95, 1.15);
    const dirF: V3 = [Math.cos(elevF), Math.sin(elevF), rng.range(-0.15, 0.15)];
    const dirY: V3 = [Math.cos(elevF) * 0.35, 1, 0];
    const path = walk(rng, {
      startY: trunk.young[trunkLast],
      startF: trunk.final[trunkLast],
      dirY,
      dirF,
      length: rng.range(11, 13),
      segments: 24,
      upY: () => 0.01,
      upF: (s) => -0.01 + 0.03 * s,
      jitter: 0.035,
      curlAmp: 0.08,
      curlFreq: rng.range(1.1, 1.8),
      pull: 0.04,
      kink: 0.26,
      minUpF: 0.3
    });
    spawnChildren(createNode('limb', 1, trunk, trunkLast, path));
  }

  // Crown fillers: shorter, steeper limbs high on the trunk so the middle of the
  // crown is full instead of leaving a gap between the big spreading limbs.
  const fillers = rng.int(2, 3);
  for (let i = 0; i < fillers; i++) {
    const az = rng.range(0, TAU);
    const elevF = rng.range(0.75, 1.1);
    const dirF: V3 = [Math.cos(elevF) * Math.cos(az), Math.sin(elevF), Math.cos(elevF) * Math.sin(az) * 0.7];
    const dirY: V3 = [Math.cos(elevF) * Math.cos(az) * 0.5, 1, Math.cos(elevF) * Math.sin(az) * 0.35];
    const at = trunkLast * rng.range(0.8, 0.96);
    const path = walk(rng, {
      startY: at3(trunk.young, at),
      startF: at3(trunk.final, at),
      dirY,
      dirF,
      length: rng.range(7.5, 9.5),
      segments: 18,
      upY: () => 0.01,
      upF: (s) => 0.01 * s,
      jitter: 0.04,
      curlAmp: 0.09,
      curlFreq: rng.range(1.1, 1.8),
      pull: 0.04,
      kink: 0.28,
      minUpF: 0.25
    });
    spawnChildren(createNode('limb', 1, trunk, at, path));
  }

  // Surface roots spill over the rocks.
  const rootCount = rng.int(6, 8);
  for (let i = 0; i < rootCount; i++) {
    const az = (i / rootCount) * TAU + rng.range(-0.3, 0.3);
    const dir: V3 = [Math.cos(az), -0.12, Math.sin(az) * 0.85];
    const start: V3 = [Math.cos(az) * 0.35, -0.4, Math.sin(az) * 0.35];
    const path = walk(rng, {
      startY: start,
      startF: start,
      dirY: dir,
      dirF: dir,
      length: rng.range(3.2, 6) * (Math.sin(az) > 0.4 ? 0.75 : 1),
      segments: 12,
      upY: () => 0,
      upF: () => 0,
      jitter: 0.06,
      curlAmp: 0.06,
      curlFreq: rng.range(0.8, 1.6),
      pull: 0.04,
      ground: true
    });
    roots.push(createNode('root', 1, trunk, 0, path, false));
  }

  // Pipe model radii: a branch is as thick as the twigs it ultimately carries.
  for (let i = nodes.length - 1; i >= 0; i--) {
    const node = nodes[i];
    node.terminals = 1 + node.children.reduce((sum, child) => sum + child.node.terminals, 0);
  }
  const R_TIP = 0.04;
  const EXPONENT = 0.5;
  for (const node of nodes) {
    const last = node.final.length - 1;
    for (let i = 0; i <= last; i++) {
      let count = 1;
      // Hand thickness over to each child gradually (wider on the long trunk and limbs),
      // so the parent flows into its branches instead of stepping down in a ledge.
      const blend = node.depth === 0 ? 5 : node.depth === 1 ? 3 : 1.6;
      for (const child of node.children) count += child.node.terminals * (1 - smoothstep(child.at - 0.2, child.at + blend, i));
      const s = i / last;
      let r = R_TIP * Math.pow(count, EXPONENT);
      r *= 1 - 0.7 * smoothstep(0.55, 1, s) * (node.children.length ? 0.4 : 1);
      if (node.kind === 'trunk') r *= 1 + 0.42 * Math.exp(-s * 6);
      // Close free tips to a point (no open tubes), but never a tip that another
      // branch continues from, or the junction would pinch into a visible gap.
      const continuing = node.children.filter((child) => child.at > last - 2.5);
      if (i === last) {
        if (!continuing.length) r = 0;
        else {
          // Narrow down to the branch that carries on, so there is no open "lip" at the joint.
          const carry = Math.max(...continuing.map((child) => R_TIP * Math.pow(child.node.terminals, EXPONENT)));
          r = Math.min(r, carry * 0.95);
        }
      }
      node.radii.push(r);
    }
  }
  const trunkBase = trunk.radii[0];
  for (const root of roots) {
    const last = root.final.length - 1;
    root.radii = root.final.map((_, i) => (i === last ? 0 : trunkBase * 0.26 * Math.pow(1 - i / last, 1.3) + 0.03));
    root.final = root.final.map((p, i) => [p[0], hillHeight(p[0], p[2]) - root.radii[i] * 0.55 - 0.05, p[2]] as V3);
    root.young = root.young.map((p, i) => [p[0], root.final[i][1] - 0.8 - (i / last) * 1.2, p[2]] as V3);
  }

  // Twisted strands spiral around the trunk, giving it a gnarled, braided look when mature.
  const strandCount = rng.int(3, 5);
  const twist = rng.range(0.8, 1.3) * Math.PI * (rng() < 0.5 ? -1 : 1);
  for (let k = 0; k < strandCount; k++) {
    const phi0 = (k / strandCount) * TAU + rng.range(-0.3, 0.3);
    const sEnd = rng.range(0.72, 0.95);
    const segments = 30;
    const young: V3[] = [];
    const final: V3[] = [];
    const radii: number[] = [];
    const trunkT: number[] = [];
    for (let i = 0; i <= segments; i++) {
      const u = i / segments;
      const t = u * sEnd * trunkLast;
      const axisF = at3(trunk.final, t);
      const tr = at1(trunk.radii, t);
      const angle = phi0 + twist * u;
      const radius = tr * (0.75 + 0.14 * Math.exp(-u * 10));
      final.push([axisF[0] + Math.cos(angle) * radius, axisF[1], axisF[2] + Math.sin(angle) * radius]);
      young.push(at3(trunk.young, t));
      radii.push(tr * 0.36 * (1 - 0.85 * smoothstep(0.65, 1, u)) * (i === segments ? 0 : 1));
      trunkT.push(t);
    }
    const node = createNode('strand', 0, null, 0, { young, final }, false);
    node.radii = radii;
    strands.push({ node, trunkT });
  }

  // Growth schedule in "tree time", then remapped so that growth is spread evenly over the scroll range.
  for (const node of nodes) {
    let startT = 0;
    if (node.parent) startT = at1(node.parent.ringT, node.attachAt) + DELAY[node.depth] + rng.range(0, 0.12);
    node.ringT = node.arc.map((a) => startT + a * PACE[node.depth]);
    const baseFlex = node.parent ? at1(node.parent.flex, node.attachAt) : 0;
    node.flex = node.arc.map((a) => baseFlex + a * FLEX[node.depth]);
  }
  const trunkEnd = trunk.ringT[trunk.ringT.length - 1];
  for (const root of roots) {
    const startT = trunkEnd * 0.5 + rng.range(0, 0.4);
    root.ringT = root.arc.map((a) => startT + a * 0.15);
    root.flex = root.arc.map(() => 0);
  }
  for (const { node, trunkT } of strands) {
    node.ringT = trunkT.map((t) => at1(trunk.ringT, t));
    node.flex = trunkT.map(() => 0);
  }

  const samples: Array<[number, number]> = [];
  for (const node of nodes) {
    for (let i = 1; i < node.ringT.length; i++) samples.push([(node.ringT[i] + node.ringT[i - 1]) / 2, node.arc[i] - node.arc[i - 1]]);
  }
  samples.sort((a, b) => a[0] - b[0]);
  const cdfT: number[] = [];
  const cdfF: number[] = [];
  const totalLength = samples.reduce((sum, sample) => sum + sample[1], 0);
  let running = 0;
  for (const [t, l] of samples) {
    running += l;
    cdfT.push(t);
    cdfF.push(running / totalLength);
  }
  const cdf = (t: number) => {
    if (t <= cdfT[0]) return cdfF[0] * Math.max(0, 1 + (t - cdfT[0]));
    if (t >= cdfT[cdfT.length - 1]) return 1;
    let lo = 0;
    let hi = cdfT.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (cdfT[mid] < t) lo = mid;
      else hi = mid;
    }
    const f = (t - cdfT[lo]) / Math.max(1e-6, cdfT[hi] - cdfT[lo]);
    return cdfF[lo] + (cdfF[hi] - cdfF[lo]) * f;
  };
  const limbNodes = nodes.filter((n) => n.depth === 1);
  const averageLimb = limbNodes.reduce((sum, n) => sum + n.length * PACE[1], 0) / Math.max(1, limbNodes.length);
  const tSapling = trunkEnd + DELAY[1] + averageLimb * 0.95 + DELAY[2];
  const f0 = cdf(tSapling);
  // Monotonic: everything grown before the sapling stage gets a negative birth.
  const toGrowth = (t: number) => ((cdf(t) - f0) / (1 - f0)) * 0.9 - (t < cdfT[0] ? cdfT[0] - t : 0);
  for (const node of [...nodes, ...roots, ...strands.map((s) => s.node)]) node.births = node.ringT.map(toGrowth);

  // Foliage cards: young leaves cover inner branches early, then make way for the outer canopy.
  const leaves: TreeLeaf[] = [];
  const twigTips: V3[] = [];
  for (const node of nodes) if (node.depth === maxDepth) twigTips.push(node.final[node.final.length - 1]);
  const canopyCenter: V3 = twigTips.length
    ? mul(twigTips.reduce((sum, p) => add(sum, p), [0, 0, 0] as V3), 1 / twigTips.length)
    : [0, trunkHeight + 6, 0];
  canopyCenter[1] *= 0.88;

  for (const node of nodes) {
    if (node.depth < 1) continue;
    const cfg = LEAF[node.depth];
    if (!cfg) continue;
    const count = Math.round(node.length * (1 - cfg.sMin) * cfg.density * leafDensity);
    const last = node.final.length - 1;
    let death = 9;
    if (node.children.length && node.depth <= 1) {
      const childEnds = node.children.map((c) => c.node.births[c.node.births.length - 1]);
      death = childEnds.reduce((a, b) => a + b, 0) / childEnds.length + (node.depth === 1 ? 0.1 : 0.2);
    }
    for (let c = 0; c < count; c++) {
      // Higher bias packs the leaves towards the branch end (sapling tufts at the tips).
      const s = 1 - (1 - cfg.sMin) * Math.pow(rng(), cfg.bias);
      const t = s * last;
      const tangent = tangentAt(node.final, t);
      let dir: V3 = [rng.range(-1, 1), rng.range(-0.4, 1), rng.range(-1, 1)];
      dir = norm(sub(dir, mul(tangent, dot(dir, tangent))));
      dir = norm(add(dir, [0, 0.35, 0]));
      const offset = add(mul(dir, rng.range(cfg.dist[0], cfg.dist[1])), mul(tangent, rng.range(-0.05, 0.25)));
      const final = at3(node.final, t);
      const outward = norm(sub(add(final, offset), canopyCenter));
      leaves.push({
        young: at3(node.young, t),
        final,
        offset,
        normal: norm(add(mul(outward, 0.7), mul(dir, 0.3))),
        birth: at1(node.births, t) + 0.01 + rng.range(0, 0.035),
        death: death + rng.range(-0.04, 0.04),
        size: rng.range(cfg.size[0], cfg.size[1]),
        tint: rng(),
        angle: rng.range(0, TAU),
        flex: at1(node.flex, t)
      });
    }
  }

  const toBranch = (node: Node, id: number): TreeBranch => ({
    id,
    parentId: node.parent ? nodes.indexOf(node.parent) : null,
    depth: node.depth,
    kind: node.kind,
    rings: node.final.map((final, i) => ({
      young: node.young[i],
      final,
      radius: node.radii[i],
      birth: node.births[i],
      flex: node.flex[i]
    }))
  });
  const all = [...nodes, ...roots, ...strands.map((s) => s.node)];
  return { seed, branches: all.map(toBranch), leaves, canopyCenter };
}
