import * as THREE from '../../vendor/three.module.js';
import { mulberry } from '../core/util.js';

// ---------- gradient map for toon shading ----------
let GRAD = null;
export function gradientMap() {
  if (GRAD) return GRAD;
  const c = [140, 190, 225, 255];
  const data = new Uint8Array(c.length * 4);
  for (let i = 0; i < c.length; i++) { data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = c[i]; data[i * 4 + 3] = 255; }
  GRAD = new THREE.DataTexture(data, c.length, 1, THREE.RGBAFormat);
  GRAD.minFilter = GRAD.magFilter = THREE.NearestFilter;
  GRAD.generateMipmaps = false;
  GRAD.needsUpdate = true;
  return GRAD;
}

const matCache = new Map();
export function mat(color, o = {}) {
  const key = color + '|' + (o.emissive || '') + '|' + (o.opacity || 1) + '|' + (o.map ? o.map.uuid : 'n') + '|' + (o.flat ? 1 : 0) + '|' + (o.metal || 0);
  if (matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshToonMaterial({
    color: new THREE.Color(color),
    gradientMap: gradientMap(),
    map: o.map || null,
    transparent: o.opacity !== undefined && o.opacity < 1,
    opacity: o.opacity === undefined ? 1 : o.opacity,
    side: o.side || THREE.FrontSide
  });
  if (o.emissive) { m.emissive = new THREE.Color(o.emissive); m.emissiveIntensity = o.ei || 0.6; }
  if (o.metal) { m.metalness = 0.4; m.roughness = 0.6; }
  matCache.set(key, m);
  return m;
}

const G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  sph: new THREE.SphereGeometry(0.5, 18, 12),
  sphLo: new THREE.SphereGeometry(0.5, 10, 7),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 16),
  cylT: new THREE.CylinderGeometry(0.34, 0.5, 1, 14),
  cone: new THREE.ConeGeometry(0.5, 1, 16),
  coneLo: new THREE.ConeGeometry(0.5, 1, 8),
  tor: new THREE.TorusGeometry(0.4, 0.12, 8, 20),
  plane: new THREE.PlaneGeometry(1, 1),
  ico: new THREE.IcosahedronGeometry(0.5, 1),
  capsule: new THREE.CapsuleGeometry(0.5, 1, 4, 12)
};

function add(g, kind, m, p, s, r) {
  const mesh = new THREE.Mesh(G[kind] || G.box, m);
  if (p) mesh.position.set(p[0], p[1], p[2]);
  if (s) mesh.scale.set(s[0], s[1], s[2]);
  if (r) mesh.rotation.set(r[0], r[1], r[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);
  return mesh;
}
const grp = () => new THREE.Group();
export { add, grp, G };

// ---------- procedural textures ----------
function cvs(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return [c, c.getContext('2d')];
}
function tex(canvas, rep = 1) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rep, rep);
  t.anisotropy = 4;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

let TEX = null;
export function textures() {
  if (TEX) return TEX;
  /* Bases stay light: a map multiplies the material color, so a dark canvas
     plus a dark tint collapses to black under the toon ramp. */
  const [gc, gx] = cvs(256);
  gx.fillStyle = '#a9d183'; gx.fillRect(0, 0, 256, 256);
  const rng = mulberry(7);
  for (let i = 0; i < 1400; i++) {
    const x = rng() * 256, y = rng() * 256, r = 1 + rng() * 5;
    const l = 0.82 + rng() * 0.4;
    gx.fillStyle = `rgba(${Math.round(186 * l)},${Math.round(226 * l)},${Math.round(150 * l)},0.55)`;
    gx.beginPath(); gx.arc(x, y, r, 0, 6.3); gx.fill();
  }
  for (let i = 0; i < 120; i++) {
    const x = rng() * 256, y = rng() * 256;
    gx.fillStyle = 'rgba(255,250,205,0.30)';
    gx.beginPath(); gx.ellipse(x, y, 6 + rng() * 10, 2 + rng() * 4, rng() * 3, 0, 6.3); gx.fill();
  }
  const [sc, sx] = cvs(256);
  sx.fillStyle = '#c39a6b'; sx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const x = rng() * 256, y = rng() * 256, l = 0.75 + rng() * 0.5;
    sx.fillStyle = `rgba(${Math.round(196 * l)},${Math.round(146 * l)},${Math.round(98 * l)},0.6)`;
    sx.beginPath(); sx.arc(x, y, 1 + rng() * 6, 0, 6.3); sx.fill();
  }
  for (let i = 0; i < 26; i++) {
    const y = rng() * 256;
    sx.strokeStyle = 'rgba(70,48,28,0.25)'; sx.lineWidth = 4 + rng() * 8;
    sx.beginPath(); sx.moveTo(0, y); sx.bezierCurveTo(80, y + 8, 170, y - 10, 256, y + 4); sx.stroke();
  }
  const [fc, fx] = cvs(256);
  fx.fillStyle = '#4c6b45'; fx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1500; i++) {
    const x = rng() * 256, y = rng() * 256, l = 0.7 + rng() * 0.6;
    fx.fillStyle = `rgba(${Math.round(96 * l)},${Math.round(132 * l)},${Math.round(84 * l)},0.6)`;
    fx.beginPath(); fx.arc(x, y, 1 + rng() * 7, 0, 6.3); fx.fill();
  }
  for (let i = 0; i < 90; i++) {
    const x = rng() * 256, y = rng() * 256, l = 0.8 + rng() * 0.4;
    fx.fillStyle = `rgba(${Math.round(64 * l)},${Math.round(58 * l)},${Math.round(44 * l)},0.35)`;
    fx.beginPath(); fx.ellipse(x, y, 2 + rng() * 6, 1 + rng() * 3, rng() * 3, 0, 6.3); fx.fill();
  }
  const [bc, bx] = cvs(128);
  bx.fillStyle = '#c39a70'; bx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 260; i++) {
    bx.fillStyle = `rgba(${170 + rng() * 60},${126 + rng() * 50},${80 + rng() * 40},0.5)`;
    const x = rng() * 128, y = rng() * 128;
    bx.beginPath(); bx.ellipse(x, y, 3 + rng() * 9, 1 + rng() * 3, 0, 0, 6.3); bx.fill();
  }
  const [wc, wx] = cvs(256);
  wx.fillStyle = '#2e6f7e'; wx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 400; i++) {
    const x = rng() * 256, y = rng() * 256;
    wx.strokeStyle = `rgba(190,240,250,${0.05 + rng() * 0.12})`;
    wx.lineWidth = 1 + rng() * 3;
    wx.beginPath(); wx.moveTo(x, y);
    wx.bezierCurveTo(x + 20, y - 6, x + 40, y + 6, x + 60, y); wx.stroke();
  }
  TEX = { grass: tex(gc, 7), soil: tex(sc, 1), forest: tex(fc, 16), bark: tex(bc, 1), water: tex(wc, 3) };
  return TEX;
}

/* Soft darkness pooled over an unopened plot: radial so it has no hard edge,
   with a few clear holes so it reads as shadow through mist, not a sticker. */
