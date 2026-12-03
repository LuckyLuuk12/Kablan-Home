import * as THREE from 'three';
import { RIM_GLSL, type Atmosphere } from './atmosphere';
import type { GeneratedTree, TreeBranch } from './generateTree';

/** Current tree pose, needed to place the squirrel on the (growing) bark. */
export interface TreePose {
  curl: number;
  scale: number;
  thick: number;
}

function createSquirrelModel(atmosphere: Atmosphere) {
  // Warm fill so the squirrel reads against the shaded bark.
  const fill = `${RIM_GLSL}
 outgoingLight += diffuseColor.rgb * uSunColor * 0.2;`;
  const fur = new THREE.MeshStandardMaterial({ color: '#8a4a26', roughness: 1, vertexColors: true });
  atmosphere.patch(fur, 'ygg-squirrel', {
    uniforms: { uRim: { value: 4.5 } },
    fragmentPars: 'uniform float uRim;',
    // Fine fur grain so the surfaces don't look like smooth plastic.
    afterColor: 'diffuseColor.rgb *= 0.82 + 0.3 * yNoise(vAtmoWorld.xy * 90.0 + vAtmoWorld.z * 40.0);',
    beforeOpaque: fill
  });
  const belly = new THREE.MeshStandardMaterial({ color: '#d6bd96', roughness: 1 });
  atmosphere.patch(belly, 'ygg-squirrel-belly', { uniforms: { uRim: { value: 2 } }, fragmentPars: 'uniform float uRim;', beforeOpaque: fill });
  const dark = new THREE.MeshStandardMaterial({ color: '#0d0b0a', roughness: 0.25, metalness: 0 });

  const white = (geometry: THREE.BufferGeometry) => {
    geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geometry.getAttribute('position').count * 3).fill(1), 3));
    return geometry;
  };
  const sphere = (radius: number, material: THREE.Material, segments = 18) =>
    new THREE.Mesh(material === fur ? white(new THREE.SphereGeometry(radius, segments, Math.round(segments * 0.7))) : new THREE.SphereGeometry(radius, segments, Math.round(segments * 0.7)), material);

  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Pear-shaped body (heavier hindquarters), lathed around its length.
  const profile = [
    [0.0, -0.27], [0.08, -0.25], [0.13, -0.19], [0.155, -0.1], [0.15, -0.01], [0.13, 0.08], [0.1, 0.15], [0.07, 0.2], [0.0, 0.23]
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const bodyGeometry = white(new THREE.LatheGeometry(profile, 22));
  bodyGeometry.rotateX(Math.PI / 2);
  const body = new THREE.Mesh(bodyGeometry, fur);
  body.position.set(0, 0.16, 0);
  body.scale.set(1, 0.92, 1);
  const haunches = [-1, 1].map((side) => {
    const haunch = sphere(0.085, fur);
    haunch.position.set(side * 0.085, 0.13, -0.11);
    haunch.scale.set(0.9, 1, 1.15);
    return haunch;
  });
  const chest = sphere(0.1, belly);
  chest.scale.set(0.85, 0.7, 1.45);
  chest.position.set(0, 0.1, 0.06);

  // Head with a short snout, nose, glossy eyes and pointed ears.
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.24, 0.22);
  const head = sphere(0.1, fur);
  head.scale.set(0.95, 0.92, 1.08);
  head.position.set(0, 0.03, 0.05);
  const snout = sphere(0.055, fur);
  snout.scale.set(1, 0.85, 1.25);
  snout.position.set(0, 0.0, 0.135);
  const cheeks = sphere(0.05, belly);
  cheeks.scale.set(1.3, 0.7, 1);
  cheeks.position.set(0, -0.03, 0.1);
  const nose = sphere(0.016, dark, 10);
  nose.position.set(0, 0.012, 0.198);
  const eyes = [-1, 1].map((side) => {
    const eye = sphere(0.019, dark, 12);
    eye.position.set(side * 0.058, 0.05, 0.11);
    return eye;
  });
  const ears = [-1, 1].map((side) => {
    const ear = new THREE.Mesh(white(new THREE.ConeGeometry(0.03, 0.085, 10)), fur);
    ear.position.set(side * 0.052, 0.13, 0.02);
    ear.rotation.set(-0.25, 0, -side * 0.25);
    return ear;
  });
  headPivot.add(head, snout, cheeks, nose, ...eyes, ...ears);

  // Big fluffy tail: a thick tube along an S-curve, roughened into tufts, lighter at the tip.
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.12, -0.24),
    new THREE.Vector3(0, 0.26, -0.44),
    new THREE.Vector3(0, 0.52, -0.5),
    new THREE.Vector3(0, 0.74, -0.36),
    new THREE.Vector3(0, 0.78, -0.16),
    new THREE.Vector3(0, 0.7, -0.04)
  ]);
  const tubular = 40;
  const radial = 14;
  const tailGeometry = new THREE.TubeGeometry(tailCurve, tubular, 0.1, radial, false);
  const tailPosition = tailGeometry.getAttribute('position');
  const tailColors = new Float32Array(tailPosition.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < tailPosition.count; i++) {
    const ring = Math.floor(i / (radial + 1));
    const t = ring / tubular;
    const center = tailCurve.getPoint(t);
    const around = (i % (radial + 1)) / radial;
    const fluff = 1 + 0.22 * Math.sin(around * Math.PI * 2 * 3 + t * 20) * Math.sin(t * 37 + around * 9);
    const thickness = (0.35 + Math.sin(Math.min(1, t * 1.25) * Math.PI) * 1.05) * fluff;
    v.fromBufferAttribute(tailPosition, i).sub(center).multiplyScalar(thickness).add(center);
    tailPosition.setXYZ(i, v.x, v.y, v.z);
    const tip = THREE.MathUtils.smoothstep(t, 0.75, 1);
    tailColors.set([1 + tip * 0.35, 1 + tip * 0.45, 1 + tip * 0.55], i * 3);
  }
  tailGeometry.setAttribute('color', new THREE.BufferAttribute(tailColors, 3));
  tailGeometry.computeVertexNormals();
  const tail = new THREE.Mesh(tailGeometry, fur);
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.12, -0.24);
  tail.position.set(0, -0.12, 0.24);
  tailPivot.add(tail);

  // Slim front legs and long hind feet.
  const legs = [-1, 1].flatMap((side) => {
    const front = new THREE.Mesh(white(new THREE.CapsuleGeometry(0.022, 0.09, 4, 10)), fur);
    front.position.set(side * 0.065, 0.06, 0.15);
    const hind = new THREE.Mesh(white(new THREE.CapsuleGeometry(0.026, 0.1, 4, 10)), fur);
    hind.position.set(side * 0.085, 0.035, -0.06);
    hind.rotation.x = Math.PI / 2.4;
    return [front, hind];
  });

  bodyPivot.add(body, ...haunches, chest, headPivot, tailPivot, ...legs);
  return { root, bodyPivot, headPivot, tailPivot, legs, materials: [fur, belly, dark] };
}

