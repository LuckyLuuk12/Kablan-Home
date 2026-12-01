import * as THREE from 'three';
import { ATMOSPHERE_GLSL, OUTPUT_GLSL, RIM_GLSL, type Atmosphere } from './atmosphere';
import { createRandom } from './random';
import { fbm2, groundHeight, hillHeight, noise2, ridge1 } from './terrain';

const LAKE = { x: 80, y: -15.6, z: -150, rx: 115, rz: 34 };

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

function createTerrain(atmosphere: Atmosphere, low: boolean) {
  const columns = low ? 150 : 230;
  const rows = low ? 110 : 170;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const warp = (u: number, extent: number) => Math.sign(u) * Math.pow(Math.abs(u), 1.7) * extent;
  const rock = new THREE.Color('#57524c');
  const moss = new THREE.Color('#3c4a24');
  const dirt = new THREE.Color('#3a3129');
  const valley = new THREE.Color('#252b22');
  const color = new THREE.Color();
  for (let row = 0; row <= rows; row++) {
    const v = row / rows;
    const z = v < 0.78 ? -warp(1 - v / 0.78, 190) : ((v - 0.78) / 0.22) * 40;
    for (let column = 0; column <= columns; column++) {
      const x = warp((column / columns) * 2 - 1, 220);
      const y = groundHeight(x, z);
      positions.push(x, y, z);
      const slope = Math.min(1, Math.abs(groundHeight(x + 0.5, z) - y) * 1.6 + Math.abs(groundHeight(x, z + 0.5) - y) * 1.6);
      const onHill = THREE.MathUtils.smoothstep(hillHeight(x, z), -16, -9);
      const m = THREE.MathUtils.smoothstep(fbm2(x * 0.25, z * 0.25), 0.38, 0.68) * (1 - slope * 0.7);
      color.copy(rock).lerp(dirt, fbm2(x * 0.5 + 9, z * 0.5) * 0.6).lerp(moss, m * 0.85);
      color.lerp(valley, 1 - onHill);
      color.multiplyScalar(0.8 + noise2(x * 2.3, z * 2.3) * 0.35);
      colors.push(color.r, color.g, color.b);
      if (row < rows && column < columns) {
        const a = row * (columns + 1) + column;
        const b = a + columns + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.97, metalness: 0 });
  atmosphere.patch(material, 'ygg-terrain', {
    uniforms: { uRim: { value: 1.6 }, uMossColor: { value: new THREE.Color('#41532a') } },
    fragmentPars: 'uniform float uRim; uniform vec3 uMossColor;',
    afterColor: `
      float tm = smoothstep(0.55, 0.95, vAtmoNormal.y) * smoothstep(0.4, 0.7, yFbm(vAtmoWorld.xz * 0.7));
      diffuseColor.rgb = mix(diffuseColor.rgb, uMossColor, tm * 0.6);
      diffuseColor.rgb *= 0.8 + 0.4 * yFbm(vAtmoWorld.xz * 3.0);`,
    beforeOpaque: RIM_GLSL
  });
  return new THREE.Mesh(geometry, material);
}

function createRocks(atmosphere: Atmosphere, low: boolean) {
  const random = createRandom(4242);
  const geometry = new THREE.IcosahedronGeometry(1, low ? 2 : 3);
  const position = geometry.getAttribute('position');
  const v = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i);
    const n = fbm2(v.x * 1.4 + v.z * 0.7 + 3, v.y * 1.4 - v.z * 0.5) - 0.5;
    const facet = Math.round((v.x * 1.7 + v.y * 2.3) * 1.5) / 1.5;
    v.multiplyScalar(1 + n * 0.7 + Math.sin(facet) * 0.08);
    if (v.y < -0.2) v.y = -0.2 + (v.y + 0.2) * 0.4;
    position.setXYZ(i, v.x, v.y, v.z);
  }
  geometry.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({ color: '#d8d4cc', roughness: 0.9, metalness: 0, flatShading: true });
  atmosphere.patch(material, 'ygg-rocks', {
    uniforms: { uRim: { value: 2.2 }, uMossColor: { value: new THREE.Color('#4a5f27') } },
    fragmentPars: 'uniform float uRim; uniform vec3 uMossColor;',
    afterColor: `
      float rm = smoothstep(0.35, 0.9, vAtmoNormal.y) * smoothstep(0.35, 0.6, yFbm(vAtmoWorld.xz * 1.6 + vAtmoWorld.y));
      diffuseColor.rgb *= 0.75 + 0.5 * yFbm(vAtmoWorld.xy * 4.0 + vAtmoWorld.z * 2.0);
      diffuseColor.rgb = mix(diffuseColor.rgb, uMossColor, rm * 0.85);`,
    beforeOpaque: RIM_GLSL
  });
  const count = low ? 260 : 460;
  const rocks = new THREE.InstancedMesh(geometry, material, count);
  const dummy = new THREE.Object3D();
  const palette = ['#5f5a54', '#6b665e', '#504c48', '#77706a', '#5a5850'].map((hex) => new THREE.Color(hex));
  for (let i = 0; i < count; i++) {
    const angle = random() * Math.PI * 2;
    const near = i < count * 0.25;
    const r = near ? 1.2 + random() * 4 : 2 + Math.pow(random(), 1.3) * 20;
    const x = Math.cos(angle) * r * (Math.cos(angle) < 0 ? 1.6 : 1.3);
    const z = Math.min(6, Math.sin(angle) * r * 0.6);
    const size = (0.2 + Math.pow(random(), 2.4) * 1.3) * (near ? 1.3 : 1) * (1 + r * 0.02);
    dummy.position.set(x, groundHeight(x, z) - size * 0.3, z);
    dummy.rotation.set(random() * 0.5, random() * Math.PI * 2, random() * 0.5);
    dummy.scale.set(size * (0.9 + random() * 0.7), size * (0.55 + random() * 0.4), size * (0.9 + random() * 0.6));
    dummy.updateMatrix();
    rocks.setMatrixAt(i, dummy.matrix);
    rocks.setColorAt(i, palette[Math.floor(random() * palette.length)]);
  }
  return rocks;
}