let SHROUD = null;
export function shroudTexture() {
  if (SHROUD) return SHROUD;
  const [c, x] = cvs(256);
  const g = x.createRadialGradient(128, 128, 8, 128, 128, 126);
  g.addColorStop(0, 'rgba(5,8,15,0.96)');
  g.addColorStop(0.42, 'rgba(7,11,19,0.82)');
  g.addColorStop(0.70, 'rgba(9,13,22,0.44)');
  g.addColorStop(0.88, 'rgba(10,14,24,0.14)');
  g.addColorStop(1, 'rgba(10,14,24,0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  const rng = mulberry(31);
  x.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 26; i++) {
    const a = rng() * 6.283, d = 26 + rng() * 86, r = 8 + rng() * 22;
    const px = 128 + Math.cos(a) * d, py = 128 + Math.sin(a) * d;
    const hg = x.createRadialGradient(px, py, 0, px, py, r);
    hg.addColorStop(0, `rgba(0,0,0,${0.10 + rng() * 0.2})`);
    hg.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = hg; x.beginPath(); x.arc(px, py, r, 0, 6.3); x.fill();
  }
  x.globalCompositeOperation = 'source-over';
  SHROUD = new THREE.CanvasTexture(c);
  SHROUD.colorSpace = THREE.SRGBColorSpace;
  return SHROUD;
}

/* Warm halo for lit windows at night — additive, so only the RGB matters. */
let GLOW = null;
export function glowTexture() {
  if (GLOW) return GLOW;
  const [c, x] = cvs(128);
  const g = x.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.30, 'rgba(255,225,160,0.62)');
  g.addColorStop(0.62, 'rgba(255,190,110,0.20)');
  g.addColorStop(1, 'rgba(255,170,80,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  GLOW = new THREE.CanvasTexture(c);
  GLOW.colorSpace = THREE.SRGBColorSpace;
  return GLOW;
}

// ---------- palette ----------
export const PAL = {
  leafDark: 0x2f6b3a, leaf: 0x4e9a4f, leafLight: 0x7cc06a, leafWarm: 0xc9a63c,
  bark: 0x6b4a30, barkDark: 0x4a3320, stone: 0x8b8f96, stoneDark: 0x5d6169,
  wood: 0xb98a52, woodDark: 0x8a6238, roof: 0xa4483c, tile: 0x6f8fa8,
  gold: 0xf2c14e, glass: 0x9fdcf0, cloth: 0xd96a6a, hay: 0xd8b86a,
  skin: 0xe8b98a, skin2: 0xc98d63, hairDark: 0x2a1f1a, hairLight: 0x5a3a22,
  shirt: 0x4c7fa8, pants: 0x4a4358, white: 0xf4efe4, black: 0x2a2622
};

// ---------- vegetation ----------
export function tree(kind = 0, seed = 1, tint) {
  const g = grp();
  const rng = mulberry(seed * 977 + kind);
  const bark = mat(tint ? tint : PAL.bark, { map: textures().bark });
  const leafM = mat(kind === 2 ? PAL.leafDark : kind === 3 ? PAL.leafWarm : PAL.leaf);
  const leafM2 = mat(kind === 2 ? 0x3d7d46 : kind === 3 ? 0xd9b850 : PAL.leafLight);
  const h = 2.2 + rng() * 1.6;
  add(g, 'cylT', bark, [0, h / 2, 0], [0.42 + rng() * 0.16, h, 0.42 + rng() * 0.16], [rng() * 0.05, 0, rng() * 0.05]);
  if (kind === 2) {
    for (let i = 0; i < 3; i++) {
      const y = h * 0.6 + i * 0.75;
      add(g, 'cone', i % 2 ? leafM2 : leafM, [0, y, 0], [2.5 - i * 0.5, 1.5 - i * 0.18, 2.5 - i * 0.5], [0, rng() * 3, 0]);
    }
  } else if (kind === 3) {
    for (let i = 0; i < 4; i++) {
      const a = i / 4 * 6.28 + rng();
      add(g, 'sph', leafM, [Math.cos(a) * 0.75, h + 0.5 + rng() * 0.5, Math.sin(a) * 0.75], [1.7, 1.1, 1.7]);
    }
    add(g, 'sph', leafM2, [0, h + 1.1, 0], [1.9, 1.2, 1.9]);
  } else {
    const n = 3 + Math.floor(rng() * 3);
    for (let i = 0; i < n; i++) {
      const a = rng() * 6.28, d = rng() * 0.7;
      add(g, 'ico', i % 2 ? leafM : leafM2, [Math.cos(a) * d, h + 0.2 + rng() * 0.9, Math.sin(a) * d],
        [1.5 + rng() * 0.9, 1.2 + rng() * 0.7, 1.5 + rng() * 0.9], [rng(), rng() * 6, rng()]);
    }
  }
  return g;
}

export function bush(seed = 3, color = PAL.leaf) {
  const g = grp(); const rng = mulberry(seed);
  const m = mat(color), m2 = mat(new THREE.Color(color).offsetHSL(0, 0, 0.08).getHex());
  for (let i = 0; i < 4; i++) {
    const a = rng() * 6.28;
    add(g, 'ico', i % 2 ? m : m2, [Math.cos(a) * 0.28, 0.22 + rng() * 0.28, Math.sin(a) * 0.28],
      [0.6 + rng() * 0.4, 0.5 + rng() * 0.4, 0.6 + rng() * 0.4], [rng(), rng() * 6, rng()]);
  }
  return g;
}

export function rock(seed = 5, scale = 1) {
  const g = grp(); const rng = mulberry(seed);
  const m = mat(rng() > 0.5 ? PAL.stone : PAL.stoneDark);
  const r = add(g, 'ico', m, [0, 0.18 * scale, 0], [0.8 * scale * (0.7 + rng() * 0.6), 0.55 * scale, 0.7 * scale * (0.7 + rng() * 0.6)], [rng(), rng() * 6, rng()]);
  r.receiveShadow = true;
  if (rng() > 0.55) add(g, 'ico', mat(PAL.stoneDark), [0.35 * scale, 0.1 * scale, -0.2 * scale], [0.34 * scale, 0.24 * scale, 0.3 * scale], [rng(), 3, rng()]);
  return g;
}

export function weedTuft(seed = 9) {
  const g = grp(); const rng = mulberry(seed);
  const m = mat(rng() > 0.5 ? 0x6d9a44 : 0x87a84e);
  for (let i = 0; i < 5; i++) {
    const a = rng() * 6.28;
    add(g, 'cone', m, [Math.cos(a) * 0.16, 0.19, Math.sin(a) * 0.16], [0.09, 0.42 + rng() * 0.3, 0.09], [Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3]);
  }
  return g;
}

export function flowerCluster(seed = 11, color = 0xf0d85c) {
  const g = grp(); const rng = mulberry(seed);
  for (let i = 0; i < 6; i++) {
    const a = rng() * 6.28, d = rng() * 0.4;
    const x = Math.cos(a) * d, z = Math.sin(a) * d, h = 0.2 + rng() * 0.22;
    add(g, 'cyl', mat(0x4e9a4f), [x, h / 2, z], [0.04, h, 0.04]);
    add(g, 'sph', mat(color), [x, h + 0.05, z], [0.16, 0.1, 0.16]);
  }
  return g;
}

export function stumpMesh(seed = 13) {
  const g = grp(); const rng = mulberry(seed);
  add(g, 'cyl', mat(PAL.bark, { map: textures().bark }), [0, 0.25, 0], [0.6 + rng() * 0.25, 0.5, 0.6 + rng() * 0.25]);
  add(g, 'cyl', mat(0xb99a6a), [0, 0.5, 0], [0.55, 0.04, 0.55]);
  return g;
}

export function logPile(seed = 17) {
  const g = grp();
  const m = mat(PAL.bark, { map: textures().bark });
  for (let i = 0; i < 3; i++) add(g, 'cyl', m, [0, 0.16 + i * 0.28, 0], [0.4, 1.1, 0.4], [0, 0, Math.PI / 2]);
  return g;
}

