import * as THREE from 'three';
import { createRandom } from './random';

function periodicHash(ix: number, iy: number, px: number, py: number) {
  ix = ((ix % px) + px) % px;
  iy = ((iy % py) + py) % py;
  let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function periodicNoise(x: number, y: number, px: number, py: number) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = periodicHash(ix, iy, px, py);
  const b = periodicHash(ix + 1, iy, px, py);
  const c = periodicHash(ix, iy + 1, px, py);
  const d = periodicHash(ix + 1, iy + 1, px, py);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function periodicFbm(u: number, v: number, fx: number, fy: number, octaves: number) {
  let value = 0;
  let amplitude = 0.5;
  let total = 0;
  for (let i = 0; i < octaves; i++) {
    value += amplitude * periodicNoise(u * fx, v * fy, fx, fy);
    total += amplitude;
    fx *= 2;
    fy *= 2;
    amplitude *= 0.5;
  }
  return value / total;
}

export interface BarkTextures {
  map: THREE.DataTexture;
  normalMap: THREE.DataTexture;
}

/**
 * Tileable bark: long vertical plates separated by deep, wandering fissures,
 * with fine grain on the plates. Returns a colour map and a matching normal map
 * (derived from the same height field) so the fissures read as real depth.
 */
export function createBarkTextures(low: boolean): BarkTextures {
  const width = low ? 256 : 512;
  const height = low ? 512 : 1024;
  const heights = new Float32Array(width * height);
  const data = new Uint8Array(width * height * 4);
  const dark = [34, 27, 22];
  const light = [156, 134, 110];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const v = y / height;
      const plates = periodicFbm(u, v, 10, 3, 4);
      const warp = periodicFbm(u, v, 4, 2, 2);
      const crack = Math.pow(1 - Math.abs(periodicNoise(u * 14 + warp * 3, v * 3, 14, 3) * 2 - 1), 7);
      const minorCrack = Math.pow(1 - Math.abs(periodicNoise(u * 36 + warp * 5, v * 8, 36, 8) * 2 - 1), 9);
      const fine = periodicFbm(u, v, 64, 32, 2);
      const grain = periodicNoise(u * 128, v * 24, 128, 24);
      const value = Math.max(0, Math.min(1, 0.25 + plates * 0.75 - crack * 0.6 - minorCrack * 0.22 + (fine - 0.5) * 0.3 + (grain - 0.5) * 0.12));
      heights[y * width + x] = value;
      const moss = Math.max(0, periodicFbm(u, v, 5, 5, 3) - 0.6) * 1.6;
      const lichen = Math.max(0, periodicNoise(u * 20, v * 10, 20, 10) - 0.82) * 4;
      const index = (y * width + x) * 4;
      data[index] = Math.max(0, Math.min(255, dark[0] + (light[0] - dark[0]) * value - moss * 18 + lichen * 30));
      data[index + 1] = Math.max(0, Math.min(255, dark[1] + (light[1] - dark[1]) * value + moss * 6 + lichen * 30));
      data[index + 2] = Math.max(0, Math.min(255, dark[2] + (light[2] - dark[2]) * value - moss * 14 + lichen * 22));
      data[index + 3] = 255;
    }
  }
  // Normal map from the height field (wrapping, so it tiles like the colour map).
  const normals = new Uint8Array(width * height * 4);
  const strength = low ? 2.2 : 3.2;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const h = (xx: number, yy: number) => heights[((yy + height) % height) * width + ((xx + width) % width)];
      const dx = (h(x + 1, y) - h(x - 1, y)) * strength;
      const dy = (h(x, y + 1) - h(x, y - 1)) * strength;
      const len = Math.hypot(dx, dy, 1);
      const index = (y * width + x) * 4;
      normals[index] = ((-dx / len) * 0.5 + 0.5) * 255;
      normals[index + 1] = ((-dy / len) * 0.5 + 0.5) * 255;
      normals[index + 2] = ((1 / len) * 0.5 + 0.5) * 255;
      normals[index + 3] = 255;
    }
  }
  const make = (pixels: Uint8Array, srgb: boolean) => {
    const texture = new THREE.DataTexture(pixels, width, height, THREE.RGBAFormat);
    if (srgb) texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.anisotropy = 8;
    texture.needsUpdate = true;
    return texture;
  };
  return { map: make(data, true), normalMap: make(normals, false) };
}

