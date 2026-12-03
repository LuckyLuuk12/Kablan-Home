import * as THREE from 'three';

export const NOISE_GLSL = /* glsl */ `
float yHash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float yNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(yHash12(i), yHash12(i + vec2(1.0, 0.0)), u.x), mix(yHash12(i + vec2(0.0, 1.0)), yHash12(i + vec2(1.0, 1.0)), u.x), u.y);
}
float yFbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 r = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 5; i++) {
    v += a * yNoise(p);
    p = r * p * 2.03 + 17.1;
    a *= 0.5;
  }
  return v;
}
`;

/** Sky, haze and fog shared by every material so the scene reads as one atmosphere. */
export const ATMOSPHERE_GLSL = /* glsl */ `
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uZenith;
uniform vec3 uSkyMid;
uniform vec3 uHorizon;
uniform vec3 uHorizonWarm;
uniform vec3 uDusk;
uniform vec3 uGround;
uniform float uTime;
uniform float uFogDensity;
uniform float uMistHeight;
uniform float uCloudCover;
uniform vec2 uSkySeed;
${NOISE_GLSL}

/** 0..1: how far a direction looks into the storm front on the left of the home view. */
float stormAmount(vec3 dir) {
  vec2 flat_ = normalize(dir.xz + vec2(1e-5));
  // Left (-x) of the view towards the sunset, fading out behind the viewer.
  return smoothstep(-0.05, 0.42, -flat_.x) * smoothstep(0.55, -0.2, flat_.y);
}

vec3 hazeColor(vec3 dir) {
  float h = dir.y;
  float sunAmt = max(dot(dir, uSunDir), 0.0);
  vec3 col = mix(uHorizon, uSkyMid, smoothstep(-0.02, 0.22, h));
  col = mix(col, uZenith, smoothstep(0.18, 0.75, h));
  col = mix(col, uGround, smoothstep(0.0, -0.25, h) * 0.6);
  float band = exp(-max(h - uSunDir.y, 0.0) * 7.0);
  col = mix(col, uDusk, clamp(pow(sunAmt, 6.0) * 0.7 * (0.4 + 0.6 * band), 0.0, 1.0));
  col = mix(col, uHorizonWarm, clamp(pow(sunAmt, 48.0) * band, 0.0, 1.0) * 0.8);
  // Low sun seen through haze: a soft glow plus a thin horizontal band of light along the horizon.
  float horizontalSun = pow(max(dot(normalize(dir.xz + vec2(1e-5)), normalize(uSunDir.xz)), 0.0), 18.0);
  col += uHorizonWarm * uSunColor * horizontalSun * exp(-abs(h - uSunDir.y) * 55.0) * 0.55;
  col += uSunColor * (pow(sunAmt, 260.0) * 0.22 + pow(sunAmt, 1600.0) * 1.2);
  // Storm side: the light drains out of the sky and haze.
  col *= 1.0 - stormAmount(dir) * 0.42 * (0.5 + 0.5 * smoothstep(-0.05, 0.25, h));
  return col;
}

/** Long, thin stratus streaks hugging the horizon; they veil the low sun. 0..1 */
float horizonClouds(vec3 dir) {
  float h = dir.y;
  float band = smoothstep(-0.015, 0.02, h) * (1.0 - smoothstep(0.05, 0.16, h));
  if (band <= 0.0) return 0.0;
  // Sample on the horizon circle (no angle wrap-around, so no seam behind the viewer).
  vec2 around = normalize(dir.xz + vec2(1e-5));
  float drift = uTime * 0.004;
  vec2 c = vec2(around.x * cos(drift) - around.y * sin(drift), around.x * sin(drift) + around.y * cos(drift));
  float streak = yFbm(c * 5.0 + vec2(0.0, h * 85.0) + uSkySeed);
  float detail = yFbm(c * 18.0 + vec2(h * 160.0, 0.0) - uSkySeed);
  return smoothstep(0.38, 0.72, streak * 0.8 + detail * 0.3) * band;
}

vec3 skyColor(vec3 dir) {
  vec3 col = hazeColor(dir);
  float sunDot = dot(dir, uSunDir);
  float sunAmt = max(sunDot, 0.0);
  col += uSunColor * smoothstep(0.99993, 0.99997, sunDot) * 3.5;
  // Horizon stratus in front of the sun: dark-violet bodies with warm, backlit edges.
  float stratus = horizonClouds(dir) * uCloudCover;
  vec3 stratusCol = mix(uDusk * 0.75, uHorizonWarm * 0.9 + uSunColor * 0.25, pow(sunAmt, 9.0));
  col = mix(col, stratusCol, clamp(stratus, 0.0, 1.0) * 0.88);
  if (dir.y > -0.03) {
    vec2 uv = dir.xz / (dir.y + 0.11);
    uv *= vec2(0.55, 1.5);
    // Seed-based cloud layout; two layers drift at different speeds so shapes slowly form and dissolve.
    float n = yFbm(uv * 0.9 + uSkySeed + vec2(uTime * 0.012, 0.0));
    float n2 = yFbm(uv * 2.7 - uSkySeed * 1.7 - vec2(uTime * 0.02, uTime * 0.004));
    // Heavy, layered overcast like the reference: most of the sky carries some cloud.
    float density = smoothstep(0.34, 0.78, n * 0.78 + n2 * 0.34) * uCloudCover;
    density *= smoothstep(0.02, 0.1, dir.y) * (1.0 - smoothstep(0.6, 0.98, dir.y) * 0.4);
    vec3 dark = mix(uSkyMid, uZenith, 0.4) * 0.85;
    vec3 lit = mix(uDusk * 1.3, mix(uHorizonWarm, uSunColor, pow(sunAmt, 60.0)), pow(sunAmt, 20.0));
    vec3 cloud = mix(dark, lit, clamp(pow(sunAmt, 8.0) * 1.2, 0.0, 1.0) * (0.55 + 0.45 * n2));
    cloud += uSunColor * pow(sunAmt, 90.0) * (1.0 - density) * 0.6;
    col = mix(col, cloud, clamp(density * 0.85, 0.0, 0.92));
    // Storm front on the left: a thick, dark, churning deck with heavy undersides.
    float storm = stormAmount(dir) * smoothstep(-0.02, 0.06, dir.y);
    if (storm > 0.0) {
      float s1 = yFbm(uv * 0.6 - uSkySeed * 0.5 + vec2(uTime * 0.018, uTime * 0.003));
      float s2 = yFbm(uv * 1.9 + uSkySeed + vec2(-uTime * 0.026, 0.0));
      float thick = smoothstep(0.3, 0.7, s1 * 0.75 + s2 * 0.4);
      // Dark bodies with paler, churning gaps between them.
      vec3 gap = mix(uSkyMid, uDusk, 0.35) * 0.72;
      vec3 body = uZenith * (0.32 + 0.18 * s2);
      vec3 stormCol = mix(gap, body, thick);
      col = mix(col, stormCol, clamp(storm * (0.5 + 0.45 * thick), 0.0, 0.95));
    }
  }
  return col;
}

vec3 applyAtmosphere(vec3 col, vec3 wp) {
  vec3 d = wp - cameraPosition;
  float dist = length(d);
  vec3 dir = d / max(dist, 1e-3);
  float f = 1.0 - exp(-pow(dist * uFogDensity, 1.3));
  float mist = exp(-max(wp.y - uMistHeight, 0.0) * 0.13) * (1.0 - exp(-dist * 0.012));
  f = clamp(f + (1.0 - f) * mist * 0.9, 0.0, 1.0);
  return mix(col, hazeColor(dir), f);
}
`;