export function mushroomMesh(seed = 19, color = 0xc98f6a) {
  const g = grp(); const rng = mulberry(seed);
  for (let i = 0; i < 3; i++) {
    const a = rng() * 6.28, d = 0.12 + rng() * 0.22, h = 0.18 + rng() * 0.22;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    add(g, 'cyl', mat(0xf0e6d2), [x, h / 2, z], [0.07, h, 0.07]);
    add(g, 'sph', mat(color), [x, h, z], [0.26, 0.16, 0.26]);
  }
  return g;
}

// ---------- crops ----------
const CROP_COLORS = { leaf: PAL.leaf, leafLight: PAL.leafLight };
export function cropMesh(model, color, tall, stage) {
  const g = grp();
  const ripe = stage >= 3;
  const c = new THREE.Color(color);
  const stemM = mat(ripe ? 0x9fae54 : 0x5f9a45);
  const headM = mat(c.clone().offsetHSL(0, 0, ripe ? 0.04 : -0.12).getHex());
  const s = [0.35, 0.55, 0.78, 1][Math.min(3, stage)] * tall;
  if (model === 'tree') {
    add(g, 'cylT', mat(PAL.bark, { map: textures().bark }), [0, 0.5 * s, 0], [0.28 * s, 1.0 * s, 0.28 * s]);
    const n = ripe ? 4 : 3;
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.28;
      add(g, 'ico', i % 2 ? headM : mat(new THREE.Color(color).offsetHSL(0, -0.1, 0.06).getHex()),
        [Math.cos(a) * 0.3 * s, (1.0 + 0.25 * (i % 2)) * s, Math.sin(a) * 0.3 * s], [0.9 * s, 0.75 * s, 0.9 * s], [a, a, 0]);
    }
    if (ripe) for (let i = 0; i < 5; i++) { const a = i * 1.4; add(g, 'sph', mat(0xe0544a), [Math.cos(a) * 0.45 * s, 0.95 * s, Math.sin(a) * 0.45 * s], [0.13, 0.13, 0.13]); }
  } else if (model === 'bulb') {
    add(g, 'sph', headM, [0, 0.14 * s, 0], [0.42 * s, 0.34 * s, 0.42 * s]);
    for (let i = 0; i < 3; i++) { const a = i * 2.1; add(g, 'cone', stemM, [Math.cos(a) * 0.08, 0.3 * s, Math.sin(a) * 0.08], [0.07, 0.5 * s, 0.07], [Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4]); }
  } else if (model === 'mushroom') {
    return mushroomMesh(3, color);
  } else if (model === 'flower') {
    add(g, 'cyl', stemM, [0, 0.2 * s, 0], [0.06, 0.4 * s, 0.06]);
    add(g, 'sph', headM, [0, 0.44 * s, 0], [0.3 * s, 0.18 * s, 0.3 * s]);
    for (let i = 0; i < 5; i++) { const a = i * 1.26; add(g, 'sph', mat(0xfdf6e3), [Math.cos(a) * 0.16 * s, 0.44 * s, Math.sin(a) * 0.16 * s], [0.16, 0.05, 0.16], [0, a, 0]); }
  } else if (model === 'vine') {
    add(g, 'cyl', mat(PAL.bark), [0, 0.35 * s, 0], [0.07, 0.7 * s, 0.07]);
    for (let i = 0; i < 3; i++) add(g, 'ico', stemM, [Math.cos(i * 2.1) * 0.22, (0.25 + i * 0.22) * s, Math.sin(i * 2.1) * 0.22], [0.4 * s, 0.3 * s, 0.4 * s], [0.4, i, 0.2]);
    if (ripe) for (let i = 0; i < 4; i++) { const a = i * 1.6; add(g, 'sph', headM, [Math.cos(a) * 0.24, 0.55 * s, Math.sin(a) * 0.24], [0.2, 0.26, 0.2]); }
  } else if (model === 'bush') {
    for (let i = 0; i < 3; i++) { const a = i * 2.1; add(g, 'ico', stemM, [Math.cos(a) * 0.14, 0.2 * s, Math.sin(a) * 0.14], [0.5 * s, 0.42 * s, 0.5 * s], [a, a * 2, 0]); }
    if (ripe) for (let i = 0; i < 4; i++) { const a = i * 1.57; add(g, 'sph', headM, [Math.cos(a) * 0.26, 0.34 * s, Math.sin(a) * 0.26], [0.17, 0.17, 0.17]); }
  } else {
    const n = model === 'stalk' ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const a = i * 2.1, lean = 0.06;
      add(g, 'cyl', stemM, [Math.cos(a) * 0.1, 0.35 * s, Math.sin(a) * 0.1], [0.05, 0.7 * s, 0.05], [lean * Math.cos(a), 0, lean * Math.sin(a)]);
      if (stage >= 2) add(g, 'sph', headM, [Math.cos(a) * 0.12, 0.72 * s, Math.sin(a) * 0.12], [0.19 * s, 0.26 * s, 0.19 * s]);
    }
  }
  return g;
}