interface PathPoint {
  position: THREE.Vector3;
  normal: THREE.Vector3;
  distance: number;
}

/**
 * Occasionally a squirrel runs up the trunk, sits on a limb for a moment,
 * then scurries off into the canopy.
 */
export function createSquirrel(atmosphere: Atmosphere, tree: GeneratedTree) {
  const model = createSquirrelModel(atmosphere);
  model.root.visible = false;
  const trunk = tree.branches.find((b) => b.kind === 'trunk')!;
  const limbs = tree.branches.filter((b) => b.kind === 'limb' && b.depth === 1);

  let path: PathPoint[] = [];
  let total = 0;
  let travelled = 0;
  let sitAt = 0;
  let sitTime = 0;
  let sitting = false;
  let hasSat = false;
  let gait = 0;
  let fade = 1;
  let active = false;
  let launchGrowth = 0;
  let time = 0;

  const tangent = new THREE.Vector3();
  const right = new THREE.Vector3();
  const up = new THREE.Vector3();
  const basis = new THREE.Matrix4();
  const toCamera = new THREE.Vector3();

  function ringPoint(branch: TreeBranch, i: number, pose: TreePose, camera: THREE.Camera, onTop: boolean): { position: THREE.Vector3; normal: THREE.Vector3 } {
    const rings = branch.rings;
    const ring = rings[i];
    const center = new THREE.Vector3(...ring.young).lerp(new THREE.Vector3(...ring.final), pose.curl).multiplyScalar(pose.scale);
    const next = rings[Math.min(rings.length - 1, i + 1)];
    const prev = rings[Math.max(0, i - 1)];
    tangent.set(next.final[0] - prev.final[0], next.final[1] - prev.final[1], next.final[2] - prev.final[2]).normalize();
    toCamera.copy(camera.position).sub(center).normalize();
    // On the trunk: the side facing the viewer. On limbs: on top, slightly towards the viewer.
    const want = onTop ? new THREE.Vector3(0, 1, 0).lerp(toCamera, 0.35) : toCamera.clone().lerp(new THREE.Vector3(0, 1, 0), 0.1);
    const normal = want.addScaledVector(tangent, -want.dot(tangent)).normalize();
    const radius = ring.radius * pose.thick * pose.scale;
    return { position: center.addScaledVector(normal, radius * (onTop ? 1 : 1.75) + 0.05), normal };
  }

  function launch(pose: TreePose, growth: number, camera: THREE.Camera) {
    // Prefer a limb that leaves the trunk high up and heads into the canopy.
    const candidates = limbs.filter((limb) => limb.rings.length > 8 && limb.rings[0].final[1] > 4);
    if (!candidates.length) return false;
    const limb = candidates[Math.floor(Math.random() * candidates.length)];
    const startY = limb.rings[0].final;
    let join = 0;
    let best = Infinity;
    trunk.rings.forEach((ring, i) => {
      const d = Math.hypot(ring.final[0] - startY[0], ring.final[1] - startY[1], ring.final[2] - startY[2]);
      if (d < best) {
        best = d;
        join = i;
      }
    });
    const raw: Array<{ position: THREE.Vector3; normal: THREE.Vector3 }> = [];
    // Start where the trunk leaves the ground (its lowest rings are buried).
    const firstAbove = Math.max(1, trunk.rings.findIndex((ring) => ring.final[1] > 0.3));
    for (let i = firstAbove; i <= join; i++) raw.push(ringPoint(trunk, i, pose, camera, false));
    const limbEnd = Math.floor(limb.rings.length * 0.8);
    for (let i = 1; i <= limbEnd; i++) raw.push(ringPoint(limb, i, pose, camera, true));
    path = [];
    total = 0;
    raw.forEach((point, i) => {
      if (i > 0) total += point.position.distanceTo(raw[i - 1].position);
      path.push({ ...point, distance: total });
    });
    if (total < 2) return false;
    const trunkLength = path[Math.max(0, join - 2)]?.distance ?? total * 0.5;
    sitAt = trunkLength + (total - trunkLength) * (0.25 + Math.random() * 0.2);
    sitTime = 2.5 + Math.random() * 2.5;
    travelled = 0;
    sitting = false;
    hasSat = false;
    fade = 1;
    gait = 0;
    time = 0;
    launchGrowth = growth;
    active = true;
    model.root.visible = true;
    return true;
  }

  function sample(distance: number, target: { position: THREE.Vector3; normal: THREE.Vector3; tangent: THREE.Vector3 }) {
    let i = 1;
    while (i < path.length - 1 && path[i].distance < distance) i++;
    const a = path[i - 1];
    const b = path[i];
    const t = THREE.MathUtils.clamp((distance - a.distance) / Math.max(1e-4, b.distance - a.distance), 0, 1);
    target.position.copy(a.position).lerp(b.position, t);
    target.normal.copy(a.normal).lerp(b.normal, t).normalize();
    target.tangent.copy(b.position).sub(a.position).normalize();
  }

  const current = { position: new THREE.Vector3(), normal: new THREE.Vector3(), tangent: new THREE.Vector3() };

  function update(dt: number, growth: number) {
    if (!active) return false;
    // If the visitor scrolls and the tree reshapes, quietly call it off.
    if (Math.abs(growth - launchGrowth) > 0.04) fade = Math.min(fade, 0.99);
    time += dt;
    if (sitting) {
      sitTime -= dt;
      if (sitTime <= 0) sitting = false;
    } else {
      gait += dt * 11;
      // Bounding gait: bursts of speed with tiny pauses, as squirrels do.
      const burst = 0.35 + 0.65 * Math.max(0, Math.sin(gait));
      travelled += dt * 2.4 * burst;
      if (!hasSat && travelled >= sitAt) {
        travelled = sitAt;
        sitting = true;
        hasSat = true;
      }
    }
    if (travelled >= total - 0.6 || fade < 1) fade -= dt * 2.2;
    if (fade <= 0) {
      active = false;
      model.root.visible = false;
      return false;
    }

    sample(Math.min(travelled, total), current);
    up.copy(current.normal);
    tangent.copy(current.tangent).addScaledVector(up, -current.tangent.dot(up)).normalize();
    right.crossVectors(up, tangent).normalize();
    basis.makeBasis(right, up, tangent);
    model.root.quaternion.setFromRotationMatrix(basis);
    model.root.position.copy(current.position);
    model.root.scale.setScalar(1.7 * Math.max(0.001, fade));

    const moving = !sitting;
    const bound = moving ? Math.sin(gait) : 0;
    model.bodyPivot.position.y = moving ? Math.abs(bound) * 0.06 : 0;
    model.bodyPivot.rotation.x = moving ? bound * 0.12 : -0.35; // sits up when resting
    model.headPivot.rotation.y = sitting ? Math.sin(time * 1.7) * 0.5 : 0;
    model.headPivot.rotation.x = sitting ? 0.3 : 0;
    model.tailPivot.rotation.x = sitting ? Math.sin(time * 6) * 0.15 : bound * 0.25;
    model.legs.forEach((leg, i) => {
      leg.rotation.x = moving ? Math.sin(gait + (i % 2) * Math.PI) * 0.8 : 0;
    });
    return true;
  }

  return {
    object: model.root,
    launch,
    update,
    get active() {
      return active;
    }
  };
}
