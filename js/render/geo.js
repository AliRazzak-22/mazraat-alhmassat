import * as THREE from '../../vendor/three.module.js';
import { mulberry, hash2, clamp } from '../core/util.js';

export const CELL = 2.2;
export const SOIL_TOP = 0.16;
export const WATER_Y = -0.3;

// --- world layout -------------------------------------------------------
export const PLOTS = {
  p00: { x: 0, z: 0, r: 7.0, lobes: 3, seed: 101 },
  p01: { x: -15, z: -11, r: 6.4, lobes: 3, seed: 111 },
  p02: { x: 16, z: -12, r: 6.4, lobes: 4, seed: 121 },
  p03: { x: -19, z: 6, r: 6.9, lobes: 3, seed: 131 },
  p04: { x: 19, z: 7, r: 6.9, lobes: 4, seed: 141 },
  p05: { x: 1, z: -23, r: 6.9, lobes: 4, seed: 151 },
  p06: { x: 0, z: 31, r: 7.4, lobes: 3, seed: 161 },
  p07: { x: -22, z: 39, r: 6.9, lobes: 4, seed: 171 },
  p08: { x: 22, z: 37, r: 6.9, lobes: 3, seed: 181 },
  p09: { x: -6, z: 51, r: 7.4, lobes: 4, seed: 191 },
  p10: { x: 16, z: 53, r: 7.4, lobes: 3, seed: 201 },
  p11: { x: -28, z: 53, r: 6.9, lobes: 4, seed: 211 },
  p12: { x: 2, z: 64, r: 7.9, lobes: 3, seed: 221 },
  p13: { x: 0, z: 84, r: 7.4, lobes: 4, seed: 231 },
  p14: { x: -20, z: 92, r: 6.9, lobes: 3, seed: 241 },
  p15: { x: 20, z: 90, r: 6.9, lobes: 4, seed: 251 },
  p16: { x: -4, z: 104, r: 7.4, lobes: 3, seed: 261 },
  p17: { x: 18, z: 107, r: 7.4, lobes: 4, seed: 271 },
  p18: { x: -24, z: 106, r: 6.9, lobes: 3, seed: 281 },
  p19: { x: 2, z: 118, r: 7.9, lobes: 4, seed: 291 },
  p20: { x: -18, z: 130, r: 7.4, lobes: 3, seed: 301 },
  p21: { x: 16, z: 132, r: 7.4, lobes: 4, seed: 311 },
  p22: { x: 0, z: 144, r: 7.4, lobes: 3, seed: 321 },
  p23: { x: 0, z: 160, r: 9.0, lobes: 5, seed: 331 }
};
export const PLOT_IDS = Object.keys(PLOTS);
export const BRIDGES = {
  br1: { x: 1, z: 20.5, len: 8.6, w: 3.4, needs: 'br1', river: 'r1' },
  br2: { x: 2, z: 74, len: 9.2, w: 3.8, needs: 'br2', river: 'r2' }
};
export const WORLD = { minX: -64, maxX: 64, minZ: -56, maxZ: 200 };

export const RIVERS = [
  { id: 'r1', bridge: 'br1', width: 3.4, pts: [[-70, 22.5], [-40, 20.2], [-14, 21.6], [1, 20.4], [17, 22.6], [44, 20.0], [72, 23.5]] },
  { id: 'r2', bridge: 'br2', width: 3.8, pts: [[-70, 76.5], [-42, 74.2], [-16, 75.6], [2, 74.0], [20, 76.4], [46, 73.8], [72, 77.2]] }
];

// --- cell generation ----------------------------------------------------
export function plotShapeCells(p) {
  if (!p || typeof p.seed !== "number") return [];
  const rng = mulberry(p.seed);
  const circles = [{ x: p.x, z: p.z, r: p.r }];
  for (let i = 0; i < p.lobes; i++) {
    const a = rng() * Math.PI * 2;
    const d = p.r * (0.42 + rng() * 0.4);
    circles.push({ x: p.x + Math.cos(a) * d, z: p.z + Math.sin(a) * d, r: p.r * (0.44 + rng() * 0.34) });
  }
  const cells = [];
  let rmax = 0;
  for (const c of circles) rmax = Math.max(rmax, c.r + Math.hypot(c.x - p.x, c.z - p.z));
  const span = Math.ceil((rmax + CELL) / CELL);
  const cx0 = Math.round(p.x / CELL), cz0 = Math.round(p.z / CELL);
  for (let dz = -span; dz <= span; dz++) {
    for (let dx = -span; dx <= span; dx++) {
      const cx = cx0 + dx, cz = cz0 + dz;
      const x = cx * CELL, z = cz * CELL;
      if (Math.abs(x - p.x) > rmax || Math.abs(z - p.z) > rmax) continue;
      let best = 0;
      for (const c of circles) {
        const d = Math.hypot(x - c.x, z - c.z);
        best = Math.max(best, 1 - d / c.r);
      }
      if (best > 0.055) cells.push([cx, cz, best]);
    }
  }
  return cells;
}