export const OUTPUT_GLSL = /* glsl */ `
#include <tonemapping_fragment>
#include <colorspace_fragment>
`;

export interface PatchHooks {
  uniforms?: Record<string, THREE.IUniform>;
  vertexPars?: string;
  vertexBegin?: string;
  fragmentPars?: string;
  afterColor?: string;
  /** Runs after the normal is known (view space `normal`), e.g. for procedural bump detail. */
  afterNormal?: string;
  beforeOpaque?: string;
}

export type Atmosphere = ReturnType<typeof createAtmosphere>;

export function createAtmosphere(seed = 0) {
  const color = (hex: string) => new THREE.Color(hex);
  const sunDir = new THREE.Vector3(0.34, 0.002, -0.94).normalize();
  const uniforms = {
    uSunDir: { value: sunDir },
    uSunColor: { value: color('#ffd49a') },
    uZenith: { value: color('#161c24') },
    uSkyMid: { value: color('#272c36') },
    uHorizon: { value: color('#4f4c56') },
    uHorizonWarm: { value: color('#e09a62') },
    uDusk: { value: color('#6a5960') },
    uGround: { value: color('#22262c') },
    uTime: { value: 0 },
    uFogDensity: { value: 1 / 220 },
    uMistHeight: { value: -11 },
    uCloudCover: { value: 1 },
    uSkySeed: { value: new THREE.Vector2() }
  };

  /** Injects shared fog, moss/rim hooks and custom vertex code into a built-in material. */
  function patch(material: THREE.Material, key: string, hooks: PatchHooks = {}) {
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms, hooks.uniforms ?? {});
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\nvarying vec3 vAtmoWorld;\nvarying vec3 vAtmoNormal;\n${hooks.vertexPars ?? ''}`)
        .replace('#include <begin_vertex>', hooks.vertexBegin ?? '#include <begin_vertex>')
        .replace(
          '#include <project_vertex>',
          `#include <project_vertex>
          vec4 atmoW = vec4(transformed, 1.0);
          vec3 atmoN = objectNormal;
          #ifdef USE_INSTANCING
            atmoW = instanceMatrix * atmoW;
            atmoN = mat3(instanceMatrix) * atmoN;
          #endif
          vAtmoWorld = (modelMatrix * atmoW).xyz;
          vAtmoNormal = normalize(mat3(modelMatrix) * atmoN);`
        );
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying vec3 vAtmoWorld;\nvarying vec3 vAtmoNormal;\n${ATMOSPHERE_GLSL}\n${hooks.fragmentPars ?? ''}`)
        .replace('#include <color_fragment>', `#include <color_fragment>\n${hooks.afterColor ?? ''}`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${hooks.afterNormal ?? ''}`)
        .replace(
          '#include <opaque_fragment>',
          `${hooks.beforeOpaque ?? ''}\noutgoingLight = applyAtmosphere(outgoingLight, vAtmoWorld);\n#include <opaque_fragment>`
        );
    };
    material.customProgramCacheKey = () => key;
  }

  // Each visit's seed gives its own sky: cloud layout, fog shapes and cloudiness.
  uniforms.uSkySeed.value.set(((seed >>> 0) % 997) * 0.731, ((seed >>> 10) % 991) * 0.577);
  uniforms.uCloudCover.value = 0.95 + ((seed >>> 20) % 100) / 400;

  return { uniforms, sunDir, patch };
}

/** Warm rim light on silhouettes facing the low sun behind the scene. */
export const RIM_GLSL = /* glsl */ `
{
  vec3 rimView = normalize(vViewPosition);
  float rimFres = pow(1.0 - clamp(dot(normal, rimView), 0.0, 1.0), 2.5);
  vec3 rimDir = normalize(vAtmoWorld - cameraPosition);
  float rimToward = clamp(dot(rimDir, uSunDir) * 0.5 + 0.5, 0.0, 1.0);
  float rimSide = clamp(dot(vAtmoNormal, uSunDir) * 0.6 + 0.4, 0.0, 1.0);
  outgoingLight += uSunColor * diffuseColor.rgb * rimFres * rimSide * rimToward * uRim;
}
`;