/**
 * A 2×2 atlas of different leaf sprigs (so neighbouring cards don't repeat),
 * drawn in greyscale with veins and slight per-leaf tints so shaders can colour
 * each card. Each cell keeps a transparent margin to avoid mipmap bleeding.
 */
export function createLeafTexture(low = false): THREE.CanvasTexture {
  const cell = low ? 512 : 1024;
  const canvas = document.createElement('canvas');
  canvas.width = cell * 2;
  canvas.height = cell * 2;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const drawLeaf = (random: () => number, x: number, y: number, angle: number, length: number, width: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const shade = 165 + random() * 90;
    const warmth = (random() - 0.35) * 40; // some leaves a touch yellower, some cooler
    const gradient = ctx.createLinearGradient(-width, 0, width, -length);
    gradient.addColorStop(0, `rgb(${shade * 0.7}, ${shade * 0.74}, ${shade * 0.62})`);
    gradient.addColorStop(0.55, `rgb(${Math.min(255, shade + warmth * 0.5)}, ${shade}, ${shade * 0.85})`);
    gradient.addColorStop(1, `rgb(${Math.min(255, shade * 0.92 + warmth)}, ${shade * 0.92}, ${shade * 0.78})`);
    ctx.fillStyle = gradient;
    // Leaf outline with a gently serrated edge.
    const steps = 22;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (const side of [1, -1]) {
      for (let i = 1; i <= steps; i++) {
        const t = side === 1 ? i / steps : 1 - i / steps;
        const w = Math.sin(Math.pow(t, 0.8) * Math.PI) * width * (1 - t * 0.25);
        const tooth = i % 2 === 0 ? 1 : 0.93;
        ctx.lineTo(side * w * tooth, -t * length);
      }
    }
    ctx.closePath();
    ctx.fill();
    // Veins: midrib plus alternating side veins.
    ctx.strokeStyle = 'rgba(38, 44, 26, 0.38)';
    ctx.lineWidth = Math.max(1, length * 0.028);
    ctx.beginPath();
    ctx.moveTo(0, -2);
    ctx.quadraticCurveTo(width * 0.08, -length * 0.5, 0, -length * 0.92);
    ctx.stroke();
    ctx.lineWidth = Math.max(0.6, length * 0.012);
    ctx.strokeStyle = 'rgba(38, 44, 26, 0.24)';
    for (let i = 1; i <= 6; i++) {
      const t = i / 7.5;
      for (const side of [1, -1]) {
        ctx.beginPath();
        ctx.moveTo(0, -t * length);
        ctx.quadraticCurveTo(side * width * 0.35, -t * length - length * 0.06, side * width * 0.7 * Math.sin(t * Math.PI + 0.3), -t * length - length * 0.13);
        ctx.stroke();
      }
    }
    // Soft lighter rim so backlit edges glow a little.
    ctx.strokeStyle = 'rgba(255, 255, 235, 0.12)';
    ctx.lineWidth = Math.max(1, length * 0.02);
    ctx.stroke();
    ctx.restore();
  };

  for (let variant = 0; variant < 4; variant++) {
    const random = createRandom(7 + variant * 101);
    ctx.save();
    ctx.translate((variant % 2) * cell, Math.floor(variant / 2) * cell);
    // Design space is 256×256 with a margin so leaves never touch the cell border.
    ctx.scale(cell / 256, cell / 256);
    ctx.translate(128, 128);
    ctx.scale(0.9, 0.9);
    ctx.translate(-128, -128);
    const bend = (random() - 0.5) * 30;
    ctx.strokeStyle = 'rgb(112, 96, 74)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(128, 248);
    ctx.quadraticCurveTo(122 + bend, 150, 130 + bend * 0.3, 34);
    ctx.stroke();
    const count = 9 + Math.floor(random() * 5);
    const widthFactor = 0.36 + random() * 0.14;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const y = 230 - t * 186;
      const x = 128 - (1 - t) * 6 + Math.sin(t * 3) * 4 + bend * t * (1 - t) * 1.6;
      const side = i % 2 === 0 ? 1 : -1;
      const angle = side * (0.7 + random() * 0.6) * (1 - t * 0.35);
      const length = 72 - t * 22 + random() * 16;
      drawLeaf(random, x, y, angle, length, length * widthFactor);
    }
    drawLeaf(random, 130 + bend * 0.3, 40, random() * 0.3 - 0.15, 60, 60 * widthFactor);
    ctx.restore();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