// ---------- animals ----------
function body(g, m, w, h, d, y) { add(g, 'sph', m, [0, y, 0], [w, h, d]); }
function legs(g, m, n, y, spread, w) {
  for (let i = 0; i < n; i++) {
    const sx = (i % 2 ? 1 : -1) * spread, sz = (i < 2 ? 1 : -1) * spread * (n === 4 ? 1.6 : 0.6);
    add(g, 'cyl', m, [sx, y / 2, sz], [w, y, w]);
  }
}
export function animalMesh(model) {
  const g = grp();
  const W = mat(0xf6f1e6), D = mat(0x3b3630);
  if (model === 'chicken') {
    body(g, W, 0.44, 0.5, 0.36, 0.34);
    add(g, 'sph', W, [0, 0.62, 0.16], [0.24, 0.24, 0.24]);
    add(g, 'cone', mat(PAL.gold), [0, 0.62, 0.3], [0.1, 0.14, 0.1], [Math.PI / 2, 0, 0]);
    add(g, 'cone', mat(0xd4523f), [0, 0.76, 0.15], [0.09, 0.14, 0.06]);
    add(g, 'sph', D, [0.07, 0.66, 0.26], [0.05, 0.05, 0.05]); add(g, 'sph', D, [-0.07, 0.66, 0.26], [0.05, 0.05, 0.05]);
    legs(g, mat(PAL.gold), 2, 0.14, 0.1, 0.045);
    add(g, 'cone', W, [-0.05, 0.44, -0.22], [0.2, 0.3, 0.12], [-0.6, 0, 0.4]);
  } else if (model === 'duck') {
    body(g, mat(0xeef4f6), 0.48, 0.44, 0.42, 0.3);
    add(g, 'sph', mat(0xeef4f6), [0, 0.6, 0.22], [0.22, 0.26, 0.22]);
    add(g, 'box', mat(0xf0a13a), [0, 0.58, 0.38], [0.2, 0.05, 0.18]);
    add(g, 'sph', D, [0.07, 0.65, 0.32], [0.05, 0.05, 0.05]); add(g, 'sph', D, [-0.07, 0.65, 0.32], [0.05, 0.05, 0.05]);
    legs(g, mat(0xf0a13a), 2, 0.12, 0.1, 0.05);
  } else if (model === 'rabbit') {
    body(g, mat(0xd9cfc4), 0.36, 0.36, 0.46, 0.24);
    add(g, 'sph', mat(0xe4dbd1), [0, 0.42, 0.2], [0.24, 0.22, 0.22]);
    add(g, 'capsule', mat(0xe4dbd1), [0.07, 0.6, 0.18], [0.1, 0.34, 0.1], [0.15, 0, 0.1]);
    add(g, 'capsule', mat(0xe4dbd1), [-0.07, 0.6, 0.18], [0.1, 0.34, 0.1], [0.15, 0, -0.1]);
    add(g, 'sph', mat(0xd76b7d), [0.07, 0.46, 0.31], [0.04, 0.04, 0.04]); add(g, 'sph', mat(0xd76b7d), [-0.07, 0.46, 0.31], [0.04, 0.04, 0.04]);
    add(g, 'sph', mat(0xffffff), [0, 0.24, -0.26], [0.14, 0.14, 0.12]);
    legs(g, mat(0xcfc4b8), 4, 0.1, 0.1, 0.06);
  } else if (model === 'goat') {
    body(g, mat(0xe8e2d6), 0.42, 0.5, 0.78, 0.5);
    add(g, 'box', mat(0xddd5c6), [0, 0.66, 0.42], [0.24, 0.28, 0.36]);
    add(g, 'cone', mat(0x8f8371), [0.11, 0.85, 0.4], [0.09, 0.3, 0.09], [0.5, 0, 0.35]);
    add(g, 'cone', mat(0x8f8371), [-0.11, 0.85, 0.4], [0.09, 0.3, 0.09], [0.5, 0, -0.35]);
    add(g, 'sph', D, [0.09, 0.7, 0.57], [0.05, 0.05, 0.05]); add(g, 'sph', D, [-0.09, 0.7, 0.57], [0.05, 0.05, 0.05]);
    add(g, 'box', mat(0xd0c7b7), [0, 0.62, 0.6], [0.14, 0.12, 0.1]);
    legs(g, mat(0xb9ad99), 4, 0.42, 0.15, 0.075);
  } else if (model === 'sheep') {
    body(g, mat(0xf7f3ea), 0.62, 0.62, 0.86, 0.52);
    for (let i = 0; i < 6; i++) { const a = i * 1.05; add(g, 'sph', mat(0xfffdf7), [Math.cos(a) * 0.24, 0.62 + Math.sin(a) * 0.16, 0.3 * Math.sin(a * 2)], [0.3, 0.28, 0.3]); }
    add(g, 'box', mat(0x4b4038), [0, 0.66, 0.5], [0.24, 0.26, 0.3]);
    add(g, 'sph', mat(0xfffdf7), [0, 0.82, 0.44], [0.24, 0.2, 0.22]);
    add(g, 'sph', mat(0xffffff), [0.1, 0.7, 0.62], [0.055, 0.055, 0.05]); add(g, 'sph', mat(0xffffff), [-0.1, 0.7, 0.62], [0.055, 0.055, 0.05]);
    legs(g, mat(0x4b4038), 4, 0.3, 0.17, 0.08);
  } else if (model === 'cow') {
    body(g, mat(0xf3ece1), 0.66, 0.7, 1.2, 0.72);
    add(g, 'sph', D, [0.2, 0.78, 0.25], [0.34, 0.3, 0.26]); add(g, 'sph', D, [-0.24, 0.7, -0.1], [0.4, 0.3, 0.42]);
    add(g, 'box', mat(0xefe6d9), [0, 0.9, 0.66], [0.34, 0.36, 0.42]);
    add(g, 'sph', mat(0xe0b6a2), [0, 0.82, 0.88], [0.24, 0.18, 0.16]);
    add(g, 'cone', mat(0xd9cdb6), [0.16, 1.1, 0.66], [0.09, 0.22, 0.09], [0.3, 0, 0.5]);
    add(g, 'cone', mat(0xd9cdb6), [-0.16, 1.1, 0.66], [0.09, 0.22, 0.09], [0.3, 0, -0.5]);
    add(g, 'sph', D, [0.14, 0.98, 0.84], [0.06, 0.06, 0.06]); add(g, 'sph', D, [-0.14, 0.98, 0.84], [0.06, 0.06, 0.06]);
    add(g, 'sph', mat(0x3a332c), [0, 0.45, 0.9], [0.2, 0.3, 0.18]);
    legs(g, mat(0xe8dfd2), 4, 0.5, 0.22, 0.11);
    add(g, 'cyl', D, [0, 0.95, -0.62], [0.07, 0.16, 0.07], [0.7, 0, 0]);
    add(g, 'sph', mat(0x3a332c), [0, 0.9, -0.74], [0.12, 0.34, 0.1]);
  } else if (model === 'beehive') {
    add(g, 'box', mat(PAL.wood), [0, 0.05, 0], [0.7, 0.1, 0.7]);
    for (let i = 0; i < 3; i++) add(g, 'cyl', mat(i % 2 ? 0xe0b567 : PAL.wood), [0, 0.3 + i * 0.3, 0], [0.66 - i * 0.08, 0.3, 0.66 - i * 0.08]);
    add(g, 'cone', mat(PAL.woodDark), [0, 1.16, 0], [0.78, 0.26, 0.78]);
    add(g, 'box', mat(0x2a2118), [0, 0.28, 0.33], [0.26, 0.1, 0.06]);
  } else if (model === 'silkworm') {
    for (let i = 0; i < 5; i++) add(g, 'sph', mat(0xf3ead8), [0, 0.14 + i * 0.01, 0.26 - i * 0.13], [0.2, 0.16, 0.2]);
    add(g, 'box', mat(0x9ec96a), [0, 0.24, 0.1], [0.4, 0.04, 0.3]);
  } else if (model === 'butterfly') {
    add(g, 'cyl', mat(0x4a3f36), [0, 0.2, 0], [0.05, 0.24, 0.05], [0, 0, 0]);
    const wm = mat(0x9fd6e8, { opacity: 0.85 });
    const l = add(g, 'sph', wm, [0.12, 0.24, 0], [0.24, 0.05, 0.3]);
    const r = add(g, 'sph', wm, [-0.12, 0.24, 0], [0.24, 0.05, 0.3]);
    g.userData.wings = [l, r];
  } else {
    body(g, W, 0.5, 0.5, 0.5, 0.4);
  }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

// ---------- structures ----------
export function cottage(broken = true) {
  const g = grp();
  const wallM = mat(0xd9c8a8), woodM = mat(PAL.wood, { map: textures().bark });
  add(g, 'box', wallM, [0, 0.9, 0], [3.4, 1.8, 2.8]);
  add(g, 'box', mat(0xc4b191), [0, 0.06, 0], [3.7, 0.14, 3.1]);
  const roof = grp();
  add(roof, 'cone', mat(PAL.roof), [0, 0.7, 0], [4.6, 1.5, 3.9], [0, Math.PI / 4, 0]);
  add(roof, 'box', mat(0x8a3a30), [0, -0.05, 0], [4.2, 0.14, 3.6], [0, Math.PI / 4, 0]);
  roof.position.y = 2.55; g.add(roof);
  add(g, 'box', mat(0x6b4a30), [0, 0.7, 1.42], [0.8, 1.4, 0.12]);
  add(g, 'sph', mat(PAL.gold), [0.28, 0.78, 1.5], [0.1, 0.1, 0.1]);
  add(g, 'box', mat(PAL.glass, { emissive: 0x223344, ei: 0.2 }), [-1.05, 1.1, 1.42], [0.8, 0.7, 0.1]);
  add(g, 'box', mat(PAL.glass, { emissive: 0x223344, ei: 0.2 }), [1.05, 1.1, 1.42], [0.8, 0.7, 0.1]);
  add(g, 'cyl', mat(0x9a9a9a), [1.1, 3.1, -0.7], [0.34, 1.1, 0.34]);
  add(g, 'cyl', mat(0x6f6f6f), [1.1, 3.7, -0.7], [0.44, 0.18, 0.44]);
  if (broken) {
    add(g, 'box', mat(PAL.woodDark), [-1.7, 0.5, 1.2], [0.6, 1.0, 0.12], [0, 0.3, 0.15]);
    add(g, 'box', wallM, [1.7, 1.8, 1.42], [0.5, 0.3, 0.06]);
  }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

export function wellMesh() {
  const g = grp();
  add(g, 'cyl', mat(PAL.stone), [0, 0.4, 0], [1.1, 0.8, 1.1]);
  add(g, 'cyl', mat(0x2b4a55), [0, 0.82, 0], [0.9, 0.06, 0.9]);
  add(g, 'cyl', mat(PAL.bark), [-0.6, 1.2, 0], [0.11, 1.5, 0.11]);
  add(g, 'cyl', mat(PAL.bark), [0.6, 1.2, 0], [0.11, 1.5, 0.11]);
  add(g, 'box', mat(PAL.roof), [0, 2.0, 0], [1.7, 0.12, 1.0], [0, 0, 0]);
  add(g, 'cyl', mat(PAL.woodDark), [0, 1.75, 0], [0.14, 1.2, 0.14], [0, 0, Math.PI / 2]);
  add(g, 'box', mat(0x7a5a38), [0, 1.35, 0], [0.24, 0.26, 0.24]);
  return g;
}

export function lampMesh(lit = true) {
  const g = grp();
  add(g, 'cyl', mat(PAL.barkDark), [0, 0.9, 0], [0.12, 1.8, 0.12]);
  add(g, 'box', mat(PAL.stoneDark), [0, 1.9, 0], [0.42, 0.5, 0.42]);
  const glow = add(g, 'sph', mat(0xffd98a, { emissive: 0xffb85c, ei: 1.4 }), [0, 1.9, 0], [0.3, 0.34, 0.3]);
  add(g, 'cone', mat(PAL.stoneDark), [0, 2.22, 0], [0.55, 0.3, 0.55]);
  g.userData.glow = glow;
  return g;
}

export function fenceSegment() {
  const g = grp();
  const m = mat(PAL.wood);
  add(g, 'cyl', m, [-0.5, 0.45, 0], [0.11, 0.9, 0.11]);
  add(g, 'cyl', m, [0.5, 0.45, 0], [0.11, 0.9, 0.11]);
  add(g, 'box', m, [0, 0.66, 0], [1.1, 0.1, 0.07]);
  add(g, 'box', m, [0, 0.36, 0], [1.1, 0.1, 0.07]);
  return g;
}

export function archMesh() {
  const g = grp(); const m = mat(PAL.wood);
  add(g, 'cyl', m, [-1.1, 1.2, 0], [0.18, 2.4, 0.18]);
  add(g, 'cyl', m, [1.1, 1.2, 0], [0.18, 2.4, 0.18]);
  add(g, 'box', m, [0, 2.45, 0], [2.7, 0.24, 0.26]);
  add(g, 'box', mat(PAL.roof), [0, 2.72, 0], [2.9, 0.16, 0.4]);
  add(g, 'sph', mat(PAL.gold), [0, 2.2, 0.16], [0.3, 0.3, 0.12]);
  return g;
}

export function statueMesh() {
  const g = grp();
  add(g, 'box', mat(PAL.stone), [0, 0.25, 0], [1.0, 0.5, 1.0]);
  add(g, 'cyl', mat(0xa8b0b8), [0, 1.1, 0], [0.42, 1.3, 0.42]);
  add(g, 'sph', mat(0xbfc8d0), [0, 1.95, 0], [0.5, 0.6, 0.5]);
  add(g, 'cone', mat(0x8fd0ff, { emissive: 0x2a6a9a, ei: 0.7 }), [0, 2.5, 0], [0.4, 0.7, 0.4]);
  return g;
}

export function birdhouseMesh() {
  const g = grp();
  add(g, 'cyl', mat(PAL.bark), [0, 0.5, 0], [0.1, 1.0, 0.1]);
  add(g, 'box', mat(PAL.wood), [0, 1.25, 0], [0.7, 0.6, 0.6]);
  add(g, 'cone', mat(PAL.roof), [0, 1.7, 0], [1.0, 0.5, 0.95], [0, Math.PI / 4, 0]);
  add(g, 'sph', mat(0x2a2118), [0, 1.25, 0.31], [0.22, 0.22, 0.1]);
  return g;
}

export function altarMesh() {
  const g = grp();
  add(g, 'cyl', mat(PAL.stoneDark), [0, 0.18, 0], [1.6, 0.36, 1.6]);
  add(g, 'cyl', mat(PAL.stone), [0, 0.5, 0], [1.1, 0.4, 1.1]);
  add(g, 'tor', mat(0x8fd0ff, { emissive: 0x3a88bb, ei: 0.9 }), [0, 0.85, 0], [1.1, 0.5, 1.1], [Math.PI / 2, 0, 0]);
  const core = add(g, 'sph', mat(0xffd6e0, { emissive: 0xff6a92, ei: 1.6 }), [0, 1.15, 0], [0.4, 0.46, 0.4]);
  g.userData.core = core;
  return g;
}

export function cloudMesh(seed = 1) {
  const g = grp();
  const rng = mulberry(seed);
  /* own materials: the reveal animation fades a single plot's cloud, and a
     shared matCache entry would dim every storm cloud in the forest with it */
  const gm = gradientMap();
  const m = new THREE.MeshToonMaterial({ color: 0x5a5f74, gradientMap: gm, transparent: true, opacity: 0.92 });
  const m2 = new THREE.MeshToonMaterial({ color: 0x3f4457, gradientMap: gm, transparent: true, opacity: 0.88 });
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * 6.28, d = 0.6 + rng() * 0.9;
    add(g, 'sph', i % 2 ? m : m2, [Math.cos(a) * d, (rng() - 0.3) * 0.4, Math.sin(a) * d * 0.7],
      [1.5 + rng() * 1.2, 1.0 + rng() * 0.5, 1.3 + rng() * 1.0]);
  }
  add(g, 'sph', m, [0, 0.1, 0], [2.6, 1.4, 2.2]);
  g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  return g;
}

// ---------- machines ----------
const machW = () => mat(PAL.wood, { map: textures().bark });
function base(g, w, h, d) {
  add(g, 'box', mat(PAL.stoneDark), [0, 0.06, 0], [w + 0.3, 0.12, d + 0.3]);
  add(g, 'box', machW(), [0, h / 2, 0], [w, h, d]);
}
export function machineMesh(model) {
  const g = grp();
  g.userData.spin = [];
  if (model === 'mill') {
    base(g, 1.5, 1.1, 1.5);
    add(g, 'cyl', mat(0xb9b2a4), [0, 1.4, 0], [0.9, 0.55, 0.9]);
    add(g, 'cone', mat(PAL.roof), [0, 1.85, 0], [1.5, 0.7, 1.5]);
    const sail = grp();
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      add(sail, 'box', mat(0xf1e7d2), [Math.cos(a) * 0.85, 0, Math.sin(a) * 0.85], [0.24, 1.5, 0.06], [Math.sin(a) * 0.2, -a, Math.cos(a) * 0.2]);
    }
    add(sail, 'cyl', mat(PAL.woodDark), [0, 0, 0], [0.16, 0.4, 0.16], [Math.PI / 2, 0, 0]);
    sail.position.set(0, 1.5, 0.95); sail.rotation.y = 0;
    g.add(sail); g.userData.spin.push({ o: sail, axis: 'z', speed: 0.9 });
  } else if (model === 'oven') {
    base(g, 1.8, 0.9, 1.4);
    add(g, 'cyl', mat(0xc9b391), [0, 1.3, 0], [1.5, 0.8, 1.5], [0, 0, 0]);
    add(g, 'sph', mat(0xbfa887), [0, 1.5, 0], [1.5, 0.9, 1.5]);
    add(g, 'box', mat(0x2a2118, { emissive: 0xff5a1e, ei: 0.8 }), [0, 0.9, 0.72], [0.8, 0.5, 0.12]);
    add(g, 'cyl', mat(PAL.barkDark), [0.6, 1.9, -0.3], [0.26, 0.7, 0.26]);
    const flame = add(g, 'sph', mat(0xffa03a, { emissive: 0xff6a1e, ei: 1.8 }), [0, 0.86, 0.76], [0.4, 0.28, 0.2]);
    g.userData.flame = flame;
  } else if (model === 'sawmill') {
    base(g, 1.9, 0.7, 1.4);
    add(g, 'box', machW(), [0, 1.2, 0], [1.5, 0.9, 1.1]);
    add(g, 'box', mat(PAL.roof), [0, 1.8, 0], [1.9, 0.14, 1.5]);
    const blade = add(g, 'cyl', mat(0xdfe4e8, { metal: 1 }), [0.55, 0.95, 0.6], [0.9, 0.05, 0.9], [Math.PI / 2, 0, 0]);
    g.userData.spin.push({ o: blade, axis: 'z', speed: 6 });
    add(g, 'box', mat(PAL.woodDark), [-0.6, 0.75, 0.7], [1.2, 0.16, 0.5]);
  } else if (model === 'carpenter') {
    base(g, 1.9, 0.6, 1.5);
    add(g, 'box', mat(0xc9a06a), [0, 0.85, 0], [1.7, 0.16, 1.3]);
    add(g, 'box', mat(PAL.woodDark), [-0.4, 0.4, 0], [0.16, 0.8, 0.16]);
    add(g, 'box', mat(PAL.woodDark), [0.4, 0.4, 0], [0.16, 0.8, 0.16]);
    add(g, 'cyl', mat(0x9a9a9a), [0.7, 1.0, -0.3], [0.1, 0.5, 0.1], [0.6, 0, 0]);
    add(g, 'box', mat(0xb9b2a4), [0.7, 1.24, -0.42], [0.34, 0.16, 0.2]);
    add(g, 'cone', mat(PAL.gold), [-0.6, 1.0, 0.4], [0.2, 0.3, 0.2]);
  } else if (model === 'spindle') {
    base(g, 1.3, 0.6, 1.3);
    add(g, 'cyl', mat(PAL.wood), [0, 1.0, 0], [0.22, 1.2, 0.22]);
    const wheel = grp();
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; add(wheel, 'box', mat(0xd8c9a8), [Math.cos(a) * 0.35, Math.sin(a) * 0.35, 0], [0.12, 0.5, 0.06], [0, 0, a]); }
    add(wheel, 'tor', mat(PAL.woodDark), [0, 0, 0], [1.1, 0.14, 1.1]);
    wheel.position.set(0, 1.1, 0.2);
    g.add(wheel); g.userData.spin.push({ o: wheel, axis: 'z', speed: 2.4 });
  } else if (model === 'loom') {
    base(g, 1.9, 0.5, 1.5);
    add(g, 'box', mat(PAL.woodDark), [-0.8, 1.0, 0], [0.18, 1.4, 1.3]);
    add(g, 'box', mat(PAL.woodDark), [0.8, 1.0, 0], [0.18, 1.4, 1.3]);
    add(g, 'box', mat(PAL.wood), [0, 1.7, 0], [1.8, 0.16, 0.4]);
    const cloth = add(g, 'plane', mat(PAL.cloth), [0, 1.0, 0.55], [1.5, 1.1, 1]);
    cloth.rotation.x = -0.15;
    const bar = add(g, 'cyl', mat(0xd8c9a8), [0, 0.95, 0.5], [0.1, 1.6, 0.1], [0, 0, Math.PI / 2]);
    g.userData.spin.push({ o: bar, axis: 'z', speed: 0, bob: 0.35 });
  } else if (model === 'sewing') {
    base(g, 1.6, 0.7, 1.3);
    add(g, 'box', mat(0x6f8fa8), [0, 1.05, 0.1], [0.34, 0.7, 0.5]);
    add(g, 'box', mat(0x6f8fa8), [0, 1.35, 0.35], [1.1, 0.28, 0.4]);
    add(g, 'cyl', mat(0xdfe4e8, { metal: 1 }), [0.4, 1.15, 0.35], [0.08, 0.4, 0.08]);
    add(g, 'tor', mat(0xf2f2f2), [0.55, 1.0, 0.35], [0.6, 0.08, 0.6], [Math.PI / 2, 0, 0]);
    const ndl = add(g, 'cyl', mat(0xffffff, { metal: 1 }), [0.4, 0.95, 0.35], [0.025, 0.3, 0.025]);
    g.userData.spin.push({ o: ndl, axis: 'x', speed: 0, bob: 1.2 });
  } else if (model === 'composter') {
    base(g, 1.5, 0.8, 1.5);
    for (let i = 0; i < 4; i++) { const a = i * 1.57; add(g, 'box', mat(0x6a5138), [Math.cos(a) * 0.65, 0.9, Math.sin(a) * 0.65], [1.3, 0.9, 0.12], [0, -a, 0]); }
    add(g, 'sph', mat(0x4d3a26), [0, 1.0, 0], [1.0, 0.5, 1.0]);
    add(g, 'sph', mat(0x7fa05a), [0.2, 1.2, 0.1], [0.3, 0.2, 0.3]);
    add(g, 'sph', mat(0xd8b86a), [-0.25, 1.15, -0.1], [0.26, 0.18, 0.26]);
  } else if (model === 'press') {
    base(g, 1.6, 0.7, 1.6);
    add(g, 'cyl', mat(0xb9b2a4), [0, 1.0, 0], [0.9, 0.7, 0.9]);
    add(g, 'box', mat(PAL.woodDark), [0, 1.5, 0], [1.6, 0.18, 1.6]);
    add(g, 'cyl', mat(PAL.wood), [0, 1.85, 0], [0.22, 0.7, 0.22]);
    const screw = add(g, 'tor', mat(0xdfe4e8, { metal: 1 }), [0, 2.2, 0], [0.9, 0.1, 0.9], [Math.PI / 2, 0, 0]);
    g.userData.spin.push({ o: screw, axis: 'y', speed: 1.4 });
    add(g, 'box', mat(0x8a6238), [0.75, 0.85, 0.75], [0.5, 0.5, 0.5]);
  } else if (model === 'dryer') {
    base(g, 1.7, 0.6, 1.4);
    add(g, 'box', mat(0xd9c8a8), [0, 1.0, -0.3], [1.5, 1.0, 0.16]);
    for (let i = 0; i < 3; i++) add(g, 'box', mat(PAL.woodDark), [0, 0.8 + i * 0.32, 0.35], [1.5, 0.06, 0.7]);
    for (let i = 0; i < 6; i++) add(g, 'sph', mat(i % 2 ? 0xe07a4a : 0x9d3f6b), [-0.5 + (i % 3) * 0.5, 0.88 + Math.floor(i / 3) * 0.32, 0.35], [0.16, 0.1, 0.16]);
    add(g, 'plane', mat(0xfff4c9, { emissive: 0xffc860, ei: 0.5 }), [0, 1.0, -0.2], [1.4, 0.9, 1]);
  } else if (model === 'roaster') {
    base(g, 1.5, 0.8, 1.4);
    const drum = add(g, 'cyl', mat(0x8f7a66, { metal: 1 }), [0, 1.25, 0], [0.9, 1.0, 0.9], [0, 0, Math.PI / 2]);
    g.userData.spin.push({ o: drum, axis: 'x', speed: 1.1 });
    add(g, 'box', mat(0x3a332c), [0, 0.95, 0.62], [0.7, 0.4, 0.1]);
    add(g, 'cyl', mat(PAL.barkDark), [0.5, 1.8, -0.3], [0.2, 0.6, 0.2]);
    add(g, 'sph', mat(0xffa03a, { emissive: 0xff6a1e, ei: 1.4 }), [0, 0.9, 0.66], [0.3, 0.2, 0.14]);
  } else if (model === 'candy') {
    base(g, 1.6, 0.8, 1.4);
    add(g, 'cyl', mat(0xf2b8cc, { emissive: 0x993b57, ei: 0.25 }), [0, 1.3, 0], [1.0, 0.7, 1.0]);
    add(g, 'cyl', mat(0xffffff, { opacity: 0.7 }), [0, 1.75, 0], [0.8, 0.5, 0.8]);
    const paddle = add(g, 'box', mat(PAL.gold), [0, 1.3, 0], [0.9, 0.06, 0.06]);
    g.userData.spin.push({ o: paddle, axis: 'y', speed: 2.2 });
    for (let i = 0; i < 5; i++) add(g, 'sph', mat([0xff6a8b, 0xffd166, 0x6ad1ff, 0xa678ff, 0x7dff9b][i], { emissive: 0x222222, ei: 0.2 }), [-0.6 + i * 0.3, 0.86, 0.72], [0.18, 0.12, 0.18]);
  } else if (model === 'herbal') {
    base(g, 1.7, 0.7, 1.4);
    add(g, 'box', mat(PAL.woodDark), [-0.5, 1.2, 0], [0.14, 1.0, 1.2]);
    add(g, 'box', mat(PAL.woodDark), [0.5, 1.2, 0], [0.14, 1.0, 1.2]);
    add(g, 'box', mat(PAL.wood), [0, 1.75, 0], [1.6, 0.12, 1.2]);
    for (let i = 0; i < 3; i++) add(g, 'cyl', mat([0x7fd6a0, 0xe0b0ff, 0xffd08a][i], { opacity: 0.85 }), [-0.4 + i * 0.4, 1.25, 0.3], [0.28, 0.5, 0.28]);
    const pot = add(g, 'cylT', mat(0x6f8fa8), [0, 0.95, -0.25], [0.6, 0.5, 0.6]);
    g.userData.bubble = pot;
    add(g, 'cone', mat(0x4e9a4f), [0.55, 1.0, 0.45], [0.4, 0.5, 0.4]);
  } else if (model === 'cheese') {
    base(g, 1.7, 0.8, 1.5);
    add(g, 'cyl', mat(0xf4efe4), [0, 1.15, 0], [1.0, 0.45, 1.0]);
    add(g, 'cyl', mat(0xe8e2d6), [-0.55, 1.0, 0.45], [0.5, 0.4, 0.5]);
    add(g, 'cyl', mat(0xfffdf7), [0.55, 1.05, 0.45], [0.44, 0.5, 0.44]);
    add(g, 'box', mat(0x9ad6e8, { opacity: 0.5 }), [0, 1.55, 0], [1.1, 0.6, 1.1]);
  } else if (model === 'brewer') {
    base(g, 1.6, 0.9, 1.6);
    for (let i = 0; i < 2; i++) {
      add(g, 'cylT', mat(0x8a6238, { map: textures().bark }), [-0.4 + i * 0.8, 1.0, 0], [0.9, 1.1, 0.9]);
      add(g, 'cyl', mat(0xdfe4e8, { metal: 1 }), [-0.4 + i * 0.8, 1.56, 0], [0.86, 0.08, 0.86]);
    }
    add(g, 'cyl', mat(0xb9b2a4, { metal: 1 }), [0, 1.9, 0.4], [0.1, 0.5, 0.1], [0.4, 0, 0.6]);
  } else if (model === 'weaver') {
    base(g, 1.8, 0.6, 1.4);
    add(g, 'box', mat(PAL.woodDark), [0, 1.1, -0.5], [1.7, 1.0, 0.14]);
    for (let i = 0; i < 8; i++) add(g, 'box', mat(0xf4efe4), [-0.75 + i * 0.21, 1.1, -0.4], [0.04, 0.9, 0.04]);
    add(g, 'box', mat(PAL.cloth), [0, 0.85, -0.28], [1.4, 0.4, 0.6]);
    const sh = add(g, 'cyl', mat(PAL.wood), [0, 1.62, 0], [1.6, 0.12, 0.12], [0, 0, Math.PI / 2]);
    g.userData.spin.push({ o: sh, axis: 'x', speed: 0, bob: 0.5 });
  } else if (model === 'choco') {
    base(g, 1.7, 0.8, 1.5);
    add(g, 'cyl', mat(0x5a3a26), [0, 1.15, 0], [1.1, 0.5, 1.1]);
    const arm = add(g, 'box', mat(0xb9b2a4, { metal: 1 }), [0, 1.4, 0], [0.9, 0.08, 0.08]);
    g.userData.spin.push({ o: arm, axis: 'y', speed: 1.6 });
    add(g, 'box', mat(0x7a4f31), [0.6, 0.95, 0.6], [0.5, 0.16, 0.3]);
    add(g, 'box', mat(0x9c6b45), [0.6, 1.1, 0.6], [0.44, 0.14, 0.26]);
  } else if (model === 'perfume') {
    base(g, 1.6, 0.8, 1.4);
    add(g, 'cylT', mat(0xbfe8f2, { opacity: 0.8 }), [0, 1.2, 0], [0.7, 0.8, 0.7]);
    add(g, 'sph', mat(0xdff6fb, { opacity: 0.75 }), [0, 1.7, 0], [0.6, 0.5, 0.6]);
    add(g, 'cyl', mat(PAL.gold, { metal: 1 }), [0, 1.98, 0], [0.2, 0.2, 0.2]);
    add(g, 'cyl', mat(0xf2c14e), [-0.55, 1.0, 0.5], [0.24, 0.4, 0.24]);
    add(g, 'cyl', mat(0xff9ec4), [0.55, 1.0, 0.5], [0.24, 0.4, 0.24]);
  } else {
    base(g, 1.5, 1.0, 1.5);
    add(g, 'box', mat(PAL.roof), [0, 1.3, 0], [1.8, 0.2, 1.8]);
  }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

