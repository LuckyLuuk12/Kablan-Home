import * as THREE from 'three';
import { createAtmosphere } from './atmosphere';
import { createBirds } from './birds';
import { createEnvironment } from './environment';
import { createSquirrel } from './squirrel';
import { generateYggdrasil } from './generateTree';
import { createTreeMeshes } from './treeMeshes';

export type Quality = 'high' | 'low';

/**
 * Every page is a place in the same world:
 * - home: on the hill, the tree grows with scroll
 * - canopy: sitting on a branch inside the crown (projects)
 * - roots: at the foot of the trunk (about)
 * - distant: far back and out of focus (text-heavy pages)
 */
export type ScenePreset = 'home' | 'canopy' | 'roots' | 'distant';

export interface SceneOptions {
  seed: number;
  quality: Quality;
  reducedMotion: boolean;
  preset: ScenePreset;
  onReady?: () => void;
  onContextLost?: () => void;
}

export interface YggdrasilScene {
  setProgress(progress: number): void;
  setPreset(preset: ScenePreset): void;
  setReducedMotion(reduced: boolean): void;
  setVisible(visible: boolean): void;
  /** Whether the browser window has focus; ambient animation slows down when it doesn't. */
  setWindowFocused(focused: boolean): void;
  setPointer(x: number, y: number): void;
  /** Shifts the tree sideways to make room for content: +1 = content on the right (tree moves left). */
  setFocus(focus: number): void;
  resize(width: number, height: number): void;
  launchBirds(): void;
  dispose(): void;
  /** Internals, exposed for debugging in development builds only. */
  debug?: {
    scene: THREE.Scene;
    renderer: THREE.WebGLRenderer;
    camera: THREE.PerspectiveCamera;
    birds: unknown;
    flyOver: () => void;
    squirrel: () => boolean;
    advance: (seconds: number) => void;
  };
}

interface PresetConfig {
  /** Fixed growth, or null to follow the scroll position. */
  growth: number | null;
  /** Close-up foliage frame (0..1). */
  frame: number;
  /** Render one frame and stop (saves battery on pages that are mostly text). */
  still: boolean;
  /** Birds, squirrel and fly-overs. */
  events: boolean;
}

const PRESETS: Record<ScenePreset, PresetConfig> = {
  home: { growth: null, frame: 0, still: false, events: true },
  canopy: { growth: 1, frame: 1, still: false, events: false },
  roots: { growth: 1, frame: 0, still: false, events: false },
  distant: { growth: 1, frame: 0, still: true, events: false }
};

interface Pose {
  position: THREE.Vector3;
  target: THREE.Vector3;
  fov: number;
  near: number;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Landscape home view: one lens throughout, the camera only dollies. */
const HOME_FOV = 38;
const HOME_START_DISTANCE = 46;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const newPose = (): Pose => ({ position: new THREE.Vector3(), target: new THREE.Vector3(), fov: 38, near: 1 });
const copyPose = (to: Pose, from: Pose) => {
  to.position.copy(from.position);
  to.target.copy(from.target);
  to.fov = from.fov;
  to.near = from.near;
  return to;
};

/** Scroll position at which the birds take off (bottom of the page). */
const BIRD_TRIGGER = 0.985;
const BIRD_REARM = 0.9;
const FLIGHT_MS = 1900;

export function createYggdrasilScene(canvas: HTMLCanvasElement, options: SceneOptions): YggdrasilScene {
  const low = options.quality === 'low';
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  const maxPixelRatio = low ? 1.5 : 2;
  let pixelRatio = Math.min(window.devicePixelRatio || 1, maxPixelRatio);
  renderer.setPixelRatio(pixelRatio);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.setClearColor(0x0d1117, 1);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 1, 2000);
  const atmosphere = createAtmosphere(options.seed);

