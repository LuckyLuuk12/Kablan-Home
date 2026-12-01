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

/** Tileable bark: long vertical plates separated by deep fissures. */
export function createBarkTexture(): THREE.DataTexture {
  const width = 256;
  const height = 512;
  const data = new Uint8Array(width * height * 4);
  const dark = [38, 30, 25];
  const light = [150, 128, 104];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const v = y / height;
      const plates = periodicFbm(u, v, 10, 3, 4);
      const warp = periodicFbm(u, v, 4, 2, 2);
      const crack = Math.pow(1 - Math.abs(periodicNoise(u * 14 + warp * 3, v * 3, 14, 3) * 2 - 1), 7);
      const fine = periodicFbm(u, v, 48, 24, 2);
      const value = Math.max(0, Math.min(1, 0.25 + plates * 0.75 - crack * 0.55 + (fine - 0.5) * 0.3));
      const moss = Math.max(0, periodicFbm(u, v, 5, 5, 3) - 0.6) * 1.6;
      const index = (y * width + x) * 4;
      data[index] = dark[0] + (light[0] - dark[0]) * value - moss * 18;
      data[index + 1] = dark[1] + (light[1] - dark[1]) * value + moss * 6;
      data[index + 2] = dark[2] + (light[2] - dark[2]) * value - moss * 14;
      data[index + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

/** A small sprig of leaves, drawn in greyscale so shaders can tint each card. */
export function createLeafTexture(): THREE.CanvasTexture {
  // Drawn in a 256-unit space at 2x resolution for crisper leaves.
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size * 2;
  canvas.height = size * 2;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);
  const random = createRandom(7);
  ctx.clearRect(0, 0, size, size);
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgb(120, 104, 80)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(128, 246);
  ctx.quadraticCurveTo(120, 150, 130, 40);
  ctx.stroke();

  const drawLeaf = (x: number, y: number, angle: number, length: number, width: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const shade = 170 + random() * 85;
    const warmth = random() * 22;
    const gradient = ctx.createLinearGradient(0, 0, 0, -length);
    gradient.addColorStop(0, `rgb(${shade * 0.72}, ${shade * 0.74}, ${shade * 0.66})`);
    gradient.addColorStop(1, `rgb(${Math.min(255, shade + warmth)}, ${shade}, ${shade * 0.88})`);
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(width, -length * 0.25, width * 0.8, -length * 0.75, 0, -length);
    ctx.bezierCurveTo(-width * 0.8, -length * 0.75, -width, -length * 0.25, 0, 0);
    ctx.fill();
    ctx.strokeStyle = 'rgba(40, 46, 30, 0.35)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -2);
    ctx.lineTo(0, -length * 0.88);
    ctx.stroke();
    ctx.restore();
  };

  const count = 11;
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const y = 228 - t * 180;
    const x = 128 - (1 - t) * 6 + Math.sin(t * 3) * 4;
    const side = i % 2 === 0 ? 1 : -1;
    const angle = side * (0.75 + random() * 0.55) * (1 - t * 0.35);
    const length = 74 - t * 22 + random() * 14;
    drawLeaf(x, y, angle, length, length * 0.42);
  }
  drawLeaf(130, 44, random() * 0.3 - 0.15, 62, 24);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