const _cellCache = new Map();
export function cellsOf(plotId) {
  if (!_cellCache.has(plotId)) {
    const p = PLOTS[plotId];
    _cellCache.set(plotId, p ? plotShapeCells(p) : []);
  }
  return _cellCache.get(plotId);
}

let _cellPlot = null;
export function cellPlotMap() {
  if (_cellPlot) return _cellPlot;
  _cellPlot = new Map();
  for (const id of PLOT_IDS) for (const c of cellsOf(id)) _cellPlot.set(c[0] + ',' + c[1], id);
  return _cellPlot;
}
export function plotOfCell(cx, cz) { return cellPlotMap().get(cx + ',' + cz) || null; }

// --- rivers -------------------------------------------------------------
const riverCurves = RIVERS.map(r => {
  const pts = r.pts.map(p => new THREE.Vector3(p[0], 0, p[1]));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.4);
  const samples = curve.getSpacedPoints(200);
  return { id: r.id, width: r.width, bridge: BRIDGES[r.bridge] || null, samples };
});

export function distToWater(x, z) {
  let best = 1e9, which = null;
  for (const rv of riverCurves) {
    const s = rv.samples;
    const step = Math.max(1, Math.floor(s.length / 60));
    for (let i = 0; i < s.length; i += step) {
      const d = Math.hypot(s[i].x - x, s[i].z - z);
      if (d < best) { best = d; which = rv; }
    }
  }
  return { d: best, river: which };
}

export function inWater(x, z, pad = 0) {
  for (const rv of riverCurves) {
    const b = rv.bridge;
    if (b && Math.abs(x - b.x) < b.w / 2 + 0.5 && Math.abs(z - b.z) < b.len / 2) continue;
    let min = 1e9;
    const s = rv.samples;
    const step = Math.max(1, Math.floor(s.length / 60));
    for (let i = 0; i < s.length; i += step) {
      const d = Math.hypot(s[i].x - x, s[i].z - z);
      if (d < min) min = d;
    }
    if (min < rv.width / 2 + pad) return true;
  }
  return false;
}

export function onBridge(x, z) {
  for (const k in BRIDGES) {
    const b = BRIDGES[k];
    if (Math.abs(x - b.x) < b.w / 2 + 0.4 && Math.abs(z - b.z) < b.len / 2) return k;
  }
  return null;
}

export function waterSurfaceY(x, z) { return WATER_Y; }