function createGrass(atmosphere: Atmosphere, low: boolean) {
  const random = createRandom(99);
  const blade = new THREE.BufferGeometry();
  blade.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, -0.32, 0.5, 0, 0.32, 0.5, 0, 0, 1, 0], 3));
  blade.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
  const count = low ? 4000 : 11000;
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.index = blade.index;
  geometry.setAttribute('position', blade.getAttribute('position'));
  const offsets = new Float32Array(count * 3);
  const params = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const angle = random() * Math.PI * 2;
    const r = Math.pow(random(), 0.8) * 22;
    const x = Math.cos(angle) * r * 1.5;
    const z = Math.min(7, Math.sin(angle) * r * 0.7);
    offsets.set([x, groundHeight(x, z) - 0.05, z], i * 3);
    params.set([0.3 + random() * 0.65, 0.05 + random() * 0.06, random() * Math.PI * 2, random() * 2 - 1], i * 4);
  }
  geometry.setAttribute('iPos', new THREE.InstancedBufferAttribute(offsets, 3));
  geometry.setAttribute('iParam', new THREE.InstancedBufferAttribute(params, 4));
  geometry.instanceCount = count;
  const material = new THREE.ShaderMaterial({
    uniforms: { ...atmosphere.uniforms, uWind: { value: 1 }, uBase: { value: new THREE.Color('#141a0c') }, uTip: { value: new THREE.Color('#4a5a20') } },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uWind;
      attribute vec3 iPos;
      attribute vec4 iParam;
      varying vec3 vWorld;
      varying float vH;
      void main() {
        float h = position.y;
        float c = cos(iParam.z);
        float s = sin(iParam.z);
        vec3 p = vec3(position.x * iParam.y * c, h * iParam.x, position.x * iParam.y * s);
        float sway = (sin(uTime * 1.7 + iPos.x * 0.6 + iPos.z * 0.4) * 0.6 + sin(uTime * 2.9 + iPos.x * 1.3) * 0.25) * uWind * 0.16;
        p.x += (sway + iParam.w * 0.2) * h * h * iParam.x;
        vec3 world = iPos + p;
        vWorld = world;
        vH = h;
        gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uBase;
      uniform vec3 uTip;
      varying vec3 vWorld;
      varying float vH;
      ${ATMOSPHERE_GLSL}
      void main() {
        vec3 col = mix(uBase, uTip, vH) * (0.55 + 0.25 * vH);
        vec3 viewDir = normalize(vWorld - cameraPosition);
        col += uTip * uSunColor * pow(clamp(dot(viewDir, uSunDir), 0.0, 1.0), 3.0) * vH * vH * 1.1;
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

function createForest(atmosphere: Atmosphere, low: boolean) {
  const random = createRandom(1234);
  const geometry = new THREE.IcosahedronGeometry(1, 1);
  const material = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, metalness: 0, flatShading: true });
  atmosphere.patch(material, 'ygg-forest', {
    uniforms: { uRim: { value: 1.2 } },
    fragmentPars: 'uniform float uRim;',
    afterColor: 'diffuseColor.rgb *= 0.7 + 0.5 * yFbm(vAtmoWorld.xy * 0.9 + vAtmoWorld.z);',
    beforeOpaque: RIM_GLSL
  });
  const blobs: THREE.Matrix4[] = [];
  const tints: THREE.Color[] = [];
  const dummy = new THREE.Object3D();
  const addTree = (x: number, z: number, scale: number, darkness: number) => {
    const ground = groundHeight(x, z);
    const pieces = 6 + Math.floor(random() * 5);
    const height = (3 + random() * 4) * scale;
    const spread = (1.6 + random() * 1.2) * scale;
    for (let i = 0; i < pieces; i++) {
      const t = i / pieces;
      const radius = (1.3 - t * 0.6 + random() * 0.4) * scale;
      dummy.position.set(
        x + (random() - 0.5) * spread * 2 * (1 - t * 0.5),
        ground + height * (0.35 + t * 0.75) + (random() - 0.5) * scale,
        z + (random() - 0.5) * spread * 1.5
      );
      dummy.rotation.set(random() * 3, random() * 3, random() * 3);
      dummy.scale.set(radius, radius * (1 + random() * 0.5), radius);
      dummy.updateMatrix();
      blobs.push(dummy.matrix.clone());
      tints.push(new THREE.Color().setHSL(0.22 + random() * 0.08, 0.3, darkness * (0.55 + random() * 0.45)));
    }
  };
  const treeCount = low ? 140 : 260;
  for (let i = 0; i < treeCount; i++) {
    const x = -240 + random() * 480;
    const z = -28 - Math.pow(random(), 0.8) * 160;
    if (Math.abs(x) < 18 && z > -45) continue;
    if (((x - LAKE.x) / (LAKE.rx + 12)) ** 2 + ((z - LAKE.z) / (LAKE.rz + 10)) ** 2 < 1) continue;
    addTree(x, z, 0.9 + random() * 0.8, 0.08);
  }
  // Dark foreground bushes framing the bottom corners.
  for (let i = 0; i < (low ? 10 : 18); i++) {
    const left = i % 3 !== 0;
    const x = left ? -24 - random() * 22 : 20 + random() * 20;
    const z = 8 + random() * 16;
    addTree(x, z, 1.3 + random() * 0.6, 0.05);
  }
  const forest = new THREE.InstancedMesh(geometry, material, blobs.length);
  blobs.forEach((matrix, i) => {
    forest.setMatrixAt(i, matrix);
    forest.setColorAt(i, tints[i]);
  });
  return forest;
}

interface RidgeLayer {
  z: number;
  height: (x: number) => number;
  base: string;
  haze: number;
  rim: number;
}

function createMountains(atmosphere: Atmosphere) {
  const group = new THREE.Group();
  const layers: RidgeLayer[] = [
    {
      z: -470,
      height: (x) => -10 + 16 * ridge1(x * 0.006, 1) + THREE.MathUtils.smoothstep(x, 210, 460) * (95 + 80 * ridge1(x * 0.004, 2)) + THREE.MathUtils.smoothstep(-x, 150, 600) * 30 * ridge1(x * 0.005, 3),
      base: '#3b3a47',
      haze: 0.42,
      rim: 0.9
    },
    {
      z: -330,
      height: (x) => -14 + 14 * ridge1(x * 0.009, 4) + THREE.MathUtils.smoothstep(x, 230, 420) * (40 + 40 * ridge1(x * 0.007, 5)) + THREE.MathUtils.smoothstep(-x, 60, 300) * 16 * ridge1(x * 0.01, 6),
      base: '#2c2d37',
      haze: 0.28,
      rim: 1.1
    },
    {
      z: -215,
      height: (x) => -16 + 3 + 10 * ridge1(x * 0.014, 7) * (0.5 + 0.5 * THREE.MathUtils.smoothstep(Math.abs(x - 60), 40, 200)),
      base: '#232822',
      haze: 0.16,
      rim: 1.3
    }
  ];
  for (const layer of layers) {
    const columns = 360;
    const positions: number[] = [];
    const tops: number[] = [];
    const indices: number[] = [];
    for (let i = 0; i <= columns; i++) {
      const x = -900 + (i / columns) * 1800;
      const top = layer.height(x);
      positions.push(x, top, layer.z, x, -60, layer.z);
      tops.push(top, top);
      if (i < columns) {
        const a = i * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('aTop', new THREE.Float32BufferAttribute(tops, 1));
    geometry.setIndex(indices);
    const material = new THREE.ShaderMaterial({
      uniforms: { ...atmosphere.uniforms, uBase: { value: new THREE.Color(layer.base) }, uHaze: { value: layer.haze }, uRimAmt: { value: layer.rim } },
      vertexShader: /* glsl */ `
        attribute float aTop;
        varying float vTop;
        varying vec3 vWorld;
        void main() {
          vTop = aTop;
          vec4 world = modelMatrix * vec4(position, 1.0);
          vWorld = world.xyz;
          gl_Position = projectionMatrix * viewMatrix * world;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uBase;
        uniform float uHaze;
        uniform float uRimAmt;
        varying float vTop;
        varying vec3 vWorld;
        ${ATMOSPHERE_GLSL}
        void main() {
          vec3 dir = normalize(vWorld - cameraPosition);
          float depth = vTop - vWorld.y;
          float strata = yFbm(vec2(vWorld.x * 0.02 + depth * 0.01, vWorld.y * 0.06));
          float gully = yFbm(vec2(vWorld.x * 0.05, vWorld.y * 0.012));
          vec3 col = uBase * (0.7 + 0.45 * strata) * (0.8 + 0.35 * gully);
          float sunAmt = max(dot(dir, uSunDir), 0.0);
          col += uHorizonWarm * uSunColor * exp(-depth * 0.25) * pow(sunAmt, 5.0) * uRimAmt;
          col += uHorizonWarm * 0.25 * pow(sunAmt, 3.0) * smoothstep(-40.0, 30.0, vWorld.y) * strata;
          float low = smoothstep(-2.0, -17.0, vWorld.y);
          col = mix(col, hazeColor(dir), clamp(uHaze + low * 0.6, 0.0, 1.0));
          gl_FragColor = vec4(col, 1.0);
          ${OUTPUT_GLSL}
        }
      `
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  return group;
}

function createFogBanks(atmosphere: Atmosphere, low: boolean) {
  const group = new THREE.Group();
  const banks = [
    { x: 40, y: -11, z: -60, w: 520, h: 22, opacity: 0.55, drift: 0.9 },
    { x: 80, y: -9, z: -140, w: 700, h: 28, opacity: 0.6, drift: 0.6 },
    { x: 120, y: -6, z: -250, w: 900, h: 34, opacity: 0.65, drift: 0.45 },
    { x: 0, y: -10, z: -390, w: 1300, h: 44, opacity: 0.55, drift: 0.3 },
    { x: -40, y: -9, z: 6, w: 70, h: 14, opacity: 0.35, drift: 1.2 },
    { x: 45, y: -10, z: 2, w: 60, h: 12, opacity: 0.3, drift: 1.4 }
  ];
  (low ? banks.slice(0, 4) : banks).forEach((bank, i) => {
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
          float shape = smoothstep(0.3, 0.75, n * 0.75 + n2 * 0.4);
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
        col += uSunColor * pow(max(dot(r, uSunDir), 0.0), 400.0) * 10.0;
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
  group.add(sky, createMountains(atmosphere), createLake(atmosphere), createTerrain(atmosphere, low), createRocks(atmosphere, low), grass.mesh, createForest(atmosphere, low), createFogBanks(atmosphere, low));
  return {
    group,
    grassUniforms: grass.uniforms,
    update(camera: THREE.Camera) {
      sky.position.copy(camera.position);
    }
  };
}