// ---------- character ----------
export function characterMesh(gender = 'boy', skin = 0) {
  const g = grp();
  const skinM = mat(skin ? PAL.skin2 : PAL.skin);
  const shirt = mat(0x4c7fa8), shirt2 = mat(0xe07a5a), pants = mat(0x4a4358), shoe = mat(0x3a2f28);
  const hairM = mat(gender === 'girl' ? PAL.hairLight : PAL.hairDark);
  const root = grp();
  const torso = grp();
  add(torso, 'capsule', shirt, [0, 0.92, 0], [0.44, 0.42, 0.32]);
  add(torso, 'box', shirt2, [0, 0.86, 0.02], [0.5, 0.22, 0.36]);
  const head = grp();
  add(head, 'sph', skinM, [0, 0, 0], [0.42, 0.46, 0.4]);
  add(head, 'sph', skinM, [0, -0.12, 0.02], [0.28, 0.2, 0.26]);
  if (gender === 'girl') {
    add(head, 'sph', hairM, [0, 0.06, -0.04], [0.48, 0.5, 0.48]);
    add(head, 'box', hairM, [0, -0.22, -0.22], [0.34, 0.5, 0.2]);
    add(head, 'sph', hairM, [0.2, 0.16, 0.16], [0.16, 0.16, 0.16]);
  } else {
    add(head, 'sph', hairM, [0, 0.1, -0.03], [0.45, 0.36, 0.44]);
  }
  const eye = mat(0x2a2118);
  add(head, 'sph', eye, [0.1, 0.02, 0.18], [0.055, 0.07, 0.04]);
  add(head, 'sph', eye, [-0.1, 0.02, 0.18], [0.055, 0.07, 0.04]);
  head.position.y = 1.28;
  const armL = grp(), armR = grp();
  add(armL, 'capsule', shirt, [0, -0.18, 0], [0.14, 0.3, 0.14]);
  add(armL, 'sph', skinM, [0, -0.4, 0], [0.14, 0.16, 0.14]);
  add(armR, 'capsule', shirt, [0, -0.18, 0], [0.14, 0.3, 0.14]);
  add(armR, 'sph', skinM, [0, -0.4, 0], [0.14, 0.16, 0.14]);
  armL.position.set(0.3, 1.06, 0); armR.position.set(-0.3, 1.06, 0);
  const legL = grp(), legR = grp();
  add(legL, 'capsule', pants, [0, -0.28, 0], [0.16, 0.36, 0.16]);
  add(legL, 'box', shoe, [0, -0.6, 0.03], [0.18, 0.1, 0.26]);
  add(legR, 'capsule', pants, [0, -0.28, 0], [0.16, 0.36, 0.16]);
  add(legR, 'box', shoe, [0, -0.6, 0.03], [0.18, 0.1, 0.26]);
  legL.position.set(0.13, 0.66, 0); legR.position.set(-0.13, 0.66, 0);
  const hat = grp();
  add(hat, 'cyl', mat(0xc9a06a), [0, 0, 0], [0.86, 0.06, 0.86]);
  add(hat, 'cyl', mat(0xb98a52), [0, 0.1, 0], [0.5, 0.24, 0.5]);
  hat.position.y = 1.52;
  torso.add(head, armL, armR, legL, legR, hat);
  const toolHold = grp();
  toolHold.position.set(-0.34, 0.95, 0.1);
  torso.add(toolHold);
  root.add(torso);
  const shadowBlob = new THREE.Mesh(new THREE.CircleGeometry(0.4, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false }));
  shadowBlob.rotation.x = -Math.PI / 2; shadowBlob.position.y = 0.015;
  root.add(shadowBlob);
  g.add(root);
  g.userData = { root, torso, head, armL, armR, legL, legR, hat, toolHold, shadow: shadowBlob };
  g.traverse(o => { if (o.isMesh && o !== shadowBlob) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

export function toolMesh(kind) {
  const g = grp();
  const wood = mat(PAL.wood);
  if (kind === 'till') {
    add(g, 'cyl', wood, [0, 0, 0], [0.07, 1.1, 0.07], [0, 0, 0.2]);
    add(g, 'box', mat(0xb9b2a4, { metal: 1 }), [0.14, -0.6, 0], [0.34, 0.26, 0.08], [0, 0, 0.2]);
  } else if (kind === 'water') {
    add(g, 'cylT', mat(0x6f8fa8, { metal: 1 }), [0, 0, 0], [0.5, 0.5, 0.5]);
    add(g, 'tor', mat(0x4a4358), [0, 0.26, 0], [0.8, 0.08, 0.8], [0, 0, Math.PI / 2]);
  } else if (kind === 'harvest') {
    add(g, 'cyl', wood, [0, 0, 0], [0.07, 1.0, 0.07], [0, 0, 0.25]);
    add(g, 'tor', mat(0xdfe4e8, { metal: 1 }), [0.18, -0.5, 0], [0.8, 0.16, 0.8], [0, Math.PI / 2, 0]);
  } else if (kind === 'axe') {
    add(g, 'cyl', wood, [0, 0, 0], [0.08, 1.15, 0.08], [0, 0, 0.15]);
    add(g, 'box', mat(0xb9b2a4, { metal: 1 }), [0.16, -0.52, 0], [0.34, 0.4, 0.1]);
  } else {
    add(g, 'cyl', wood, [0, 0, 0], [0.07, 1.0, 0.07], [0, 0, 0.2]);
    add(g, 'box', mat(0xb9b2a4, { metal: 1 }), [0.1, -0.52, 0], [0.5, 0.1, 0.1], [0, 0, 0.2]);
  }
  g.rotation.set(0.2, 0.4, 0.3);
  return g;
}

export function bridgeMesh(len, w, seed = 4) {
  const g = grp();
  const rng = mulberry(seed);
  const m = mat(PAL.wood, { map: textures().bark });
  const n = Math.round(len / 0.62);
  for (let i = 0; i < n; i++) add(g, 'box', m, [0, 0, -len / 2 + i * (len / n) + len / n / 2], [w, 0.12, len / n * 0.82]);
  for (const sx of [-1, 1]) {
    add(g, 'box', mat(PAL.woodDark), [sx * (w / 2 + 0.06), 0.12, 0], [0.14, 0.14, len]);
    for (let i = 0; i <= 3; i++) {
      add(g, 'cyl', mat(PAL.woodDark), [sx * (w / 2 + 0.06), 0.4, -len / 2 + i * (len / 3)], [0.11, 0.85, 0.11]);
      if (i < 3) add(g, 'box', mat(PAL.wood), [sx * (w / 2 + 0.06), 0.72, -len / 2 + (i + 0.5) * (len / 3)], [0.08, 0.08, len / 3]);
    }
  }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

export function bridgeShadow(len, w) {
  const g = grp();
  const m = mat(PAL.woodDark, { opacity: 0.5 });
  for (const sx of [-1, 1]) for (let i = 0; i <= 3; i++) add(g, 'cyl', m, [sx * (w / 2 + 0.06), -0.1, -len / 2 + i * (len / 3)], [0.12, 0.9, 0.12]);
  return g;
}

export function heartTreeMesh() {
  const g = grp();
  add(g, 'cylT', mat(0x4a3320), [0, 1.4, 0], [0.9, 2.8, 0.9]);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26;
    add(g, 'cyl', mat(0x4a3320), [Math.cos(a) * 0.7, 2.6 + i * 0.2, Math.sin(a) * 0.7], [0.16, 1.4, 0.16], [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5]);
  }
  const canopy = grp();
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9, d = 0.8 + (i % 3) * 0.35;
    add(canopy, 'ico', i % 2 ? mat(0x2f6b3a) : mat(0x4e9a4f), [Math.cos(a) * d, 3.6 + Math.sin(a * 1.7) * 0.5, Math.sin(a) * d], [1.6, 1.2, 1.6], [a, a, 0]);
  }
  g.add(canopy);
  const core = add(g, 'sph', mat(0xffd6e0, { emissive: 0xff5a86, ei: 2.0 }), [0, 2.1, 0.55], [0.5, 0.55, 0.4]);
  g.userData = { canopy, core };
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