export function riverGeometry(rv, opts = {}) {
  const width = opts.width || rv.width;
  const y = opts.y === undefined ? WATER_Y : opts.y;
  const s = rv.samples;
  const pos = [], uv = [], idx = [];
  const N = s.length;
  for (let i = 0; i < N; i++) {
    const a = s[Math.max(0, i - 1)], b = s[Math.min(N - 1, i + 1)];
    const tx = b.x - a.x, tz = b.z - a.z;
    const l = Math.hypot(tx, tz) || 1;
    const nx = -tz / l, nz = tx / l;
    const hw = width / 2;
    pos.push(s[i].x + nx * hw, y, s[i].z + nz * hw); uv.push(i * 0.08, 0);
    pos.push(s[i].x - nx * hw, y, s[i].z - nz * hw); uv.push(i * 0.08, 1);
  }
  for (let i = 0; i < N - 1; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function getRiverCurves() { return riverCurves; }

// --- organic surface from a cell set -----------------------------------
export function cellSet(cells) {
  const s = new Set();
  for (const c of cells) s.add(c[0] + ',' + c[1]);
  return s;
}

export function boundaryLoops(set) {
  const has = (x, z) => set.has(x + ',' + z);
  const edges = new Map();
  const add = (a, b) => { const k = a[0] + '|' + a[1] + '>' + b[0] + '|' + b[1]; edges.set(k, [a, b]); };
  const H = CELL / 2;
  for (const key of set) {
    const [cx, cz] = key.split(',').map(Number);
    const x = cx * CELL, z = cz * CELL;
    if (!has(cx, cz - 1)) add([x - H, z - H], [x + H, z - H]);
    if (!has(cx + 1, cz)) add([x + H, z - H], [x + H, z + H]);
    if (!has(cx, cz + 1)) add([x + H, z + H], [x - H, z + H]);
    if (!has(cx - 1, cz)) add([x - H, z + H], [x - H, z - H]);
  }
  const byStart = new Map();
  for (const [, e] of edges) {
    const k = e[0][0] + '|' + e[0][1];
    if (!byStart.has(k)) byStart.set(k, []);
    byStart.get(k).push(e);
  }
  const loops = [];
  for (const [, e0] of edges) e0.used = false;
  for (const e of edges.values()) {
    if (e.used) continue;
    const loop = [e[0]];
    let cur = e;
    let guard = 0;
    while (guard++ < 5000) {
      cur.used = true;
      loop.push(cur[1]);
      const opts = (byStart.get(cur[1][0] + '|' + cur[1][1]) || []).filter(o => !o.used);
      if (!opts.length) break;
      cur = opts[0];
      if (Math.abs(cur[0][0] - e[0][0]) < 1e-6 && Math.abs(cur[0][1] - e[0][1]) < 1e-6) break;
    }
    if (loop.length > 4) loops.push(loop.slice(0, -1));
  }
  return loops;
}

export function chaikin(pts, iters) {
  let out = pts;
  for (let it = 0; it < iters; it++) {
    const n = out.length, next = [];
    for (let i = 0; i < n; i++) {
      const a = out[i], b = out[(i + 1) % n];
      /* true corner-cutting: the original vertex is dropped, which is what
         turns the cell staircase into a curve instead of a finer staircase */
      next.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25]);
      next.push([a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    out = next;
  }
  return decimate(out, 8);
}

function decimate(pts, minDist) {
  const out = [];
  let last = null;
  for (const p of pts) {
    if (!last || Math.hypot(p[0] - last[0], p[1] - last[1]) >= minDist / 10) { out.push(p); last = p; }
  }
  return out;
}

/* The terrain material reads vertex colors; without them the whole farm
   renders black. Painted per vertex so every plot gets soft patchy grass
   and a darker earthen cliff where the land meets the forest floor. */
const _pc = new THREE.Color();
function paintSurface(g) {
  const pos = g.attributes.position;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const fine = hash2(Math.round(x * 3.4), Math.round(z * 3.4), 21);
    const wide = hash2(Math.round(x * 1.1), Math.round(z * 1.1), 5);
    if (y > -0.03) {
      _pc.setHSL(
        0.255 + (wide - 0.5) * 0.045 + (fine - 0.5) * 0.015,
        clamp(0.46 + (wide - 0.5) * 0.2, 0.3, 0.68),
        clamp(0.52 + (fine - 0.5) * 0.16 + (wide - 0.5) * 0.1, 0.36, 0.66)
      );
    } else {
      _pc.setHSL(0.085 + fine * 0.025, 0.34, 0.2 + fine * 0.08);
    }
    col[i * 3] = _pc.r; col[i * 3 + 1] = _pc.g; col[i * 3 + 2] = _pc.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

export function surfaceGeometry(loops, opts = {}) {
  const depth = opts.depth === undefined ? 0.55 : opts.depth;
  const bevel = opts.bevel === undefined ? 0.18 : opts.bevel;
  const iters = opts.iters === undefined ? 2 : opts.iters;
  const shapes = [];
  for (const loop of loops) {
    const sm = chaikin(loop, iters);
    if (sm.length < 6) continue;
    const shape = new THREE.Shape();
    shape.moveTo(sm[0][0], sm[0][1]);
    for (let i = 1; i < sm.length; i++) shape.lineTo(sm[i][0], sm[i][1]);
    shape.closePath();
    shapes.push(shape);
  }
  if (!shapes.length) return null;
  const g = new THREE.ExtrudeGeometry(shapes, {
    depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel,
    bevelSegments: 3, curveSegments: 2, steps: 1
  });
  g.rotateX(-Math.PI / 2);
  /* drop the whole slab so the finished top face sits on the local origin;
     the caller places it at SOIL_TOP and nothing has to know the bevel size */
  g.translate(0, -(depth + bevel), 0);
  g.computeVertexNormals();
  return paintSurface(g);
}

// --- queries ------------------------------------------------------------
export function worldToCell(x, z) { return [Math.round(x / CELL), Math.round(z / CELL)]; }
export function cellToWorld(cx, cz) { return [cx * CELL, cz * CELL]; }
export const cellKey = (cx, cz) => cx + ',' + cz;

export function heightAt(x, z, ownedSet) {
  const [cx, cz] = worldToCell(x, z);
  if (ownedSet && ownedSet.has(cellKey(cx, cz))) return SOIL_TOP;
  const H = CELL;
  const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(d => ownedSet && ownedSet.has(cellKey(cx + d[0], cz + d[1]))).length;
  return SOIL_TOP * Math.min(1, n / 2);
}

export function scatterPoints(cells, count, seed, inset = 0.3) {
  const rng = mulberry(seed);
  const pts = [];
  const n = cells.length;
  if (!n) return pts;
  for (let i = 0; i < count; i++) {
    const c = cells[Math.floor(rng() * n)];
    pts.push({
      x: c[0] * CELL + (rng() - 0.5) * CELL * (1 - inset),
      z: c[1] * CELL + (rng() - 0.5) * CELL * (1 - inset),
      r: rng(), a: rng() * Math.PI * 2, s: 0.8 + rng() * 0.5
    });
  }
  return pts;
}

export function cellJitter(cx, cz, s = 0.35) {
  const h = hash2(cx, cz, 7);
  return [(h - 0.5) * s, (hash2(cx, cz, 13) - 0.5) * s];
}
export { clamp };
