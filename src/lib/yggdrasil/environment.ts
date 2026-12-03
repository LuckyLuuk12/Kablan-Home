import * as THREE from 'three';
import { ATMOSPHERE_GLSL, OUTPUT_GLSL, RIM_GLSL, type Atmosphere } from './atmosphere';
import { createRandom } from './random';
import { LAKE, MOUNTAIN_INNER_RADIUS, TERRAIN_RADIUS, fbm2, forestTrees, groundHeight, hillHeight, hillScatter, mountainHeight, noise2, ridgedFbm2, slopeAt } from './terrain';


const SIMPLE_VERTEX = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

function createSky(atmosphere: Atmosphere) {
  const material = new THREE.ShaderMaterial({
    uniforms: { ...atmosphere.uniforms },
    vertexShader: SIMPLE_VERTEX,
    fragmentShader: /* glsl */ `
      varying vec3 vWorld;
      ${ATMOSPHERE_GLSL}
      void main() {
        vec3 dir = normalize(vWorld - cameraPosition);
        gl_FragColor = vec4(skyColor(dir), 1.0);
        ${OUTPUT_GLSL}
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1400, 48, 24), material);
  sky.renderOrder = -1000;
  sky.frustumCulled = false;
  return sky;
}

/** Builds an indexed polar grid (rings × segments) from a radius warp and a height function. */
function polarGrid(rings: number, segments: number, radiusAt: (t: number) => number, heightAt: (x: number, z: number) => number) {
  const positions = new Float32Array((rings + 1) * (segments + 1) * 3);
  const indices: number[] = [];
  let p = 0;
  for (let i = 0; i <= rings; i++) {
    const r = radiusAt(i / rings);
    for (let j = 0; j <= segments; j++) {
      const angle = (j / segments) * Math.PI * 2;
      const x = Math.sin(angle) * r;
      const z = -Math.cos(angle) * r;
      positions[p++] = x;
      positions[p++] = heightAt(x, z);
      positions[p++] = z;
      if (i < rings && j < segments) {
        const a = i * (segments + 1) + j;
        const b = a + segments + 1;
        indices.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  // The first and last column of each ring share a position; give them the same
  // averaged normal so there is no visible lighting seam where the circle closes.
  const normal = geometry.getAttribute('normal');
  for (let i = 0; i <= rings; i++) {
    const a = i * (segments + 1);
    const b = a + segments;
    const nx = normal.getX(a) + normal.getX(b);
    const ny = normal.getY(a) + normal.getY(b);
    const nz = normal.getZ(a) + normal.getZ(b);
    const len = Math.hypot(nx, ny, nz) || 1;
    normal.setXYZ(a, nx / len, ny / len, nz / len);
    normal.setXYZ(b, nx / len, ny / len, nz / len);
  }
  normal.needsUpdate = true;
  return geometry;
}

/** Fine, procedural surface relief so close-up ground doesn't look like smooth plastic. */
const GROUND_BUMP_GLSL = /* glsl */ `
{
  vec2 q = vAtmoWorld.xz * 1.6;
  float e = 0.12;
  float h0 = yFbm(q);
  float hx = yFbm(q + vec2(e, 0.0));
  float hz = yFbm(q + vec2(0.0, e));
  vec3 grad = vec3(-(hx - h0) / e, 0.0, -(hz - h0) / e) * 0.45;
  normal = normalize(normal + (viewMatrix * vec4(grad, 0.0)).xyz);
}
`;

function createTerrain(atmosphere: Atmosphere, low: boolean) {
  // Polar disc around the tree: dense near the hill, coarse towards the mountains,
  // and complete in every direction so no camera view finds an edge.
  const geometry = polarGrid(low ? 120 : 190, low ? 220 : 360, (t) => 0.4 + Math.pow(t, 1.9) * (TERRAIN_RADIUS - 0.4), groundHeight);
  const position = geometry.getAttribute('position');
  const colors = new Float32Array(position.count * 3);
  const rock = new THREE.Color('#67635d');
  const moss = new THREE.Color('#38452a');
  const dryGrass = new THREE.Color('#5f5a3a');
  const dirt = new THREE.Color('#3e352c');
  const valley = new THREE.Color('#252c21');
  const color = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i);
    const z = position.getZ(i);
    const slope = Math.min(1, Math.abs(groundHeight(x + 0.5, z) - y) * 1.6 + Math.abs(groundHeight(x, z + 0.5) - y) * 1.6);
    const onHill = THREE.MathUtils.smoothstep(hillHeight(x, z), -16, -9);
    const m = THREE.MathUtils.smoothstep(fbm2(x * 0.3, z * 0.3), 0.5, 0.68) * (1 - slope * 0.7);
    color.copy(rock).lerp(dirt, fbm2(x * 0.5 + 9, z * 0.5) * 0.7).lerp(moss, m * 0.8);
    color.lerp(dryGrass, THREE.MathUtils.smoothstep(fbm2(x * 0.11 - 4, z * 0.11), 0.55, 0.75) * 0.5);
    color.lerp(valley, 1 - onHill);
    color.multiplyScalar(0.78 + noise2(x * 2.3, z * 2.3) * 0.36);
    colors.set([color.r, color.g, color.b], i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.97, metalness: 0 });
  atmosphere.patch(material, 'ygg-terrain', {
    uniforms: { uRim: { value: 1.6 }, uMossColor: { value: new THREE.Color('#34421f') } },
    fragmentPars: 'uniform float uRim; uniform vec3 uMossColor;',
    afterColor: `
      float tm = smoothstep(0.6, 0.95, vAtmoNormal.y) * smoothstep(0.56, 0.72, yFbm(vAtmoWorld.xz * 0.9));
      diffuseColor.rgb = mix(diffuseColor.rgb, uMossColor, tm * 0.55);
      diffuseColor.rgb *= 0.72 + 0.5 * yFbm(vAtmoWorld.xz * 3.0) * (0.7 + 0.3 * yFbm(vAtmoWorld.xz * 11.0));
      // Cliff faces of the rocky hill: weathered grey stone with horizontal strata.
      float cliffFace = smoothstep(0.8, 0.5, vAtmoNormal.y) * smoothstep(-13.0, -4.0, vAtmoWorld.y);
      float strata = 0.5 + 0.5 * sin(vAtmoWorld.y * 7.0 + yFbm(vAtmoWorld.xz * 0.9) * 5.0);
      vec3 stone = vec3(0.3, 0.29, 0.27) * (0.72 + 0.45 * yFbm(vAtmoWorld.xy * 2.4 + vAtmoWorld.z * 1.7)) * (0.85 + 0.25 * strata);
      diffuseColor.rgb = mix(diffuseColor.rgb, stone, cliffFace);`,
    afterNormal: GROUND_BUMP_GLSL,
    beforeOpaque: `${RIM_GLSL}
      outgoingLight += diffuseColor.rgb * uSunColor * 0.3 * clamp(dot(vAtmoNormal, uSunDir) + 0.35, 0.0, 1.0);`
  });
  return new THREE.Mesh(geometry, material);
}

/** Weathered boulder: rounded, slightly blocky, never spiky. Crevices baked as vertex colour AO. */
function createRockGeometry(seed: number, detail: number, blockiness: number) {
  const geometry = new THREE.IcosahedronGeometry(1, detail);
  const position = geometry.getAttribute('position');
  const colors = new Float32Array(position.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i);
    // Push towards a rounded cube (blocky granite), then add soft, low-frequency lumps.
    const cube = new THREE.Vector3(Math.sign(v.x) * Math.pow(Math.abs(v.x), 0.6), Math.sign(v.y) * Math.pow(Math.abs(v.y), 0.6), Math.sign(v.z) * Math.pow(Math.abs(v.z), 0.6));
    v.lerp(cube, blockiness);
    const lumps = fbm2(v.x * 0.8 + seed * 3.1, v.y * 0.8 + v.z * 0.9, 3) - 0.5;
    const cracks = ridgedFbm2(v.x * 1.6 + seed, v.y * 1.6 - v.z * 1.1, 3);
    const displacement = 1 + lumps * 0.35 - Math.pow(cracks, 3) * 0.08;
    v.multiplyScalar(displacement);
    if (v.y < -0.1) v.y = -0.1 + (v.y + 0.1) * 0.3;
    position.setXYZ(i, v.x, v.y, v.z);
    const cavity = THREE.MathUtils.clamp(0.62 + (displacement - 1) * 1.4 - Math.pow(cracks, 3) * 0.25, 0.4, 1);
    colors.set([cavity, cavity, cavity], i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

/** Granite-like surface relief for rocks: fine pitting plus a few sharp cracks. */
const ROCK_BUMP_GLSL = /* glsl */ `
{
  vec3 q = vAtmoWorld * 3.2;
  float e = 0.06;
  float h0 = yFbm(q.xy + q.z * 0.7);
  float hx = yFbm(q.xy + vec2(e, 0.0) + q.z * 0.7);
  float hy = yFbm(q.xy + vec2(0.0, e) + q.z * 0.7);
  vec3 grad = vec3(-(hx - h0) / e, -(hy - h0) / e, 0.0) * 0.35;
  normal = normalize(normal + (viewMatrix * vec4(grad, 0.0)).xyz);
}
`;

function createRocks(atmosphere: Atmosphere, low: boolean) {
  const random = createRandom(4242);
  const material = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, metalness: 0, vertexColors: true });
  atmosphere.patch(material, 'ygg-rocks', {
    uniforms: { uRim: { value: 2.4 }, uMossColor: { value: new THREE.Color('#56652f') } },
    fragmentPars: 'uniform float uRim; uniform vec3 uMossColor;',
    // Grey stone with lighter weathered tops, lichen speckles and only patchy moss pads.
    afterColor: `
      float grain = yFbm(vAtmoWorld.xy * 5.0 + vAtmoWorld.z * 3.0);
      float top = smoothstep(0.2, 0.9, vAtmoNormal.y);
      diffuseColor.rgb *= 0.78 + 0.4 * grain;
      diffuseColor.rgb *= 0.9 + 0.22 * top;
      float lichen = smoothstep(0.66, 0.82, yFbm(vAtmoWorld.zy * 7.0 + vAtmoWorld.x * 2.0));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.6, 0.5), lichen * 0.3);
      float pad = smoothstep(0.58, 0.72, yFbm(vAtmoWorld.xz * 1.3 + vAtmoWorld.y * 0.5)) * smoothstep(0.45, 0.85, vAtmoNormal.y);
      diffuseColor.rgb = mix(diffuseColor.rgb, uMossColor * (0.8 + 0.4 * grain), pad * 0.9);`,
    afterNormal: ROCK_BUMP_GLSL,
    // Same single sun as everything else: soft warm wrap from its side, plus the rim.
    beforeOpaque: `${RIM_GLSL}
      outgoingLight += diffuseColor.rgb * uSunColor * 0.32 * clamp(dot(vAtmoNormal, uSunDir) + 0.35, 0.0, 1.0);
      outgoingLight += diffuseColor.rgb * vec3(0.55, 0.6, 0.72) * 0.18 * clamp(vAtmoNormal.y, 0.0, 1.0);`
  });
  const variants = [createRockGeometry(1.7, low ? 2 : 3, 0.35), createRockGeometry(7.3, low ? 2 : 3, 0.6), createRockGeometry(3.9, low ? 2 : 3, 0.15)];
  const count = low ? 220 : 420;
  // Pebbles: many tiny stones scattered through the grass, mostly on the lower slopes.
  const pebbles = low ? 360 : 900;
  const meshes = variants.map((geometry) => new THREE.InstancedMesh(geometry, material, Math.ceil((count + pebbles) / variants.length) + 2));
  const used = variants.map(() => 0);
  const dummy = new THREE.Object3D();
  // Weathered greys with a hint of warm and cool, like the reference.
  const palette = ['#8a8782', '#98948d', '#7c7a76', '#a29d95', '#85837d', '#8f8a82'].map((hex) => new THREE.Color(hex));
  for (let i = 0; i < count; i++) {
    const angle = random() * Math.PI * 2;
    const outcrop = i < count * 0.14; // large slabs and boulders around the trunk
    let x: number;
    let z: number;
    if (outcrop) {
      const r = 1.2 + random() * 6;
      x = Math.cos(angle) * r * (Math.cos(angle) < 0 ? 1.6 : 1.3);
      z = Math.min(7, Math.sin(angle) * r * 0.6);
    } else ({ x, z } = hillScatter(random, Math.pow(random(), 1.05)));
    const r = Math.hypot(x / 1.4, z);
    // Mostly mid-sized stones with flat-ish tops; grass grows in the gaps between them.
    if (!outcrop && slopeAt(x, z) > 0.9) continue; // loose stones rest on ledges, not cliffs
    const size = outcrop ? 0.9 + random() * 1.4 : (0.18 + Math.pow(random(), 1.8) * 1.0) * (1 + r * 0.015);
    dummy.position.set(x, groundHeight(x, z) - size * (outcrop ? 0.35 : 0.28), z);
    dummy.rotation.set((random() - 0.5) * 0.5, random() * Math.PI * 2, (random() - 0.5) * 0.5);
    dummy.scale.set(size * (1 + random() * 0.8), size * (0.42 + random() * 0.35), size * (0.9 + random() * 0.7));
    dummy.updateMatrix();
    const variant = i % variants.length;
    const mesh = meshes[variant];
    mesh.setMatrixAt(used[variant], dummy.matrix);
    mesh.setColorAt(used[variant], palette[Math.floor(random() * palette.length)]);
    used[variant]++;
  }
  for (let i = 0; i < pebbles; i++) {
    const { x, z } = hillScatter(random, 0.15 + Math.pow(random(), 0.7) * 0.85);
    if (slopeAt(x, z) > 1.1) continue;
    const size = 0.06 + Math.pow(random(), 2.2) * 0.22;
    dummy.position.set(x, groundHeight(x, z) - size * 0.25, z);
    dummy.rotation.set((random() - 0.5) * 0.8, random() * Math.PI * 2, (random() - 0.5) * 0.8);
    dummy.scale.set(size * (1 + random() * 0.7), size * (0.5 + random() * 0.4), size * (0.9 + random() * 0.6));
    dummy.updateMatrix();
    const variant = i % variants.length;
    meshes[variant].setMatrixAt(used[variant], dummy.matrix);
    meshes[variant].setColorAt(used[variant], palette[Math.floor(random() * palette.length)]);
    used[variant]++;
  }
  meshes.forEach((mesh, i) => (mesh.count = used[i]));
  const group = new THREE.Group();
  group.add(...meshes);
  return group;
}

function createGrass(atmosphere: Atmosphere, low: boolean) {
  const random = createRandom(99);
  // Slightly curved blade: 4 segments, tapering to a point.
  const blade = new THREE.BufferGeometry();
  blade.setAttribute('position', new THREE.Float32BufferAttribute([
    -0.5, 0, 0, 0.5, 0, 0,
    -0.42, 0.3, 0, 0.42, 0.3, 0,
    -0.3, 0.6, 0, 0.3, 0.6, 0,
    -0.14, 0.85, 0, 0.14, 0.85, 0,
    0, 1, 0
  ], 3));
  blade.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6, 5, 7, 6, 6, 7, 8]);
  // Blades grow in clumped tufts, with a mix of fresh, olive and dry colours.
  const tufts = low ? 1300 : 3600;
  const perTuft = 12;
  const count = tufts * perTuft;
  const offsets = new Float32Array(count * 3);
  const params = new Float32Array(count * 4);
  const tints = new Float32Array(count);
  let b = 0;
  for (let t = 0; t < tufts; t++) {
    const { x: cx, z: cz } = hillScatter(random, Math.pow(random(), 0.8));
    if (slopeAt(cx, cz) > 0.75) continue; // no grass on the cliff faces
    const tuftHeight = 0.35 + random() * 0.6;
    const tuftTint = random();
    const blades = perTuft - Math.floor(random() * 5);
    for (let i = 0; i < perTuft; i++, b++) {
      if (i >= blades) {
        params.set([0, 0, 0, 0], b * 4);
        continue;
      }
      const a = random() * Math.PI * 2;
      const d = Math.sqrt(random()) * 0.22;
      const x = cx + Math.cos(a) * d;
      const z = cz + Math.sin(a) * d;
      offsets.set([x, groundHeight(x, z) - 0.04, z], b * 3);
      // height, width, yaw (leans outward from the tuft centre), lean amount
      params.set([tuftHeight * (0.6 + random() * 0.6), 0.035 + random() * 0.04, a, 0.15 + random() * 0.45], b * 4);
      tints[b] = THREE.MathUtils.clamp(tuftTint + (random() - 0.5) * 0.3, 0, 1);
    }
  }
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.index = blade.index;
  geometry.setAttribute('position', blade.getAttribute('position'));
  geometry.setAttribute('iPos', new THREE.InstancedBufferAttribute(offsets, 3));
  geometry.setAttribute('iParam', new THREE.InstancedBufferAttribute(params, 4));
  geometry.setAttribute('iTint', new THREE.InstancedBufferAttribute(tints, 1));
  geometry.instanceCount = count;
  const material = new THREE.ShaderMaterial({
    uniforms: {
      ...atmosphere.uniforms,
      uWind: { value: 1 },
      uBase: { value: new THREE.Color('#121809') },
      uFresh: { value: new THREE.Color('#3d4c1e') },
      uOlive: { value: new THREE.Color('#363a1b') },
      uDry: { value: new THREE.Color('#584f2d') }
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uWind;
      attribute vec3 iPos;
      attribute vec4 iParam;
      attribute float iTint;
      varying vec3 vWorld;
      varying float vH;
      varying float vTint;
      void main() {
        float h = position.y;
        float c = cos(iParam.z);
        float s = sin(iParam.z);
        // Blade faces sideways to its lean direction and curves outward with height.
        vec3 side = vec3(-s, 0.0, c);
        vec3 out_ = vec3(c, 0.0, s);
        float sway = (sin(uTime * 1.7 + iPos.x * 0.6 + iPos.z * 0.4) * 0.6 + sin(uTime * 2.9 + iPos.x * 1.3) * 0.25) * uWind * 0.16;
        vec3 p = side * position.x * iParam.y + vec3(0.0, h * iParam.x, 0.0);
        p += out_ * iParam.w * h * h * iParam.x;
        p.x += sway * h * h * iParam.x;
        vec3 world = iPos + p;
        vWorld = world;
        vH = h;
        vTint = iTint;
        gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
        if (iParam.x <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uBase;
      uniform vec3 uFresh;
      uniform vec3 uOlive;
      uniform vec3 uDry;
      varying vec3 vWorld;
      varying float vH;
      varying float vTint;
      ${ATMOSPHERE_GLSL}
      void main() {
        vec3 tip = vTint < 0.5 ? mix(uFresh, uOlive, vTint * 2.0) : mix(uOlive, uDry, (vTint - 0.5) * 2.0);
        vec3 col = mix(uBase, tip, smoothstep(0.0, 0.9, vH)) * (0.4 + 0.28 * vH);
        vec3 viewDir = normalize(vWorld - cameraPosition);
        // Backlit tips glow where the low sun shines through them.
        col += tip * uSunColor * pow(clamp(dot(viewDir, uSunDir), 0.0, 1.0), 3.0) * vH * vH * 0.9;
        col = applyAtmosphere(col, vWorld);
        gl_FragColor = vec4(col, 1.0);
        ${OUTPUT_GLSL}
      }
    `,
    side: THREE.DoubleSide
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  return { mesh, uniforms: material.uniforms as { uWind: THREE.IUniform<number> } };
}

