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
  const fur = new THREE.MeshStandardMaterial({ color: '#c0703a', roughness: 0.9, flatShading: true });
  // Warm fill so the squirrel reads against the shaded bark.
  const fill = `${RIM_GLSL}
 outgoingLight += diffuseColor.rgb * uSunColor * 0.35;`;
  atmosphere.patch(fur, 'ygg-squirrel', { uniforms: { uRim: { value: 4 } }, fragmentPars: 'uniform float uRim;', beforeOpaque: fill });
  const belly = new THREE.MeshStandardMaterial({ color: '#e2c39a', roughness: 0.95, flatShading: true });
  atmosphere.patch(belly, 'ygg-squirrel-belly', { uniforms: { uRim: { value: 2 } }, fragmentPars: 'uniform float uRim;', beforeOpaque: fill });

  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const body = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), fur);
  body.scale.set(0.16, 0.14, 0.3);
  body.position.set(0, 0.15, 0);
  const chest = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), belly);
  chest.scale.set(0.11, 0.1, 0.2);
  chest.position.set(0, 0.11, 0.08);
  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), fur);
  head.scale.set(0.11, 0.1, 0.13);
  head.position.set(0, 0.24, 0.31);
  const earGeometry = new THREE.ConeGeometry(0.035, 0.09, 5);
  const leftEar = new THREE.Mesh(earGeometry, fur);
  leftEar.position.set(-0.055, 0.34, 0.29);
  const rightEar = leftEar.clone();
  rightEar.position.x = 0.055;

  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.16, -0.26),
    new THREE.Vector3(0, 0.36, -0.46),
    new THREE.Vector3(0, 0.62, -0.42),
    new THREE.Vector3(0, 0.74, -0.24),
    new THREE.Vector3(0, 0.68, -0.1)
  ]);
  const tailGeometry = new THREE.TubeGeometry(tailCurve, 16, 0.085, 6, false);
  const tailPosition = tailGeometry.getAttribute('position');
  const v = new THREE.Vector3();
  for (let i = 0; i < tailPosition.count; i++) {
    // Bushy in the middle, thinner at the base and tip.
    const t = Math.floor(i / 7) / 16;
    const center = tailCurve.getPoint(t);
    v.fromBufferAttribute(tailPosition, i).sub(center).multiplyScalar(0.55 + Math.sin(t * Math.PI) * 0.9).add(center);
    tailPosition.setXYZ(i, v.x, v.y, v.z);
  }
  tailGeometry.computeVertexNormals();
  const tail = new THREE.Mesh(tailGeometry, fur);
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.16, -0.26);
  tail.position.set(0, -0.16, 0.26);
  tailPivot.add(tail);

  const legGeometry = new THREE.IcosahedronGeometry(1, 0);
  const legs = [-1, 1].flatMap((side) =>
    [0.16, -0.14].map((z) => {
      const leg = new THREE.Mesh(legGeometry, fur);
      leg.scale.set(0.04, 0.07, 0.05);
      leg.position.set(side * 0.1, 0.04, z);
      return leg;
    })
  );
  const headPivot = new THREE.Group();
  headPivot.add(head, leftEar, rightEar);
  bodyPivot.add(body, chest, headPivot, tailPivot, ...legs);
  return { root, bodyPivot, headPivot, tailPivot, legs, materials: [fur, belly] };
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
    for (let i = 2; i <= join; i++) raw.push(ringPoint(trunk, i, pose, camera, false));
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
