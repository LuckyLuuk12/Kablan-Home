import * as THREE from 'three';
import { ATMOSPHERE_GLSL, OUTPUT_GLSL, RIM_GLSL, type Atmosphere } from './atmosphere';
import type { GeneratedTree, TreeBranch, V3 } from './generateTree';
import { createRandom } from './random';
import { TERRAIN_RADIUS, forestTrees, groundHeight, hillScatter, slopeAt } from './terrain';
import { createBarkTextures, createLeafTexture } from './textures';

export const WIND_GLSL = /* glsl */ `
vec3 windOffset(vec3 p, float flex) {
  float t = uTime;
  float a = sin(t * 0.83 + dot(p, vec3(0.13, 0.07, 0.11)));
  float b = sin(t * 1.31 + dot(p, vec3(-0.09, 0.15, 0.05)) + 1.9);
  float gust = 0.65 + 0.35 * sin(t * 0.21 + p.x * 0.02);
  return vec3(a * 0.8 + b * 0.35, a * b * 0.25, b * 0.5 - a * 0.2) * flex * uWind * gust;
}
`;

const TREE_UNIFORMS_GLSL = /* glsl */ `
uniform float uGrowth;
uniform float uCurl;
uniform float uThick;
uniform float uScale;
uniform float uWind;
uniform float uTime;
`;

export interface TreeUniforms {
  uGrowth: THREE.IUniform<number>;
  uCurl: THREE.IUniform<number>;
  uThick: THREE.IUniform<number>;
  uScale: THREE.IUniform<number>;
  uWind: THREE.IUniform<number>;
}

function radialSegments(branch: TreeBranch, low: boolean) {
  let value: number;
  if (branch.kind === 'trunk') value = 20;
  else if (branch.kind === 'strand') value = 9;
  else if (branch.kind === 'root') value = 10;
  else value = [20, 12, 8, 6, 5][branch.depth] ?? 4;
  return low ? Math.max(3, Math.round(value * 0.65)) : value;
}

