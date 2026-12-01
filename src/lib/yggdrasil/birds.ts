import * as THREE from 'three';
import { ATMOSPHERE_GLSL, OUTPUT_GLSL, type Atmosphere } from './atmosphere';
import { createRandom } from './random';

interface Bird {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  delay: number;
  flap: number;
  flapRate: number;
  amplitude: number;
  glide: number;
  roll: number;
  launched: boolean;
}

function createBirdGeometry() {
  // Nose points to +z, wings along x. aWing: 0 at the body, 1 at the wing tips.
  const vertices: number[] = [];
  const wing: number[] = [];
  const push = (x: number, y: number, z: number, w: number) => {
    vertices.push(x, y, z);
    wing.push(w);
  };
  // body
  push(0, 0, 0.42, 0);
  push(-0.07, 0.02, 0.05, 0);
  push(0.07, 0.02, 0.05, 0);
  push(0, 0, -0.32, 0);
  push(-0.13, 0, -0.5, 0);
  push(0.13, 0, -0.5, 0);
  const indices = [0, 1, 2, 1, 3, 2, 3, 4, 5];
  for (const side of [-1, 1]) {
    const base = vertices.length / 3;
    push(0.06 * side, 0.01, 0.16, 0);
    push(0.06 * side, 0.01, -0.12, 0);
    push(0.48 * side, 0.02, 0.12, 0.5);
    push(0.46 * side, 0.02, -0.14, 0.5);
    push(0.95 * side, 0, -0.18, 1);
    indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2, base + 2, base + 3, base + 4);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('aWing', new THREE.Float32BufferAttribute(wing, 1));
  geometry.setIndex(indices);
  return geometry;
}