/**
 * Volumetric-looking clouds and drifting fog: soft, lit billboard puffs at many
 * depths. They parallax against each other and the mountains as the camera
 * moves, and slowly drift and change shape over time.
 */
function createCloudVolumes(atmosphere: Atmosphere, low: boolean) {
  const random = createRandom(555);
  type Puff = { x: number; y: number; z: number; w: number; h: number; opacity: number; drift: number; kind: number };
  const puffs: Puff[] = [];
  const toward = (azimuth: number, distance: number) => [Math.sin(azimuth) * distance, -Math.cos(azimuth) * distance] as const;
  // High cumulus/stratocumulus decks, densest in the visible sky but present all around.
  for (let i = 0; i < (low ? 55 : 110); i++) {
    const azimuth = random() < 0.75 ? -1.1 + random() * 2.4 : random() * Math.PI * 2;
    const [x, z] = toward(azimuth, 380 + random() * 520);
    puffs.push({ x, y: 55 + random() * 150, z, w: 160 + random() * 260, h: 60 + random() * 90, opacity: 0.55 + random() * 0.35, drift: 1.5 + random() * 2.5, kind: 0 });
  }
  // A bank of cloud low on the horizon around the sun, partly veiling it.
  for (let i = 0; i < (low ? 10 : 18); i++) {
    const [x, z] = toward(0.15 + random() * 0.5, 560 + random() * 260);
    puffs.push({ x, y: 4 + random() * 40, z, w: 180 + random() * 220, h: 40 + random() * 50, opacity: 0.45 + random() * 0.3, drift: 1 + random() * 1.5, kind: 0 });
  }
  // Storm front on the left: big, dark, heavy cloud masses from the horizon upward.
  for (let i = 0; i < (low ? 20 : 38); i++) {
    const [x, z] = toward(-0.85 + random() * 0.8, 300 + random() * 420);
    puffs.push({ x, y: 2 + random() * 120, z, w: 170 + random() * 230, h: 70 + random() * 110, opacity: 0.7 + random() * 0.25, drift: 0.6 + random() * 1.2, kind: 2 });
  }
  // Low fog wisps drifting through the valley and around the hill's foot.
  for (let i = 0; i < (low ? 45 : 90); i++) {
    const azimuth = random() < 0.8 ? -1.3 + random() * 2.8 : random() * Math.PI * 2;
    const [x, z] = toward(azimuth, 40 + Math.pow(random(), 0.8) * 300);
    puffs.push({ x, y: -15 + random() * 12, z, w: 40 + random() * 110, h: 8 + random() * 16, opacity: 0.3 + random() * 0.3, drift: 2 + random() * 3, kind: 1 });
  }
  const quad = new THREE.PlaneGeometry(2, 2);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.index = quad.index;
  geometry.setAttribute('position', quad.getAttribute('position'));
  geometry.setAttribute('uv', quad.getAttribute('uv'));
  const centers = new Float32Array(puffs.length * 3);
  const sizes = new Float32Array(puffs.length * 2);
  const params = new Float32Array(puffs.length * 4);
  puffs.forEach((puff, i) => {
    centers.set([puff.x, puff.y, puff.z], i * 3);
    sizes.set([puff.w / 2, puff.h / 2], i * 2);
    params.set([random() * 100, puff.opacity, puff.drift, puff.kind], i * 4);
  });
  geometry.setAttribute('iCenter', new THREE.InstancedBufferAttribute(centers, 3));
  geometry.setAttribute('iSize', new THREE.InstancedBufferAttribute(sizes, 2));
  geometry.setAttribute('iParam', new THREE.InstancedBufferAttribute(params, 4));
  geometry.instanceCount = puffs.length;
  const material = new THREE.ShaderMaterial({
    uniforms: { ...atmosphere.uniforms },
    vertexShader: /* glsl */ `
      uniform float uTime;
      attribute vec3 iCenter;
      attribute vec2 iSize;
      attribute vec4 iParam;
      varying vec2 vUv;
      varying vec3 vWorld;
      varying vec4 vParam;
      void main() {
        vec3 center = iCenter;
        // Drift sideways with the wind, wrapping around so the sky never empties.
        center.x = mod(center.x + uTime * iParam.z + 1200.0, 2400.0) - 1200.0;
        vec4 mv = viewMatrix * vec4(center, 1.0);
        mv.xy += position.xy * iSize;
        vUv = position.xy;
        vWorld = (inverse(viewMatrix) * mv).xyz;
        vParam = iParam;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorld;
      varying vec4 vParam;
      ${ATMOSPHERE_GLSL}
      void main() {
        float seed = vParam.x;
        float fog = step(0.5, vParam.w) * step(vParam.w, 1.5);
        float stormPuff = step(1.5, vParam.w);
        vec2 p = vUv;
        // Billowy shape: an ellipse eroded by two drifting noise octaves.
        float body = 1.0 - length(p * vec2(1.0, mix(1.15, 1.6, fog)));
        float n = yFbm(p * vec2(1.8, 2.4) + seed + vec2(uTime * 0.008, 0.0));
        float n2 = yFbm(p * 4.3 - seed * 0.7 - vec2(uTime * 0.015, uTime * 0.004));
        float density = smoothstep(0.0, 0.55, body + (n - 0.5) * 0.9 + (n2 - 0.5) * 0.35);
        // Fade out well before the edges of the quad, or the noise can leave a hard straight cut.
        density *= smoothstep(1.0, 0.72, abs(p.x)) * smoothstep(1.0, 0.72, abs(p.y));
        if (density < 0.01) discard;
        vec3 dir = normalize(vWorld - cameraPosition);
        float dist = length(vWorld - cameraPosition);
        float sunAmt = max(dot(dir, uSunDir), 0.0);
        // Fake volume lighting: tops catch sky light, the sun side glows warm,
        // thin edges facing the sun get a silver lining.
        float height = p.y * 0.5 + 0.5;
        vec3 base = hazeColor(dir);
        vec3 shadow = mix(uSkyMid, uDusk, 0.35) * 0.8;
        vec3 col = mix(shadow, base * 1.08, 0.35 + 0.45 * height * (0.7 + 0.3 * n));
        col += uHorizonWarm * pow(sunAmt, 6.0) * (0.25 + 0.5 * height);
        col += uSunColor * pow(sunAmt, 20.0) * (1.0 - density) * 0.9;
        col = mix(col, base, fog * 0.55);
        // Storm clouds: dark, bruised bodies with only a faint lighter top.
        col = mix(col, mix(uZenith * 0.45, uSkyMid * 0.7, height * 0.6 * n), stormPuff * 0.85);
        // Haze with distance, and fade near the camera so flights never hit a wall of cloud.
        col = mix(col, base, clamp(1.0 - exp(-dist / 900.0), 0.0, 0.7));
        float alpha = density * vParam.y * smoothstep(12.0, 45.0, dist);
        gl_FragColor = vec4(col, alpha);
        ${OUTPUT_GLSL}
      }
    `,
    transparent: true,
    depthWrite: false
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 8;
  return mesh;
}

/**
 * Real 3D mountain ranges in a ring around the valley: ridged crests lit by the
 * low sun, rock on the steep faces, and haze that thickens with distance and
 * pools in the valleys.
 */
function createMountains(atmosphere: Atmosphere, low: boolean) {
  const outer = 1150;
  const geometry = polarGrid(
    low ? 60 : 110,
    low ? 520 : 1000,
    (t) => MOUNTAIN_INNER_RADIUS + Math.pow(t, 1.35) * (outer - MOUNTAIN_INNER_RADIUS),
    mountainHeight
  );
  const material = new THREE.ShaderMaterial({
    uniforms: {
      ...atmosphere.uniforms,
      uRock: { value: new THREE.Color('#4d4a52') },
      uGrassy: { value: new THREE.Color('#2f3a2a') },
      uHazeRate: { value: 1 / 430 }
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      varying vec3 vNormalW;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uRock;
      uniform vec3 uGrassy;
      uniform float uHazeRate;
      varying vec3 vWorld;
      varying vec3 vNormalW;
      ${ATMOSPHERE_GLSL}
      void main() {
        vec3 n = normalize(vNormalW);
        // Craggy relief: ridged noise gradients break up the smooth slopes into
        // gullies, buttresses and rock bands (strongest on steep faces).
        float steep = smoothstep(0.15, 0.6, 1.0 - n.y);
        vec2 q = vec2(vWorld.x + vWorld.z * 0.6, vWorld.y * 2.2) * 0.045;
        float e = 0.03;
        float r0 = 1.0 - abs(yFbm(q) * 2.0 - 1.0);
        float rx = 1.0 - abs(yFbm(q + vec2(e, 0.0)) * 2.0 - 1.0);
        float ry = 1.0 - abs(yFbm(q + vec2(0.0, e)) * 2.0 - 1.0);
        vec2 q2 = vWorld.xz * 0.11;
        float d0 = yFbm(q2);
        float dx = yFbm(q2 + vec2(0.05, 0.0));
        float dz = yFbm(q2 + vec2(0.0, 0.05));
        vec3 bump = vec3((rx - r0) / e, 0.0, (ry - r0) / e) * 0.22 * (0.3 + steep) + vec3(dx - d0, 0.0, dz - d0) * 3.0;
        vec3 baseN = n;
        n = normalize(n + bump);
        vec3 toCam = vWorld - cameraPosition;
        float dist = length(toCam);
        vec3 dir = toCam / dist;
        // Erosion-like detail: streaks running down the slopes.
        float streaks = yFbm(vec2(vWorld.x * 0.03 + vWorld.z * 0.02, vWorld.y * 0.09));
        float slope = 1.0 - n.y;
        vec3 albedo = mix(uGrassy, uRock, smoothstep(0.2, 0.55, slope + (streaks - 0.5) * 0.3));
        // Horizontal rock strata and darker gullies.
        float strata = 0.5 + 0.5 * sin(vWorld.y * 0.35 + yFbm(vWorld.xz * 0.02) * 6.0);
        albedo *= (0.72 + 0.5 * streaks) * mix(1.0, 0.82 + 0.3 * strata, steep) * (0.75 + 0.35 * r0);
        vec3 ambient = mix(uHorizon * 0.55, uSkyMid * 1.4, n.y * 0.5 + 0.5);
        // The sun sits low behind the ranges: only slopes that really face it (by the
        // smooth base normal) get direct light; the detail bump only modulates that.
        float facing = smoothstep(0.0, 0.35, dot(baseN, uSunDir));
        float ndl = max(dot(n, uSunDir), 0.0) * facing;
        vec3 col = albedo * (ambient * 0.85 + uSunColor * ndl * 0.9);
        // Thin warm rim only on crests whose sun side we glimpse.
        float rim = pow(1.0 - clamp(abs(dot(baseN, dir)), 0.0, 1.0), 4.0) * pow(max(dot(dir, uSunDir), 0.0), 4.0) * facing;
        col += uHorizonWarm * rim * 0.35;
        // Aerial perspective: distance haze, plus mist pooling in the valleys.
        float haze = 1.0 - exp(-dist * uHazeRate);
        float mist = smoothstep(18.0, -14.0, vWorld.y) * 0.75;
        col = mix(col, hazeColor(dir), clamp(haze + (1.0 - haze) * mist, 0.0, 0.97));
        gl_FragColor = vec4(col, 1.0);
        ${OUTPUT_GLSL}
      }
    `
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  return mesh;
}

function createFogBanks(atmosphere: Atmosphere, low: boolean) {
  const group = new THREE.Group();
  // Layered banks: valley mist near the hill, then sheets between the mountain ranges.
  const banks = [
    { x: 40, y: -11, z: -60, w: 560, h: 24, opacity: 0.6, drift: 0.9 },
    { x: 80, y: -9, z: -140, w: 760, h: 30, opacity: 0.66, drift: 0.6 },
    { x: 140, y: -5, z: -250, w: 1000, h: 40, opacity: 0.7, drift: 0.45 },
    { x: 180, y: 4, z: -340, w: 1200, h: 60, opacity: 0.55, drift: 0.35 },
    { x: 0, y: -2, z: -450, w: 1600, h: 80, opacity: 0.6, drift: 0.3 },
    { x: 260, y: 30, z: -560, w: 1400, h: 70, opacity: 0.4, drift: 0.25 },
    { x: -40, y: -9, z: 6, w: 80, h: 16, opacity: 0.4, drift: 1.2 },
    { x: 45, y: -10, z: 2, w: 70, h: 14, opacity: 0.36, drift: 1.4 }
  ];
  (low ? banks.slice(0, 5) : banks).forEach((bank, i) => {
    const material = new THREE.ShaderMaterial({
      uniforms: { ...atmosphere.uniforms, uOpacity: { value: bank.opacity }, uDrift: { value: bank.drift }, uSeed: { value: i * 7.31 }, uSize: { value: new THREE.Vector2(bank.w, bank.h) } },
      vertexShader: /* glsl */ `
        varying vec3 vWorld;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec4 world = modelMatrix * vec4(position, 1.0);
          vWorld = world.xyz;
          gl_Position = projectionMatrix * viewMatrix * world;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        uniform float uDrift;
        uniform float uSeed;
        uniform vec2 uSize;
        varying vec3 vWorld;
        varying vec2 vUv;
        ${ATMOSPHERE_GLSL}
        void main() {
          vec2 p = vUv * uSize * vec2(0.018, 0.06);
          float n = yFbm(p + uSkySeed + vec2(uTime * 0.03 * uDrift + uSeed, uTime * 0.006));
          float n2 = yFbm(p * 2.3 - uSkySeed - vec2(uTime * 0.05 * uDrift, 0.0) + uSeed * 1.7);
          float shape = smoothstep(0.26, 0.72, n * 0.75 + n2 * 0.4);
          float vertical = smoothstep(1.0, 0.25, vUv.y) * smoothstep(0.0, 0.12, vUv.y);
          float edges = smoothstep(0.0, 0.15, vUv.x) * smoothstep(1.0, 0.85, vUv.x);
          float alpha = shape * vertical * edges * uOpacity;
          vec3 dir = normalize(vWorld - cameraPosition);
          vec3 col = hazeColor(dir) * (1.02 + 0.08 * n2);
          gl_FragColor = vec4(col, alpha);
          ${OUTPUT_GLSL}
        }
      `,
      transparent: true,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(bank.w, bank.h), material);
    mesh.position.set(bank.x, bank.y, bank.z);
    mesh.renderOrder = 10 + (10 - i);
    group.add(mesh);
  });
  return group;
}

function createLake(atmosphere: Atmosphere) {
  const material = new THREE.ShaderMaterial({
    uniforms: { ...atmosphere.uniforms, uDeep: { value: new THREE.Color('#1a1f26') } },
    vertexShader: SIMPLE_VERTEX,
    fragmentShader: /* glsl */ `
      uniform vec3 uDeep;
      varying vec3 vWorld;
      #define LAKE_X ${LAKE.x.toFixed(1)}
      #define LAKE_Z ${LAKE.z.toFixed(1)}
      #define LAKE_RX ${LAKE.rx.toFixed(1)}
      #define LAKE_RZ ${LAKE.rz.toFixed(1)}
      ${ATMOSPHERE_GLSL}
      float waves(vec2 p) {
        return yNoise(p + vec2(uTime * 0.12, uTime * 0.05)) * 0.6 + yNoise(p * 2.7 - vec2(uTime * 0.2, -uTime * 0.07)) * 0.4;
      }
      void main() {
        vec2 local = (vWorld.xz - vec2(LAKE_X, LAKE_Z)) / vec2(LAKE_RX, LAKE_RZ);
        float shore = length(local) + (yFbm(vWorld.xz * 0.015) - 0.5) * 0.7;
        if (shore > 1.0) discard;
        vec2 p = vWorld.xz * vec2(0.06, 0.22);
        float e = 0.08;
        float h0 = waves(p);
        float hx = waves(p + vec2(e, 0.0));
        float hz = waves(p + vec2(0.0, e));
        vec3 n = normalize(vec3(-(hx - h0) / e * 0.035, 1.0, -(hz - h0) / e * 0.05));
        vec3 v = normalize(vWorld - cameraPosition);
        vec3 r = reflect(v, n);
        r.y = abs(r.y);
        float fres = 0.04 + 0.96 * pow(1.0 - max(dot(-v, n), 0.0), 5.0);
        vec3 col = mix(uDeep, skyColor(r), fres);
        col += uSunColor * pow(max(dot(r, uSunDir), 0.0), 400.0) * 6.0;
        col = applyAtmosphere(col, vWorld);
        gl_FragColor = vec4(col, 1.0);
        ${OUTPUT_GLSL}
      }
    `
  });
  const lake = new THREE.Mesh(new THREE.PlaneGeometry(LAKE.rx * 2.4, LAKE.rz * 2.4), material);
  lake.rotation.x = -Math.PI / 2;
  lake.position.set(LAKE.x, LAKE.y, LAKE.z);
  return lake;
}

export function createEnvironment(atmosphere: Atmosphere, low: boolean) {
  const group = new THREE.Group();
  const sky = createSky(atmosphere);
  const grass = createGrass(atmosphere, low);
  group.add(
    sky,
    createMountains(atmosphere, low),
    createLake(atmosphere),
    createTerrain(atmosphere, low),
    createRocks(atmosphere, low),
    grass.mesh,
    createFogBanks(atmosphere, low),
    createCloudVolumes(atmosphere, low)
  );
  return {
    group,
    grassUniforms: grass.uniforms,
    update(camera: THREE.Camera) {
      sky.position.copy(camera.position);
    }
  };
}