function buildBranchGeometry(tree: GeneratedTree, low: boolean) {
  const position: number[] = [];
  const young: number[] = [];
  const normal: number[] = [];
  const prevF: number[] = [];
  const prevY: number[] = [];
  const radius: number[] = [];
  const birth: number[] = [];
  const prevBirth: number[] = [];
  const flex: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const t = new THREE.Vector3();
  const n = new THREE.Vector3();
  const b = new THREE.Vector3();
  const tmp = new THREE.Vector3();

  for (const branch of tree.branches) {
    const rings = branch.rings;
    if (rings.length < 2) continue;
    const m = radialSegments(branch, low);
    const base = position.length / 3;
    const baseRadius = Math.max(0.05, rings[0].radius);
    const repeatU = Math.max(1, Math.round(baseRadius * 4));
    let arc = 0;
    n.set(0, 0, 0);
    for (let i = 0; i < rings.length; i++) {
      const ring = rings[i];
      const prev = rings[Math.max(0, i - 1)];
      const next = rings[Math.min(rings.length - 1, i + 1)];
      t.set(next.final[0] - prev.final[0], next.final[1] - prev.final[1], next.final[2] - prev.final[2]).normalize();
      if (i === 0) {
        tmp.set(Math.abs(t.y) < 0.9 ? 0 : 1, Math.abs(t.y) < 0.9 ? 1 : 0, 0);
        n.crossVectors(t, tmp).normalize();
      } else {
        n.addScaledVector(t, -n.dot(t)).normalize();
        arc += Math.hypot(ring.final[0] - prev.final[0], ring.final[1] - prev.final[1], ring.final[2] - prev.final[2]);
      }
      b.crossVectors(t, n).normalize();
      for (let j = 0; j <= m; j++) {
        const angle = (j / m) * Math.PI * 2;
        const c = Math.cos(angle);
        const s = Math.sin(angle);
        position.push(...ring.final);
        young.push(...ring.young);
        normal.push(n.x * c + b.x * s, n.y * c + b.y * s, n.z * c + b.z * s);
        prevF.push(...prev.final);
        prevY.push(...prev.young);
        radius.push(ring.radius);
        birth.push(ring.birth);
        prevBirth.push(prev.birth);
        flex.push(ring.flex);
        uv.push((j / m) * repeatU, (arc / (Math.PI * 2 * baseRadius)) * repeatU);
      }
    }
    for (let i = 0; i < rings.length - 1; i++) {
      for (let j = 0; j < m; j++) {
        const a = base + i * (m + 1) + j;
        const c = a + m + 1;
        index.push(a, a + 1, c, c, a + 1, c + 1);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('aYoung', new THREE.Float32BufferAttribute(young, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute('aPrevF', new THREE.Float32BufferAttribute(prevF, 3));
  geometry.setAttribute('aPrevY', new THREE.Float32BufferAttribute(prevY, 3));
  geometry.setAttribute('aRad', new THREE.Float32BufferAttribute(radius, 1));
  geometry.setAttribute('aBirth', new THREE.Float32BufferAttribute(birth, 1));
  geometry.setAttribute('aPrevBirth', new THREE.Float32BufferAttribute(prevBirth, 1));
  geometry.setAttribute('aFlex', new THREE.Float32BufferAttribute(flex, 1));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  return geometry;
}

function buildLeafGeometry(tree: GeneratedTree) {
  const plane = new THREE.PlaneGeometry(1, 1);
  plane.translate(0, 0.42, 0);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.index = plane.index;
  geometry.setAttribute('position', plane.getAttribute('position'));
  geometry.setAttribute('uv', plane.getAttribute('uv'));
  const count = tree.leaves.length;
  const young = new Float32Array(count * 3);
  const final = new Float32Array(count * 3);
  const offset = new Float32Array(count * 3);
  const normal = new Float32Array(count * 3);
  const data = new Float32Array(count * 4);
  const misc = new Float32Array(count * 2);
  tree.leaves.forEach((leaf, i) => {
    young.set(leaf.young, i * 3);
    final.set(leaf.final, i * 3);
    offset.set(leaf.offset, i * 3);
    normal.set(leaf.normal, i * 3);
    data.set([leaf.birth, leaf.death, leaf.size, leaf.tint], i * 4);
    misc.set([leaf.angle, leaf.flex], i * 2);
  });
  geometry.setAttribute('iYoung', new THREE.InstancedBufferAttribute(young, 3));
  geometry.setAttribute('iFinal', new THREE.InstancedBufferAttribute(final, 3));
  geometry.setAttribute('iOffset', new THREE.InstancedBufferAttribute(offset, 3));
  geometry.setAttribute('iNormal', new THREE.InstancedBufferAttribute(normal, 3));
  geometry.setAttribute('iData', new THREE.InstancedBufferAttribute(data, 4));
  geometry.setAttribute('iMisc', new THREE.InstancedBufferAttribute(misc, 2));
  geometry.instanceCount = count;
  return geometry;
}

/** Sprigs scattered along the top and side edges of the screen, in NDC + depth. */
function buildFrameGeometry(count: number) {
  const random = createRandom(2024);
  const leaves: GeneratedTree['leaves'] = [];
  for (let i = 0; i < count; i++) {
    const band = random();
    let x: number;
    let y: number;
    if (band < 0.5) {
      x = -1.25 + random() * 2.5;
      y = 0.62 + random() * 0.55;
    } else if (band < 0.75) {
      x = -1.3 + random() * 0.5;
      y = -0.7 + random() * 1.7;
    } else {
      x = 0.8 + random() * 0.5;
      y = -0.7 + random() * 1.7;
    }
    const depth = 1.6 + random() * 3.2;
    leaves.push({
      young: [x, y, depth],
      final: [x, y, depth],
      offset: [0, 0, 0],
      normal: [0, 0, 1],
      birth: -10,
      death: 10,
      size: (0.9 + random() * 1.1) * (depth / 3),
      tint: random() * 0.6,
      angle: random() * Math.PI * 2,
      flex: 0
    });
  }
  return buildLeafGeometry({ seed: 0, branches: [], leaves, canopyCenter: [0, 0, 0] });
}

/** Small leafy bushes on the hill: clusters of leaf cards around a low dome. */
function buildShrubGeometry(count: number) {
  const random = createRandom(777);
  const leaves: GeneratedTree['leaves'] = [];
  for (let i = 0; i < count; i++) {
    const { x, z } = hillScatter(random, 0.04 + Math.pow(random(), 1.1) * 0.96, 28);
    if (slopeAt(x, z) > 0.8) continue; // shrubs grow on ledges, not cliff faces
    const ground = groundHeight(x, z);
    const radius = 0.35 + random() * 0.7;
    const cards = 7 + Math.floor(random() * 8);
    const tint = random() * 0.45;
    for (let c = 0; c < cards; c++) {
      const a = random() * Math.PI * 2;
      const up = random();
      const dir: V3 = [Math.cos(a) * (1 - up * 0.6), 0.35 + up * 0.8, Math.sin(a) * (1 - up * 0.6)];
      const len = Math.hypot(dir[0], dir[1], dir[2]);
      const n: V3 = [dir[0] / len, dir[1] / len, dir[2] / len];
      leaves.push({
        young: [x, ground, z],
        final: [x, ground, z],
        offset: [n[0] * radius, n[1] * radius * 0.8, n[2] * radius],
        normal: n,
        birth: -10,
        death: 10,
        size: 0.45 + random() * 0.45,
        tint: Math.min(1, tint + random() * 0.25),
        angle: random() * Math.PI * 2,
        flex: 0.12
      });
    }
  }
  return buildLeafGeometry({ seed: 0, branches: [], leaves, canopyCenter: [0, 0, 0] });
}

/**
 * Background woodland made of the same leaf cards as the tree, grouped into
 * several puffs per crown, so it reads as soft, leafy silhouettes in the haze.
 */
function buildForestGeometry(low: boolean) {
  const random = createRandom(4321);
  const leaves: GeneratedTree['leaves'] = [];
  for (const tree of forestTrees(low, TERRAIN_RADIUS)) {
    const s = tree.scale;
    // Rounded dome crowns that start right at the ground and overlap their
    // neighbours: a closed canopy with no trunks showing.
    const crownY = tree.ground + (0.7 + random() * 0.5) * s;
    const puffs = 2 + Math.floor(random() * 2);
    for (let p = 0; p < puffs; p++) {
      const px = tree.x + (random() - 0.5) * 2.4 * s;
      const pz = tree.z + (random() - 0.5) * 2.0 * s;
      const py = crownY + (random() - 0.3) * 0.9 * s;
      const radius = (1.8 + random() * 0.8) * s;
      const cards = low ? 7 : 11;
      for (let c = 0; c < cards; c++) {
        const a = random() * Math.PI * 2;
        const y = random() * 1.15 - 0.15; // mostly the upper half: domes, not columns
        const ring = Math.sqrt(Math.max(0, 1 - y * y));
        const n: V3 = [Math.cos(a) * ring, y, Math.sin(a) * ring];
        const len = Math.hypot(n[0], n[1], n[2]) || 1;
        const normal: V3 = [n[0] / len, n[1] / len, n[2] / len];
        leaves.push({
          young: [px, py, pz],
          final: [px, py, pz],
          offset: [normal[0] * radius, normal[1] * radius * 0.7, normal[2] * radius],
          normal,
          birth: -10,
          death: 10,
          size: (2.0 + random() * 1.0) * s,
          tint: tree.shade * (0.1 + random() * 0.4),
          angle: random() * Math.PI * 2,
          flex: 0.008
        });
      }
    }
  }
  return buildLeafGeometry({ seed: 0, branches: [], leaves, canopyCenter: [0, 0, 0] });
}

export function createTreeMeshes(tree: GeneratedTree, atmosphere: Atmosphere, low: boolean) {
  const uniforms: TreeUniforms = {
    uGrowth: { value: 0 },
    uCurl: { value: 0 },
    uThick: { value: 0.4 },
    uScale: { value: 0.5 },
    uWind: { value: 1 }
  };
  const group = new THREE.Group();

  const barkTextures = createBarkTextures(low);
  const barkTexture = barkTextures.map;
  const bark = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#b3a08b'),
    map: barkTexture,
    normalMap: barkTextures.normalMap,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughness: 0.93,
    // Thick, sharply curving limbs can pinch inside-out up close (roots view);
    // rendering both sides keeps them solid instead of showing see-through gaps.
    side: THREE.DoubleSide,
    metalness: 0
  });
  atmosphere.patch(bark, 'ygg-bark', {
    uniforms: { ...uniforms, uMossColor: { value: new THREE.Color('#4c6427') }, uRim: { value: 3.2 } },
    vertexPars: `${TREE_UNIFORMS_GLSL}
      ${WIND_GLSL}
      attribute vec3 aYoung;
      attribute vec3 aPrevF;
      attribute vec3 aPrevY;
      attribute float aRad;
      attribute float aBirth;
      attribute float aPrevBirth;
      attribute float aFlex;
      varying float vBarkR;`,
    vertexBegin: `
      float bornT = clamp((uGrowth - aPrevBirth) / max(aBirth - aPrevBirth, 1e-5), 0.0, 1.0);
      vec3 centerF = mix(aPrevF, position, bornT);
      vec3 centerY = mix(aPrevY, aYoung, bornT);
      vec3 center = mix(centerY, centerF, uCurl);
      float taper = clamp((uGrowth - aBirth) / 0.03, 0.0, 1.0);
      float rad = aRad * uThick * taper;
      center += windOffset(position, aFlex);
      vec3 transformed = (center + objectNormal * rad) * uScale;
      vBarkR = aRad * uThick;`,
    fragmentPars: `uniform vec3 uMossColor; uniform float uRim; varying float vBarkR;`,
    afterColor: `
      float mossMask = smoothstep(0.3, 0.85, vAtmoNormal.y) * smoothstep(0.08, 0.45, vBarkR)
        * smoothstep(0.35, 0.65, yFbm(vAtmoWorld.xz * 1.1 + vAtmoWorld.y * 0.6));
      diffuseColor.rgb = mix(diffuseColor.rgb, uMossColor, mossMask * 0.8);
      diffuseColor.rgb *= mix(0.5, 1.0, smoothstep(-0.6, 2.4, vAtmoWorld.y));`,
    beforeOpaque: `${RIM_GLSL}
      outgoingLight += diffuseColor.rgb * uSunColor * 0.5 * clamp(dot(vAtmoNormal, uSunDir) + 0.15, 0.0, 1.0);
      outgoingLight += uSunColor * 0.035 * pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0) * clamp(dot(vAtmoNormal, uSunDir) + 0.2, 0.0, 1.0);`
  });
  const branchMesh = new THREE.Mesh(buildBranchGeometry(tree, low), bark);
  branchMesh.frustumCulled = false;
  group.add(branchMesh);

  const leafTexture = createLeafTexture(low);
  const frameUniforms = {
    /** 0..1: how far the close-up canopy frame (projects page) has slid into view. */
    uFrame: { value: 0 },
    uCamMatrix: { value: new THREE.Matrix4() }
  };
  const makeLeafMaterial = (variant: 'tree' | 'frame' | 'static') =>
    new THREE.ShaderMaterial({
      defines: variant === 'frame' ? { FRAME_FOLIAGE: '' } : variant === 'static' ? { STATIC_FOLIAGE: '' } : {},
      uniforms: {
        ...atmosphere.uniforms,
        ...uniforms,
        ...frameUniforms,
        uMap: { value: leafTexture },
        uLeafDark: { value: new THREE.Color('#25350f') },
        uLeafLight: { value: new THREE.Color('#516b1f') },
        uLeafFresh: { value: new THREE.Color('#7f9c30') },
        uTrans: { value: new THREE.Color('#e2ea6a') },
        uAmbTop: { value: new THREE.Color('#7d8ea6') },
        uAmbBottom: { value: new THREE.Color('#2a2a22') }
      },
      vertexShader: /* glsl */ `
        ${TREE_UNIFORMS_GLSL}
        ${WIND_GLSL}
        uniform float uFrame;
        uniform mat4 uCamMatrix;
        attribute vec3 iYoung;
        attribute vec3 iFinal;
        attribute vec3 iOffset;
        attribute vec3 iNormal;
        attribute vec4 iData;
        attribute vec2 iMisc;
        varying vec2 vUv;
        varying vec3 vNormalW;
        varying vec3 vWorld;
        varying float vTint;
        varying float vFresh;
        void main() {
          float flutter = sin(uTime * 2.1 + iMisc.x * 13.0) * 0.12 * uWind * clamp(iMisc.y * 6.0, 0.0, 1.0);
          float angle = iMisc.x + flutter;
          float c = cos(angle);
          float s = sin(angle);
          vec2 corner = vec2(position.x * c - position.y * s, position.x * s + position.y * c);
        #ifdef FRAME_FOLIAGE
          // Close-up sprigs pinned to the screen edges: iFinal = (ndc x, ndc y, depth).
          float k = uFrame;
          float depth = iFinal.z;
          vec2 ndc = iFinal.xy * mix(1.7, 1.0, uFrame);
          vec3 viewPos = vec3(ndc * depth / vec2(projectionMatrix[0][0], projectionMatrix[1][1]), -depth);
          viewPos.xy += vec2(sin(uTime * 0.9 + iMisc.x * 7.0), cos(uTime * 0.7 + iMisc.x * 5.0)) * 0.035 * depth * uWind;
          vec4 mv = vec4(viewPos, 1.0);
          float size = iData.z * k;
          vWorld = (uCamMatrix * mv).xyz;
          vNormalW = normalize(cameraPosition - vWorld);
          vFresh = 0.0;
        #elif defined(STATIC_FOLIAGE)
          vec3 center = iFinal + iOffset + windOffset(iFinal, iMisc.y);
          float k = smoothstep(1.2, 3.2, distance(center, cameraPosition));
          vec4 mv = viewMatrix * vec4(center, 1.0);
          float size = iData.z * k;
          vWorld = center;
          vNormalW = iNormal;
          vFresh = 0.0;
        #else
          float appear = smoothstep(iData.x, iData.x + 0.04, uGrowth);
          float vanish = 1.0 - smoothstep(iData.y, iData.y + 0.07, uGrowth);
          vec3 anchor = mix(iYoung, iFinal, uCurl) + windOffset(iFinal, iMisc.y);
          vec3 center = (anchor + iOffset * (0.45 + 0.55 * appear)) * uScale;
          // Leaves right next to the camera (canopy view) would fill the screen: fade them out.
          float k = appear * vanish * smoothstep(1.2, 3.2, distance(center, cameraPosition));
          vec4 mv = viewMatrix * vec4(center, 1.0);
          float size = iData.z * k * uScale;
          vWorld = center;
          vNormalW = iNormal;
          vFresh = 1.0 - smoothstep(0.0, 0.45, uGrowth - iData.x);
        #endif
          mv.xy += corner * size;
          // Tilt each card in depth so overlapping cards intersect cleanly
          // instead of flickering as parallel planes when the wind moves them.
          vec2 tilt = vec2(cos(iMisc.x * 3.7), sin(iMisc.x * 5.3)) * 0.75;
          mv.z += dot(corner, tilt) * size;
          // Pick one of the four sprig variants in the 2x2 atlas, stable per card.
          float cell = floor(fract(iMisc.x * 3.183 + iData.w * 1.7) * 4.0);
          vUv = (uv + vec2(mod(cell, 2.0), 1.0 - floor(cell / 2.0))) * 0.5;
          vTint = iData.w;
          gl_Position = projectionMatrix * mv;
          if (k <= 0.001) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform vec3 uLeafDark;
        uniform vec3 uLeafLight;
        uniform vec3 uLeafFresh;
        uniform vec3 uTrans;
        uniform vec3 uAmbTop;
        uniform vec3 uAmbBottom;
        varying vec2 vUv;
        varying vec3 vNormalW;
        varying vec3 vWorld;
        varying float vTint;
        varying float vFresh;
        ${ATMOSPHERE_GLSL}
        void main() {
          vec4 tex = texture2D(uMap, vUv);
          // Sharpened alpha + alpha-to-coverage gives crisp, antialiased leaf edges.
          float alpha = clamp((tex.a - 0.5) / max(fwidth(tex.a), 1e-4) + 0.5, 0.0, 1.0);
          if (alpha < 0.02) discard;
          vec3 N = normalize(vNormalW);
          vec3 base = mix(uLeafDark, uLeafLight, vTint);
          base = mix(base, uLeafFresh, vFresh * 0.55);
          base *= tex.rgb;
          float ndl = dot(N, uSunDir);
          vec3 ambient = mix(uAmbBottom, uAmbTop, N.y * 0.5 + 0.5);
          vec3 viewDir = normalize(vWorld - cameraPosition);
          float back = pow(clamp(dot(viewDir, uSunDir), 0.0, 1.0), 3.0);
          float rim = 1.0 - abs(dot(N, -viewDir));
          float sunSide = smoothstep(-0.4, 0.7, ndl);
          float through = back * (0.3 + 0.7 * max(rim * rim, sunSide)) * (0.65 + 0.35 * tex.g);
          vec3 col = base * (ambient * 0.72 + uSunColor * max(ndl, 0.0) * 0.7);
        #ifdef FRAME_FOLIAGE
          // Near silhouettes: mostly dark, with sunlight glowing through the leaf edges.
          col = base * ambient * 0.35 + base * uTrans * uSunColor * (0.15 + 0.85 * back) * (0.25 + 0.5 * tex.g) * 1.6;
        #else
          col += base * uTrans * uSunColor * through * 2.7;
          col = applyAtmosphere(col, vWorld);
        #endif
          gl_FragColor = vec4(col, alpha);
          ${OUTPUT_GLSL}
        }
      `,
      side: THREE.DoubleSide,
      alphaToCoverage: true
    });
  const leafMaterial = makeLeafMaterial('tree');
  const leafMesh = new THREE.Mesh(buildLeafGeometry(tree), leafMaterial);
  leafMesh.frustumCulled = false;
  group.add(leafMesh);

  // Close-up foliage around the screen edges, only shown in the canopy view.
  const frameMesh = new THREE.Mesh(buildFrameGeometry(low ? 46 : 80), makeLeafMaterial('frame'));
  frameMesh.frustumCulled = false;
  frameMesh.renderOrder = 5;
  frameMesh.visible = false;
  group.add(frameMesh);

  // Low shrubs scattered over the hill, between the rocks and grass.
  const shrubMesh = new THREE.Mesh(buildShrubGeometry(low ? 110 : 220), makeLeafMaterial('static'));
  shrubMesh.frustumCulled = false;
  group.add(shrubMesh);

  // Background woodland: darker, less translucent foliage than the tree itself.
  const forestMaterial = makeLeafMaterial('static');
  forestMaterial.uniforms.uLeafDark.value.set('#10160c');
  forestMaterial.uniforms.uLeafLight.value.set('#25301a');
  forestMaterial.uniforms.uTrans.value.set('#40482a');
  const forestMesh = new THREE.Mesh(buildForestGeometry(low), forestMaterial);
  forestMesh.frustumCulled = false;
  group.add(forestMesh);

  /** World-space position of a leaf at the current growth state (used as bird perches). */
  function leafPosition(i: number, target: THREE.Vector3) {
    const leaf = tree.leaves[i];
    const curl = uniforms.uCurl.value;
    const mix = (a: V3, b: V3, k: number) => a[k] + (b[k] - a[k]) * curl;
    return target
      .set(mix(leaf.young, leaf.final, 0) + leaf.offset[0], mix(leaf.young, leaf.final, 1) + leaf.offset[1], mix(leaf.young, leaf.final, 2) + leaf.offset[2])
      .multiplyScalar(uniforms.uScale.value);
  }

  return { group, uniforms, frameUniforms, frameMesh, leafPosition, textures: [barkTexture, barkTextures.normalMap, leafTexture] };
}