export function createBirds(atmosphere: Atmosphere, count = 12) {
  const random = createRandom(31337);
  const geometry = createBirdGeometry();
  const flapData = new Float32Array(count * 2);
  const flapAttribute = new THREE.InstancedBufferAttribute(flapData, 2);
  flapAttribute.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('iFlap', flapAttribute);
  const material = new THREE.ShaderMaterial({
    uniforms: { ...atmosphere.uniforms, uColor: { value: new THREE.Color('#15171b') } },
    vertexShader: /* glsl */ `
      attribute float aWing;
      attribute vec2 iFlap;
      varying vec3 vWorld;
      void main() {
        vec3 p = position;
        p.y += sin(iFlap.x - aWing * 0.9) * aWing * iFlap.y;
        p.y -= aWing * aWing * 0.04;
        vec4 world = modelMatrix * instanceMatrix * vec4(p, 1.0);
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying vec3 vWorld;
      ${ATMOSPHERE_GLSL}
      void main() {
        vec3 col = applyAtmosphere(uColor, vWorld);
        gl_FragColor = vec4(col, 1.0);
        ${OUTPUT_GLSL}
      }
    `,
    side: THREE.DoubleSide
  });
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.visible = false;

  const birds: Bird[] = Array.from({ length: count }, () => ({
    position: new THREE.Vector3(),
    velocity: new THREE.Vector3(),
    delay: 0,
    flap: random() * 6,
    flapRate: 11 + random() * 4,
    amplitude: 0.55,
    glide: 0,
    roll: 0,
    launched: false
  }));
  let active = false;
  let elapsed = 0;
  let cruise = 6.5;
  let maxSpeed = 8;
  let maxDuration = 30;
  const takeOffGoal = new THREE.Vector3(0.85, 0.16, -0.5).normalize();
  const goal = takeOffGoal.clone();
  const steer = new THREE.Vector3();
  const separation = new THREE.Vector3();
  const alignment = new THREE.Vector3();
  const cohesion = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const matrix = new THREE.Matrix4();
  const quaternion = new THREE.Quaternion();
  const rollQuaternion = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const zAxis = new THREE.Vector3(0, 0, 1);
  const origin = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const hidden = new THREE.Matrix4().makeScale(0, 0, 0);

  function launch(perches: THREE.Vector3[], canopyCenter: THREE.Vector3, size: number) {
    if (!perches.length) return;
    elapsed = 0;
    active = true;
    mesh.visible = true;
    goal.copy(takeOffGoal);
    cruise = 6.5;
    maxSpeed = 8;
    maxDuration = 30;
    birds.forEach((bird, i) => {
      bird.position.copy(perches[i % perches.length]);
      bird.velocity.copy(bird.position).sub(canopyCenter).setY(0).normalize().multiplyScalar(2.5);
      bird.velocity.add(tmp.set(1.5 + random() * 2, 3.5 + random() * 2, -1 + random() * 2));
      bird.delay = i * 0.09 + random() * 0.6;
      bird.launched = false;
      bird.glide = 0;
      bird.roll = 0;
    });
    scale.setScalar(size);
  }

  /** A loose flock crossing the sky, high above the tree. */
  function flyOver(start: THREE.Vector3, direction: THREE.Vector3, size: number, flockSize = count) {
    elapsed = 0;
    active = true;
    mesh.visible = true;
    goal.copy(direction).normalize();
    cruise = 11;
    maxSpeed = 13;
    maxDuration = 45;
    birds.forEach((bird, i) => {
      if (i >= flockSize) {
        bird.delay = 999;
        bird.launched = false;
        return;
      }
      // Loose V-ish echelon: each bird trails the one before, offset sideways.
      bird.position.copy(start).add(tmp.set(-i * 3.2 - random() * 2, (random() - 0.5) * 3 - i * 0.4, (i % 2 ? 1 : -1) * i * 1.6 + (random() - 0.5) * 2));
      bird.velocity.copy(goal).multiplyScalar(cruise * (0.9 + random() * 0.2));
      bird.delay = random() * 0.8;
      bird.launched = false;
      bird.glide = 0;
      bird.roll = 0;
    });
    scale.setScalar(size);
  }

  function update(dt: number) {
    if (!active) return false;
    elapsed += dt;
    let flying = 0;
    for (let i = 0; i < count; i++) {
      const bird = birds[i];
      if (bird.delay > 0) {
        bird.delay -= dt;
        mesh.setMatrixAt(i, hidden);
        if (bird.delay < 100) flying++;
        continue;
      }
      bird.launched = true;
      separation.set(0, 0, 0);
      alignment.set(0, 0, 0);
      cohesion.set(0, 0, 0);
      let neighbours = 0;
      for (const other of birds) {
        if (other === bird || !other.launched) continue;
        const distance = bird.position.distanceTo(other.position);
        if (distance < 1.6) separation.add(tmp.copy(bird.position).sub(other.position).divideScalar(Math.max(0.1, distance * distance)));
        if (distance < 8) {
          alignment.add(other.velocity);
          cohesion.add(other.position);
          neighbours++;
        }
      }
      const ramp = Math.min(1, elapsed / 2.5);
      steer.copy(goal).multiplyScalar(cruise).sub(bird.velocity).multiplyScalar(0.5 * ramp);
      steer.addScaledVector(separation, 3.5);
      if (neighbours) {
        steer.addScaledVector(alignment.divideScalar(neighbours).sub(bird.velocity), 0.45);
        steer.addScaledVector(cohesion.divideScalar(neighbours).sub(bird.position), 0.18);
      }
      steer.y += Math.sin(elapsed * 1.3 + i) * 0.6;
      const previousHeading = Math.atan2(bird.velocity.x, bird.velocity.z);
      bird.velocity.addScaledVector(steer, dt);
      const speed = bird.velocity.length();
      bird.velocity.multiplyScalar(THREE.MathUtils.clamp(speed, 3.5, maxSpeed) / Math.max(speed, 1e-4));
      bird.position.addScaledVector(bird.velocity, dt);
      const turn = (Math.atan2(bird.velocity.x, bird.velocity.z) - previousHeading) / Math.max(dt, 1e-3);
      bird.roll += (THREE.MathUtils.clamp(-turn * 0.35, -0.8, 0.8) - bird.roll) * Math.min(1, dt * 4);

      if (bird.glide > 0) bird.glide -= dt;
      else if (elapsed > 2 && random() < dt * 0.25) bird.glide = 0.6 + random() * 0.9;
      const climbing = bird.velocity.y > 1;
      const targetAmplitude = bird.glide > 0 && !climbing ? 0.08 : 0.55;
      bird.amplitude += (targetAmplitude - bird.amplitude) * Math.min(1, dt * 5);
      bird.flap += dt * bird.flapRate * (climbing ? 1.15 : 0.9);
      flapData[i * 2] = bird.flap;
      flapData[i * 2 + 1] = bird.amplitude;

      matrix.lookAt(tmp.copy(bird.velocity), origin, up);
      quaternion.setFromRotationMatrix(matrix);
      rollQuaternion.setFromAxisAngle(zAxis, bird.roll);
      quaternion.multiply(rollQuaternion);
      matrix.compose(bird.position, quaternion, scale);
      mesh.setMatrixAt(i, matrix);
      if (bird.position.length() < 480) flying++;
    }
    mesh.instanceMatrix.needsUpdate = true;
    flapAttribute.needsUpdate = true;
    if (!flying || elapsed > maxDuration) {
      active = false;
      mesh.visible = false;
    }
    return active;
  }

  return {
    mesh,
    launch,
    flyOver,
    update,
    birds,
    get active() {
      return active;
    }
  };
}