  // A single light source: the low sun. Everything else is soft sky light from
  // above and a little warm bounce from the ground (no second "fill" sun).
  scene.add(new THREE.HemisphereLight(0x8293ad, 0x2b251c, 1.55));
  const sun = new THREE.DirectionalLight(0xffc98a, 2.6);
  sun.position.copy(atmosphere.sunDir).multiplyScalar(100);
  scene.add(sun);

  const tree = generateYggdrasil({ seed: options.seed, leafDensity: low ? 0.7 : 1.2, maxDepth: 4 });
  const treeMeshes = createTreeMeshes(tree, atmosphere, low);
  const environment = createEnvironment(atmosphere, low);
  const birds = createBirds(atmosphere, low ? 9 : 13);
  const skyBirds = createBirds(atmosphere, 9);
  const squirrel = createSquirrel(atmosphere, tree);
  scene.add(environment.group, treeMeshes.group, birds.mesh, skyBirds.mesh, squirrel.object);
  const canopyCenter = new THREE.Vector3(...tree.canopyCenter);
  /**
   * The grown crown's extent, used to frame it like the design: leaves reach the
   * top edge while the crown keeps sky on both sides (about 70% of the width).
   * Percentiles rather than extremes, so one stray sprig doesn't set the frame.
   */
  const crown = (() => {
    const pick = (values: number[], q: number) => values.sort((a, b) => a - b)[Math.floor((values.length - 1) * q)] ?? 0;
    const xs = tree.leaves.map((l) => l.final[0] + l.offset[0]);
    const ys = tree.leaves.map((l) => l.final[1] + l.offset[1]);
    return { left: pick([...xs], 0.02), right: pick([...xs], 0.98), top: pick(ys, 0.995) };
  })();
  function matureFrame(aspect: number) {
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(HOME_FOV / 2));
    const top = crown.top - 0.4;
    const bottom = -2.4;
    // Far enough that the full height and ~70% of the width fit, and never closer
    // than the sapling view: growing should feel like the view opens up, not zooms in.
    const byHeight = (top - bottom) / 2 / tanHalf;
    const byWidth = (crown.right - crown.left) / 0.7 / 2 / (tanHalf * aspect);
    const distance = THREE.MathUtils.clamp(Math.max(byHeight, byWidth, HOME_START_DISTANCE * 1.05), 36, 70);
    const halfH = tanHalf * distance;
    const halfW = halfH * aspect;
    return {
      distance,
      // Pin the crown's top to the top edge (a farther camera shows more hill below).
      lookY: top - halfH,
      // Crown centred a little right of the middle of the screen.
      lookX: (crown.left + crown.right) / 2 - 0.16 * halfW
    };
  }

  let width = 1;
  let height = 1;
  let preset: ScenePreset = options.preset;
  let progressTarget = 0;
  let current = PRESETS[preset].growth ?? 0;
  let time = 0;
  let reducedMotion = options.reducedMotion;
  let visible = !document.hidden;
  let running = false;
  let frame = 0;
  let lastTime = 0;
  let lastRender = 0;
  let dirty = true;
  let birdsArmed = true;
  let compiled = false;
  let readyFired = false;
  let disposed = false;
  // Ambient events happen at random moments (per visit, not per seed).
  let nextFlyOver = 18 + Math.random() * 35;
  let nextSquirrel = 10 + Math.random() * 20;
  const pointer = new THREE.Vector2();
  const pointerSmooth = new THREE.Vector2();
  let focusTarget = 0;
  let focus = 0;
  const frameTimes: number[] = [];
  // Adaptive ambient animation (wind, clouds, fog) — interaction always renders at full rate.
  let windowFocused = document.hasFocus();
  let lastInteraction = performance.now();
  let slowDevice = false;
  const IDLE_AFTER_MS = 45000;
  function ambientFps(now: number) {
    if (!windowFocused) return 10;
    if (now - lastInteraction > IDLE_AFTER_MS) return 15;
    if (slowDevice) return 20;
    return low ? 24 : 30;
  }
  const touch = () => (lastInteraction = performance.now());
  const pose = newPose();
  const goalPose = newPose();
  let flight: { from: Pose; start: number } | null = null;

  const config = () => PRESETS[preset];
  const growthGoal = () => config().growth ?? progressTarget;
  const isStill = () => config().still || (low && preset !== 'home');

  function applyGrowth(g: number) {
    const u = treeMeshes.uniforms;
    u.uGrowth.value = g;
    u.uScale.value = lerp(0.68, 1, smooth(0, 0.92, g));
    u.uCurl.value = smooth(0.0, 0.85, g);
    u.uThick.value = lerp(0.36, 1, smooth(0, 0.95, g));
    u.uWind.value = reducedMotion ? 0 : 1;
    environment.grassUniforms.uWind.value = reducedMotion ? 0 : 1;
  }

  // --- Camera poses ---------------------------------------------------------

  const portraitAmount = () => clamp01((1.25 - width / height) / 0.7);

  /**
   * Landscape: tree right of centre with the sun low on its right.
   * Portrait (phones): camera steps left and turns towards the sun so tree and
   * sun share the narrow frame, and tilts up so the tree sits below the copy.
   */
  function homePose(g: number, out: Pose) {
    const portrait = portraitAmount();
    const e = smooth(0, 1, g);
    // Fully grown, the frame is fitted to this tree's crown: the leaves reach the
    // top edge and the trunk's footing sits near the bottom, like the design.
    const mature = matureFrame(width / height);
    const distance = lerp(lerp(HOME_START_DISTANCE, mature.distance, e), lerp(58, 60, e), portrait);
    const lookY = lerp(lerp(9, mature.lookY + 0.6, e), 19, portrait);
    // Landscape only: a gentle nudge away from the side the content is on. Kept small on
    // purpose: big sideways camera moves while scrolling are disorienting.
    const lookX = lerp(lerp(-2.6, mature.lookX, e) + focus * 3.5, 1, portrait);
    const cameraX = lookX + lerp(-0.8, -15, portrait);
    out.position.set(cameraX + pointerSmooth.x * 0.6, 5 + pointerSmooth.y * 0.3, distance);
    out.target.set(lookX, lookY, 0);
    out.fov = lerp(HOME_FOV, 52, portrait);
    out.near = 1;
  }

  // Canopy: sit on the primary limb that heads most towards the sunset and look out along it.
  const canopyBase = (() => {
    const toSun = new THREE.Vector3(atmosphere.sunDir.x, 0, atmosphere.sunDir.z).normalize();
    let best: (typeof tree.branches)[number] | null = null;
    let bestScore = -Infinity;
    for (const branch of tree.branches) {
      if (branch.kind !== 'limb' || branch.depth !== 1 || branch.rings.length < 8) continue;
      const a = branch.rings[0].final;
      const b = branch.rings[branch.rings.length - 1].final;
      const dir = new THREE.Vector3(b[0] - a[0], 0, b[2] - a[2]).normalize();
      const score = dir.dot(toSun) + (b[1] - a[1]) * -0.01;
      if (score > bestScore) {
        bestScore = score;
        best = branch;
      }
    }
    if (!best) return { position: canopyCenter.clone().add(new THREE.Vector3(0, 0, 9)), target: canopyCenter.clone().add(toSun.multiplyScalar(30)) };
    const i = Math.floor(best.rings.length * 0.62);
    const ring = best.rings[i];
    const ahead = best.rings[Math.min(best.rings.length - 1, i + 4)].final;
    const p = new THREE.Vector3(...ring.final);
    const along = new THREE.Vector3(ahead[0] - p.x, 0, ahead[2] - p.z).normalize();
    return {
      position: p.clone().addScaledVector(along, -3).add(new THREE.Vector3(0, 0.9 + ring.radius, 0)),
      target: p.clone().addScaledVector(along, 60).add(new THREE.Vector3(0, -9, 0))
    };
  })();

  function presetPose(name: ScenePreset, out: Pose) {
    const portrait = portraitAmount();
    switch (name) {
      case 'home':
        homePose(current, out);
        return;
      case 'canopy':
        out.position.copy(canopyBase.position);
        out.target.copy(canopyBase.target);
        out.fov = lerp(58, 72, portrait);
        out.near = 0.15;
        return;
      case 'roots':
        out.position.set(lerp(-7, -3, portrait), lerp(0.8, 1.6, portrait), lerp(10.5, 15, portrait));
        out.target.set(lerp(0.8, 0, portrait), lerp(4.2, 6, portrait), 0);
        out.fov = lerp(48, 62, portrait);
        out.near = 0.3;
        return;
      case 'distant':
        out.position.set(lerp(-12, -6, portrait), lerp(4, 6, portrait), lerp(88, 125, portrait));
        out.target.set(lerp(4, 2, portrait), lerp(9, 14, portrait), 0);
        out.fov = lerp(38, 50, portrait);
        out.near = 1;
    }
  }

  function updateCamera(now = performance.now()) {
    presetPose(preset, goalPose);
    if (flight) {
      const t = clamp01((now - flight.start) / FLIGHT_MS);
      const e = easeInOut(t);
      pose.position.lerpVectors(flight.from.position, goalPose.position, e);
      pose.target.lerpVectors(flight.from.target, goalPose.target, e);
      pose.fov = lerp(flight.from.fov, goalPose.fov, e);
      pose.near = Math.min(flight.from.near, goalPose.near);
      // Arc upwards mid-flight, like a bird hopping between perches.
      pose.position.y += Math.sin(Math.PI * t) * Math.min(9, flight.from.position.distanceTo(goalPose.position) * 0.12);
      if (t >= 1) flight = null;
    } else {
      copyPose(pose, goalPose);
    }
    camera.position.copy(pose.position);
    camera.lookAt(pose.target);
    camera.fov = pose.fov;
    camera.near = pose.near;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    treeMeshes.frameUniforms.uCamMatrix.value.copy(camera.matrixWorld);
  }

  // --- Events ---------------------------------------------------------------

  function perches() {
    const result: THREE.Vector3[] = [];
    const g = treeMeshes.uniforms.uGrowth.value;
    const candidates: number[] = [];
    tree.leaves.forEach((leaf, i) => {
      if (leaf.birth < g && leaf.death > g && leaf.final[1] > canopyCenter.y * 0.9) candidates.push(i);
    });
    candidates.sort((a, b) => tree.leaves[b].final[0] + tree.leaves[b].final[1] - (tree.leaves[a].final[0] + tree.leaves[a].final[1]));
    const pool = candidates.slice(0, Math.max(20, Math.floor(candidates.length * 0.35)));
    for (let i = 0; i < 16 && pool.length; i++) result.push(treeMeshes.leafPosition(pool[(i * 7919) % pool.length], new THREE.Vector3()));
    return result;
  }

  function launchBirds() {
    if (reducedMotion) return;
    birds.launch(perches(), canopyCenter.clone().multiplyScalar(treeMeshes.uniforms.uScale.value), 1);
    wake();
  }

  /** A small flock crossing high over the scene, in either direction. */
  function launchFlyOver() {
    if (reducedMotion) return;
    const direction = Math.random() < 0.65 ? 1 : -1;
    const heading = new THREE.Vector3(direction, 0.03, -0.12 + Math.random() * 0.2);
    const start = new THREE.Vector3(camera.position.x - direction * 150, 23 + Math.random() * 10, -50 - Math.random() * 35);
    skyBirds.flyOver(start, heading, 1.6, 4 + Math.floor(Math.random() * 6));
    wake();
  }

  /** A squirrel climbs the trunk once there is a canopy to disappear into. */
  function launchSquirrel() {
    if (reducedMotion || current < 0.45 || preset !== 'home') return false;
    applyGrowth(current);
    updateCamera();
    const u = treeMeshes.uniforms;
    const started = squirrel.launch({ curl: u.uCurl.value, scale: u.uScale.value, thick: u.uThick.value }, current, camera);
    if (started) wake();
    return started;
  }

  // --- Rendering ------------------------------------------------------------

  function render(now = performance.now()) {
    if (!compiled) return;
    applyGrowth(current);
    updateCamera(now);
    environment.update(camera);
    atmosphere.uniforms.uTime.value = time;
    renderer.render(scene, camera);
    if (!readyFired) {
      readyFired = true;
      options.onReady?.();
    }
  }

  /**
   * Lowers the render resolution when frames are consistently slow. Uses the
   * real interval between consecutive busy frames, ignoring the first frames
   * (shader compilation) and long stalls (tab switches, throttling).
   */
  let framesSeen = 0;
  let previousBusy = false;
  function adaptQuality(intervalMs: number) {
    framesSeen++;
    if (framesSeen < 120 || intervalMs > 250) return;
    frameTimes.push(intervalMs);
    if (frameTimes.length < 60) return;
    const median = [...frameTimes].sort((a, b) => a - b)[frameTimes.length >> 1];
    frameTimes.length = 0;
    const floor = low ? 0.75 : 1;
    if (median > 40 && pixelRatio > floor) {
      pixelRatio = Math.max(floor, pixelRatio * 0.8);
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(width, height, false);
    } else if (median > 40) {
      // Already at the lowest resolution and still slow: calm the ambient animation instead.
      slowDevice = true;
    }
  }

  function loop(now: number) {
    if (disposed || !visible) {
      running = false;
      return;
    }
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    const goal = growthGoal();
    current = reducedMotion ? goal : current + (goal - current) * (1 - Math.exp(-dt * (preset === 'home' ? 9 : 2.5)));
    if (Math.abs(goal - current) < 1e-4) current = goal;
    const growing = current !== goal;
    pointerSmooth.lerp(pointer, 1 - Math.exp(-dt * 3));
    const pointerMoving = pointerSmooth.distanceToSquared(pointer) > 1e-5;
    const focusGoal = preset === 'home' ? focusTarget : 0;
    focus = reducedMotion ? focusGoal : focus + (focusGoal - focus) * (1 - Math.exp(-dt * 1.2));
    if (Math.abs(focusGoal - focus) < 1e-3) focus = focusGoal;
    const panning = focus !== focusGoal;
    const frameUniform = treeMeshes.frameUniforms.uFrame;
    const frameGoal = config().frame;
    frameUniform.value = reducedMotion ? frameGoal : frameUniform.value + (frameGoal - frameUniform.value) * (1 - Math.exp(-dt * 2.5));
    if (Math.abs(frameGoal - frameUniform.value) < 1e-3) frameUniform.value = frameGoal;
    treeMeshes.frameMesh.visible = frameUniform.value > 0.001;
    const framing = frameUniform.value !== frameGoal;
    const still = isStill();
    if (!reducedMotion && !still) time += dt;
    if (!reducedMotion && config().events && windowFocused) {
      if (time > nextFlyOver && !skyBirds.active) {
        launchFlyOver();
        nextFlyOver = time + 35 + Math.random() * 70;
      }
      if (time > nextSquirrel && !squirrel.active) {
        launchSquirrel();
        nextSquirrel = time + 30 + Math.random() * 60;
      }
    }
    const birdsFlying = birds.update(dt);
    const skyBirdsFlying = skyBirds.update(dt);
    const squirrelActive = squirrel.update(dt, current);
    const busy = growing || panning || framing || flight !== null || birdsFlying || skyBirdsFlying || squirrelActive || pointerMoving || dirty;
    const ambient = !reducedMotion && !still;
    if (busy || (ambient && now - lastRender > 1000 / ambientFps(now))) {
      if (busy && previousBusy) adaptQuality(now - lastRender);
      render(now);
      dirty = false;
      lastRender = now;
    }
    previousBusy = busy;
    if (busy || ambient) frame = requestAnimationFrame(loop);
    else running = false;
  }

  function wake() {
    dirty = true;
    if (running || disposed || !visible) return;
    running = true;
    lastTime = performance.now();
    frame = requestAnimationFrame(loop);
  }

  // Compile every shader up front (including hidden extras) so the scene fades
  // in fully formed instead of stuttering through its first frames.
  const hiddenExtras = [treeMeshes.frameMesh, birds.mesh, skyBirds.mesh, squirrel.object];
  hiddenExtras.forEach((object) => (object.visible = true));
  updateCamera();
  renderer
    .compileAsync(scene, camera)
    .catch(() => undefined)
    .then(() => {
      if (disposed) return;
      hiddenExtras.forEach((object) => (object.visible = false));
      compiled = true;
      wake();
    });

  const onContextLost = (event: Event) => {
    event.preventDefault();
    options.onContextLost?.();
  };
  canvas.addEventListener('webglcontextlost', onContextLost);

  return {
    setProgress(progress: number) {
      touch();
      progressTarget = clamp01(progress);
      if (preset === 'home' && progressTarget >= BIRD_TRIGGER && birdsArmed && !reducedMotion) {
        birdsArmed = false;
        launchBirds();
      } else if (progressTarget < BIRD_REARM) {
        birdsArmed = true;
      }
      wake();
    },
    setPreset(next: ScenePreset) {
      touch();
      if (next === preset) return;
      if (readyFired && !reducedMotion) flight = { from: copyPose(newPose(), pose), start: performance.now() };
      preset = next;
      wake();
    },
    setReducedMotion(reduced: boolean) {
      reducedMotion = reduced;
      wake();
    },
    setWindowFocused(value: boolean) {
      windowFocused = value;
      if (value) touch();
      wake();
    },
    setVisible(value: boolean) {
      visible = value;
      if (visible) wake();
      else {
        // Mark the loop as stopped too, or wake() would think it is still running
        // and never restart it when the tab becomes visible again (frozen scene).
        cancelAnimationFrame(frame);
        running = false;
      }
    },
    setFocus(value: number) {
      const next = Math.max(-1, Math.min(1, value));
      if (Math.abs(next - focusTarget) < 1e-3) return;
      focusTarget = next;
      wake();
    },
    setPointer(x: number, y: number) {
      touch();
      if (reducedMotion || low || preset !== 'home') return;
      pointer.set(x, y);
      wake();
    },
    resize(w: number, h: number) {
      width = Math.max(1, w);
      height = Math.max(1, h);
      renderer.setSize(width, height, false);
      wake();
    },
    launchBirds,
    debug: import.meta.env.DEV
      ? {
          scene,
          renderer,
          camera,
          birds,
          flyOver: launchFlyOver,
          squirrel: launchSquirrel,
          advance(seconds: number) {
            focus = preset === 'home' ? focusTarget : 0;
            current = growthGoal();
            flight = null;
            treeMeshes.frameUniforms.uFrame.value = config().frame;
            treeMeshes.frameMesh.visible = config().frame > 0;
            for (let t = 0; t < seconds; t += 1 / 30) {
              time += 1 / 30;
              birds.update(1 / 30);
              skyBirds.update(1 / 30);
              squirrel.update(1 / 30, current);
            }
            render();
          }
        }
      : undefined,
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      const geometries = new Set<THREE.BufferGeometry>();
      const materials = new Set<THREE.Material>();
      scene.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (mesh.geometry) geometries.add(mesh.geometry);
        if (mesh.material) (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((m) => materials.add(m));
      });
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      treeMeshes.textures.forEach((t) => t.dispose());
      renderer.dispose();
    }
  };
}
