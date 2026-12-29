import * as THREE from '../../vendor/three.module.js';
import * as geo from './geo.js';
import * as MK from './meshes.js';
import * as C from '../content/index.js';
import { bake, instance, transformMat, bakeMaterial, mergeGeos } from './bake.js';
import * as SC from './scene.js';
import { mulberry, clamp, lerp, damp, hash2 } from '../core/util.js';

const CELL = geo.CELL;
const group = new THREE.Group();
const propsGroup = new THREE.Group();
const cropGroup = new THREE.Group();
const entGroup = new THREE.Group();
const fxGroup = new THREE.Group();

let scene = null, ground = null, terrainMesh = null, soilMesh = null, pathMesh = null;
const pickables = [];
const cropMeshes = new Map();
const entMeshes = new Map();
const clouds = new Map();
const machineRefs = new Map();
const animalRefs = new Map();
let treeGeo = [], rockGeo = [], weedGeo = [], grassGeo = null;
let selRing = null, ghostMesh = null;
const _v = new THREE.Vector3();

export { group, pickables };

function bakeAt(obj, x, y, z, ry = 0, s = 1) {
  obj.updateMatrixWorld(true);
  obj.position.set(x, y, z);
  obj.rotation.y = ry;
  obj.scale.setScalar(s);
  obj.updateMatrixWorld(true);
  return bake(obj, { cast: true });
}

// ---------------------------------------------------------------- geometry sets
function buildAssetGeometries() {
  treeGeo = [];
  for (let k = 0; k < 4; k++) {
    for (let i = 0; i < 3; i++) {
      const g = MK.tree(k, i * 31 + k * 7 + 3);
      g.updateMatrixWorld(true);
      const m = new THREE.Matrix4();
      treeGeo.push({ geo: bake(g, { cast: true, position: new THREE.Vector3() }).geometry, matrix: m });
    }
  }
  rockGeo = [];
  for (let i = 0; i < 3; i++) rockGeo.push(bake(MK.rock(i * 13 + 5, 1), { cast: true, position: new THREE.Vector3() }).geometry);
  weedGeo = [];
  for (let i = 0; i < 3; i++) weedGeo.push(bake(MK.weedTuft(i * 17 + 9), { cast: true, position: new THREE.Vector3() }).geometry);
  const gc = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const a = i * 1.3, h = 0.22 + (i % 3) * 0.1;
    MK.add(gc, 'cone', MK.mat(i % 2 ? 0x5d9a48 : 0x74b055), [Math.cos(a) * 0.16, h / 2, Math.sin(a) * 0.16], [0.07, h, 0.07], [Math.cos(a) * 0.35, 0, Math.sin(a) * 0.35]);
  }
  grassGeo = bake(gc, { cast: false, receive: false, position: new THREE.Vector3() }).geometry;
}

// ---------------------------------------------------------------- static world
export function init(sc) {
  scene = sc;
  scene.add(group);
  group.add(propsGroup, cropGroup, entGroup, fxGroup);
  ground = SC.buildGround();
  buildAssetGeometries();
  buildOuterForest();
  buildGrass();
  buildRiverProps();
  buildSelectionRing();
  return group;
}

function buildOuterForest() {
  const rng = mulberry(4242);
  const counts = SC.Q[SC.getQuality()].trees;
  const per = [[], [], [], []];
  const tryPlace = (x, z) => {
    for (const rv of geo.getRiverCurves()) {
      let min = 1e9;
      const s = rv.samples;
      for (let i = 0; i < s.length; i += 12) { const d = Math.hypot(s[i].x - x, s[i].z - z); if (d < min) min = d; }
      if (min < rv.width * 0.9) return false;
    }
    for (const pid of geo.PLOT_IDS) {
      const p = geo.PLOTS[pid];
      if (Math.hypot(p.x - x, p.z - z) < p.r * 0.72) return false;
    }
    return true;
  };
  let placed = 0, guard = 0;
  while (placed < counts && guard++ < counts * 22) {
    const x = (rng() - 0.5) * 150;
    const z = -60 + rng() * 280;
    if (!tryPlace(x, z)) continue;
    const k = z > 80 || x > 30 || x < -30 ? 2 : (rng() > 0.72 ? 3 : (rng() > 0.5 ? 0 : 1));
    const variant = Math.floor(rng() * 3);
    const s = 0.75 + rng() * 0.85;
    per[k].push(transformMat(x, 0, z, 0, rng() * 6.28, 0, s, s * (0.9 + rng() * 0.3), s));
    placed++;
  }
  for (let k = 0; k < 4; k++) {
    const variants = [0, 1, 2];
    for (const v of variants) {
      const g = treeGeo[k * 3 + v] && treeGeo[k * 3 + v].geo;
      if (!g) continue;
      const mats = [];
      for (let i = v; i < per[k].length; i += 3) mats.push(per[k][i]);
      const im = instance(g, mats, { cast: true, receive: false });
      if (im) propsGroup.add(im);
    }
  }
  // ground rocks scattered in the wild
  const rng2 = mulberry(99);
  for (const rg of rockGeo) {
    const mats = [];
    for (let i = 0; i < 90; i++) {
      const x = (rng2() - 0.5) * 160, z = -60 + rng2() * 280;
      mats.push(transformMat(x, 0.05, z, 0, rng2() * 6.28, 0, 0.8 + rng2(), 0.8 + rng2(), 0.8 + rng2()));
    }
    const im = instance(rg, mats, { cast: true });
    if (im) propsGroup.add(im);
  }
}

function buildGrass() {
  const n = SC.Q[SC.getQuality()].grass;
  const rng = mulberry(1234);
  const mats = [];
  for (let i = 0; i < n; i++) {
    const x = (rng() - 0.5) * 140, z = -50 + rng() * 250;
    const s = 0.7 + rng() * 0.9;
    mats.push(transformMat(x, 0, z, 0, rng() * 6.28, 0, s, s, s));
  }
  const im = instance(grassGeo, mats, { cast: false, receive: false });
  if (im) propsGroup.add(im);
}

function buildRiverProps() {
  const rng = mulberry(777);
  for (const rv of geo.getRiverCurves()) {
    const s = rv.samples;
    const mats = [];
    for (let i = 4; i < s.length - 4; i += 7) {
      const a = Math.atan2(s[i + 1].z - s[i - 1].z, s[i + 1].x - s[i - 1].x);
      const nx = -Math.sin(a), nz = Math.cos(a);
      for (const side of [-1, 1]) {
        const d = (rv.width / 2 + 0.5 + rng() * 0.7) * side;
        mats.push(transformMat(s[i].x + nx * d, 0.02, s[i].z + nz * d, 0, rng() * 6.28, 0, 0.9 + rng() * 0.6, 0.9 + rng() * 0.6, 0.9 + rng() * 0.6));
      }
    }
    const im = instance(weedGeo[0], mats, { cast: false });
    if (im) propsGroup.add(im);
    const lily = [];
    for (let i = 6; i < s.length - 6; i += 11) {
      lily.push(transformMat(s[i].x + (rng() - 0.5) * 1.2, geo.WATER_Y + 0.02, s[i].z + (rng() - 0.5) * 1.0, 0, rng() * 6.28, 0, 0.5, 0.5, 0.5));
    }
    const im2 = instance(rockGeo[1], lily, { cast: false, receive: false });
    if (im2) propsGroup.add(im2);
  }
}

function buildSelectionRing() {
  const g = new THREE.RingGeometry(0.62, 0.86, 28);
  g.rotateX(-Math.PI / 2);
  const m = new THREE.MeshBasicMaterial({ color: 0xffe6a0, transparent: true, opacity: 0.9, depthWrite: false });
  selRing = new THREE.Mesh(g, m);
  selRing.position.y = 0.06;
  selRing.visible = false;
  fxGroup.add(selRing);
  const g2 = new THREE.RingGeometry(0.55, 0.75, 24);
  g2.rotateX(-Math.PI / 2);
  ghostMesh = new THREE.Mesh(g2, new THREE.MeshBasicMaterial({ color: 0x8fd0ff, transparent: true, opacity: 0.55, depthWrite: false }));
  ghostMesh.visible = false;
  fxGroup.add(ghostMesh);
}

export function showRing(x, z, r = 1, color) {
  selRing.visible = true;
  selRing.position.set(x, 0.07, z);
  selRing.scale.setScalar(r);
  if (color !== undefined) selRing.material.color.setHex(color);
}
export function hideRing() { selRing.visible = false; }
export function showGhost(x, z, ok) {
  ghostMesh.visible = true;
  ghostMesh.position.set(x, 0.06, z);
  ghostMesh.material.color.setHex(ok ? 0x7dffa8 : 0xff7d7d);
}
export function hideGhost() { ghostMesh.visible = false; }

// ---------------------------------------------------------------- terrain
let ownedCellSet = null;
export function getOwnedCells() { return ownedCellSet; }

export function rebuildTerrain(plotStates) {
  const cells = [];
  for (const pid in plotStates) if (plotStates[pid].owned) cells.push(...geo.cellsOf(pid));
  const set = geo.cellSet(cells);
  ownedCellSet = set;
  const loops = geo.boundaryLoops(set);
  const g = geo.surfaceGeometry(loops, { depth: 0.5, bevel: 0.2, iters: 3 });
  if (terrainMesh) { scene.remove(terrainMesh); terrainMesh.geometry.dispose(); }
  if (!g) { terrainMesh = null; return; }
  const grassMat = new THREE.MeshToonMaterial({
    vertexColors: true, gradientMap: MK.gradientMap(), map: MK.textures().grass
  });
  terrainMesh = new THREE.Mesh(g, grassMat);
  terrainMesh.position.y = geo.SOIL_TOP;
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);
  rebuildSoil(soilCells);
  rebuildPaths(plotStates);
}

let soilGeoCache = null;
let soilCells = null;
/* src is the cells map ({"cx,cz": {s,wet}}) or anything carrying .cells.
   Callers used to hand us S.plots, whose keys are plot ids, so the loop
   matched nothing and tilled ground never appeared on screen. */
export function rebuildSoil(src) {
  soilCells = (src && src.cells) ? src.cells : (src || null);
  const list = [];
  if (soilCells) for (const key in soilCells) {
    if (key.indexOf(',') < 0) continue;
    const c = soilCells[key];
    if (!c.s) continue;
    const [cx, cz] = key.split(',').map(Number);
    const x = cx * CELL, z = cz * CELL;
    const grp2 = new THREE.Group();
    MK.add(grp2, 'box', MK.mat(c.wet ? 0x4a3320 : 0x6a4a30), [0, 0, 0], [CELL * 0.86, 0.09, CELL * 0.86]);
    for (let i = 0; i < 3; i++) MK.add(grp2, 'box', MK.mat(c.wet ? 0x3c2a1a : 0x5b3f28), [0, 0.05, -0.5 + i * 0.5], [CELL * 0.8, 0.05, 0.16]);
    grp2.position.set(x, geo.SOIL_TOP + 0.01, z);
    grp2.updateMatrixWorld(true);
    const m = bake(grp2, { cast: false, receive: true });
    if (m) list.push(m.geometry);
  }
  if (soilMesh) { scene.remove(soilMesh); soilMesh.geometry.dispose(); soilMesh = null; }
  if (!list.length) return;
  const merged = mergeGeos(list);
  for (const gg of list) gg.dispose();
  soilMesh = new THREE.Mesh(merged, bakeMaterial());
  soilMesh.receiveShadow = true;
  scene.add(soilMesh);
}

function rebuildPaths(plotStates) {
  const owned = Object.keys(plotStates).filter(k => plotStates[k].owned);
  const list = [];
  const order = geo.PLOT_IDS.filter(p => owned.includes(p));
  for (let i = 1; i < order.length; i++) {
    const a = geo.PLOTS[order[i - 1]], b = geo.PLOTS[order[i]];
    if (!a || !b) continue;
    if (Math.hypot(a.x - b.x, a.z - b.z) > 40) continue;
    const n = Math.round(Math.hypot(a.x - b.x, a.z - b.z) / 2.6);
    for (let t = 0; t <= n; t++) {
      const f = t / n;
      const x = lerp(a.x, b.x, f) + Math.sin(f * 7 + i) * 1.1;
      const z = lerp(a.z, b.z, f) + Math.cos(f * 5 + i) * 1.1;
      const g = new THREE.Group();
      const s = 0.6 + hash2(t, i, 3) * 0.5;
      MK.add(g, 'cyl', MK.mat(0x6f5a3e), [0, -0.02, 0], [s * 1.8, 0.07, s * 1.5]);
      g.position.set(x, 0, z);
      g.rotation.y = hash2(t, i, 11) * 6.28;
      g.updateMatrixWorld(true);
      const m = bake(g, { cast: false, receive: true });
      if (m) list.push(m.geometry);
    }
  }
  if (pathMesh) { scene.remove(pathMesh); pathMesh.geometry.dispose(); pathMesh = null; }
  if (!list.length) return;
  const merged = mergeGeos(list);
  for (const gg of list) gg.dispose();
  pathMesh = new THREE.Mesh(merged, bakeMaterial());
  pathMesh.receiveShadow = true;
  scene.add(pathMesh);
}

// ---------------------------------------------------------------- plot props (debris)
export function buildPlotProps(pid, debris) {
  removePlotProps(pid);
  const P = geo.PLOTS[pid];
  if (!P) return;
  const holder = new THREE.Group();
  holder.userData.pid = pid;
  for (const d of debris) {
    let obj = null;
    if (d.t === 'tree') obj = MK.tree(d.k % 4, d.uid * 13 + 1);
    else if (d.t === 'rock') obj = MK.rock(d.uid * 7 + 2, d.s || 1);
    else if (d.t === 'weed') obj = MK.weedTuft(d.uid * 5 + 3);
    else if (d.t === 'stump') obj = MK.stumpMesh(d.uid * 11 + 4);
    else if (d.t === 'log') obj = MK.logPile(d.uid * 3 + 6);
    else if (d.t === 'mush') obj = MK.mushroomMesh(d.uid * 17 + 1);
    else if (d.t === 'flower') obj = MK.flowerCluster(d.uid * 19 + 2, [0xf0d85c, 0xe88ab0, 0xa8d8f0][d.uid % 3]);
    if (!obj) continue;
    const mesh = bakeAt(obj, d.x, 0, d.z, d.a || 0, d.s || 1);
    if (!mesh) continue;
    mesh.userData = { kind: 'debris', id: d.uid, t: d.t, pid };
    d.mesh = mesh;
    holder.add(mesh);
    addPick(d.x, d.z, 0.9, 'debris', d.uid, { pid, t: d.t });
  }
  propsGroup.add(holder);
  propHolders.set(pid, holder);
}
const propHolders = new Map();
function removePlotProps(pid) {
  const h = propHolders.get(pid);
  if (h) { propsGroup.remove(h); h.traverse(o => o.isMesh && o.geometry && o.geometry.dispose()); }
  propHolders.delete(pid);
}
export function removeDebrisMesh(pid, uid) {
  const h = propHolders.get(pid);
  if (!h) return;
  for (const c of h.children) if (c.userData && c.userData.id === uid) { h.remove(c); c.geometry.dispose(); }
  dropPick('debris', uid);
}

function addPick(x, z, r, kind, id, extra) {
  pickables.push({ x, z, r, kind, id, extra });
}
function dropPick(kind, id) {
  for (let i = pickables.length - 1; i >= 0; i--) if (pickables[i].kind === kind && pickables[i].id === id) pickables.splice(i, 1);
}
export function dropPickArea(kind, pid) {
  for (let i = pickables.length - 1; i >= 0; i--) if (pickables[i].kind === kind && pickables[i].extra && pickables[i].extra.pid === pid) pickables.splice(i, 1);
}

// bake.js drops uv, and the shroud is a textured quad — merge them locally
function mergeUV(parts) {
  let n = 0;
  const list = parts.map(g => (g.index ? g.toNonIndexed() : g));
  for (const g of list) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  let o = 0, ou = 0;
  for (const g of list) {
    const c = g.attributes.position.count;
    pos.set(g.attributes.position.array.subarray(0, c * 3), o * 3);
    if (g.attributes.normal) nor.set(g.attributes.normal.array.subarray(0, c * 3), o * 3);
    if (g.attributes.uv) uv.set(g.attributes.uv.array.subarray(0, c * 2), ou * 2);
    o += c; ou += c;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.computeBoundingSphere();
  for (const g of list) if (!parts.includes(g)) g.dispose();
  return out;
}

// ---------------------------------------------------------------- clouds over locked plots
export function setCloud(pid, on, opts = {}) {
  if (on && clouds.has(pid)) return;
  if (!on) {
    const c = clouds.get(pid);
    if (c) {
      c.dying = 0.001;
      clouds.delete(pid);
      dropPick('cloud', pid);
      setTimeout(() => { if (c.mesh.parent) { c.mesh.parent.remove(c.mesh); disposeObj(c.mesh); } }, 2600);
    }
    return;
  }
  const P = geo.PLOTS[pid];
  const sc = clamp(P.r / 4.2, 1.0, 1.8);
  const cluster = new THREE.Group();
  const g = MK.cloudMesh(P.seed);
  g.scale.setScalar(sc);
  cluster.add(g);
  const g2 = MK.cloudMesh(P.seed + 913);
  g2.scale.setScalar(sc * 0.62);
  g2.position.set(P.r * 0.28, 1.15, -P.r * 0.2);
  cluster.add(g2);
  const y = 4.4 + (pid.charCodeAt(2) % 3) * 0.5;
  cluster.position.set(P.x, y, P.z);
  propsGroup.add(cluster);
  // darkness pooled over the hidden land, following its real outline
  const cells = geo.cellsOf(pid);
  const spots = [];
  if (cells.length) {
    const step = Math.max(1, Math.ceil(cells.length / 13));
    for (let i = 0; i < cells.length; i += step) {
      const w = geo.cellToWorld(cells[i][0], cells[i][1]);
      spots.push({ x: w[0], z: w[1] });
    }
  } else spots.push({ x: P.x, z: P.z });
  const parts = [];
  for (const s of spots) {
    const gg = new THREE.PlaneGeometry(P.r * 1.5, P.r * 1.5).rotateX(-Math.PI / 2);
    gg.translate(s.x, 0.05, s.z);
    parts.push(gg);
  }
  const hint = new THREE.Mesh(mergeUV(parts),
    new THREE.MeshBasicMaterial({ map: MK.shroudTexture(), transparent: true, opacity: 0.5, depthWrite: false }));
  for (const gg of parts) gg.dispose();
  propsGroup.add(hint);
  const q = new THREE.Mesh(new THREE.RingGeometry(P.r * 0.8, P.r * 0.855, 34).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xb9a6ff, transparent: true, opacity: 0.26, depthWrite: false }));
  q.position.set(P.x, 0.06, P.z);
  propsGroup.add(q);
  clouds.set(pid, { mesh: cluster, hint, ring: q, dying: 0, t: Math.random() * 10, phase: opts.phase || 0 });
  addPick(P.x, P.z, P.r * 0.9, 'cloud', pid, {});
}
export function clearCloud(pid) { revealPlot(pid); }
export function hasCloud(pid) { return clouds.has(pid); }

// ---------------------------------------------------------------- crops
export function setCropMesh(key, cell, def) {
  let rec = cropMeshes.get(key);
  const stage = cropStage(def, cell);
  const [gx, gz] = key.split(String(",")).map(Number);
  const x = cell.x === undefined ? gx * CELL : cell.x;
  const z = cell.z === undefined ? gz * CELL : cell.z;
  if (rec && rec.stage === stage && rec.model === def.model) { updateCropTint(rec.mesh, def, stage, cell); return; }
  if (rec) { cropGroup.remove(rec.mesh); disposeObj(rec.mesh); }
  const g = MK.cropMesh(def.model, def.color, def.tall, stage);
  g.position.set(x, geo.SOIL_TOP, z);
  const mesh = bake(g, { cast: true });
  if (!mesh) return;
  mesh.position.set(x, geo.SOIL_TOP, z);
  mesh.userData = { kind: 'crop', key, stage };
  cropGroup.add(mesh);
  cropMeshes.set(key, { mesh, stage, model: def.model, key, x, z });
}
export function removeCropMesh(key) {
  const rec = cropMeshes.get(key);
  if (!rec) return;
  cropGroup.remove(rec.mesh);
  disposeObj(rec.mesh);
  cropMeshes.delete(key);
}
function updateCropTint(mesh, def, stage, cell) {
  if (!mesh || !mesh.material) return;
  const dry = cell && cell.c && cell.c.m <= 0;
  mesh.material = dry ? dryMat() : bakeMaterial();
}
let _dryMat = null;
function dryMat() {
  if (!_dryMat) _dryMat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: MK.gradientMap(), color: 0xd8b070 });
  return _dryMat;
}
export function cropStage(def, cell) {
  const g = cell.c ? cell.c.g : 0;
  const st = def.stages;
  for (let i = 0; i < 4; i++) if (g < st[i]) return i;
  return 3;
}
export function cropProgress(def, cell) {
  const g = cell.c ? cell.c.g : 0;
  return clamp(g / def.stages[3], 0, 1);
}

// ---------------------------------------------------------------- entities
export function addMachine(id, uid, x, z, model, level) {
  const g = MK.machineMesh(model);
  g.position.set(x, 0, z);
  g.userData.uid = uid;
  entGroup.add(g);
  machineRefs.set(uid, { obj: g, x, z, level: level || 1, mats: g.userData.spin || [] });
  addPick(x, z, 1.3, 'machine', uid, {});
  return g;
}
export function removeMachine(uid) {
  const m = machineRefs.get(uid);
  if (!m) return;
  entGroup.remove(m.obj);
  disposeObj(m.obj);
  machineRefs.delete(uid);
  dropPick('machine', uid);
}
export function machineAt(uid) { return machineRefs.get(uid); }

export function addAnimal(uid, id, x, z, model, size) {
  const g = MK.animalMesh(model);
  g.position.set(x, 0, z);
  g.scale.setScalar(size || 1);
  entGroup.add(g);
  animalRefs.set(uid, { obj: g, x, z, home: { x, z }, t: Math.random() * 20, tx: x, tz: z, moving: false, model });
  addPick(x, z, 0.85, 'animal', uid, {});
}
export function removeAnimal(uid) {
  const a = animalRefs.get(uid);
  if (!a) return;
  entGroup.remove(a.obj);
  disposeObj(a.obj);
  animalRefs.delete(uid);
  dropPick('animal', uid);
}
export function animalRef(uid) { return animalRefs.get(uid); }

export function addDecorMesh(id, uid, x, z) {
  const def = (C.DECOR && C.DECOR[id]) || null;
  const kind = (def && def.kind) || id;
  let obj = null;
  if (kind === 'well') obj = MK.wellMesh();
  else if (kind === 'lamp') obj = MK.lampMesh(true);
  else if (kind === 'fence') obj = MK.fenceSegment();
  else if (kind === 'arc') obj = MK.archMesh();
  else if (kind === 'statue') obj = (id === 'altar' || id === 'windchime') ? MK.altarMesh() : MK.statueMesh();
  else if (kind === 'birdhouse') obj = MK.birdhouseMesh();
  else if (kind === 'flowerbed') obj = MK.flowerCluster(uid + 3, 0xf0d85c);
  else if (kind === 'mushroomring') obj = MK.mushroomMesh(uid + 5, 0xc98f6a);
  else if (kind === 'bench') obj = MK.logPile(uid + 7);
  if (!obj) return;
  const mesh = bakeAt(obj, x, 0, z, hash2(uid, 3, 1) * 6.28);
  if (!mesh) return;
  mesh.userData = { kind: 'decor', id: uid, did: id };
  propsGroup.add(mesh);
  addPick(x, z, 1.0, 'decor', uid, { did: id });
}
export function removeDecorMesh(uid) {
  for (const o of propsGroup.children) {
    if (o.userData && o.userData.kind === 'decor' && o.userData.id === uid) {
      propsGroup.remove(o); disposeObj(o); break;
    }
  }
  for (let i = pickables.length - 1; i >= 0; i--) if (pickables[i].kind === 'decor' && pickables[i].id === uid) pickables.splice(i, 1);
}
let cottageGlow = null;
export function addCottage(x, z) {
  const g = MK.cottage(true);
  const mesh = bakeAt(g, x, 0, z, 0.2);
  if (mesh) { mesh.userData = { kind: 'cottage' }; propsGroup.add(mesh); addPick(x, z, 2.6, 'cottage', 'home', {}); }
  if (mesh && !cottageGlow) {
    /* the bake flattens emissive into a diffuse colour, so the night lamp has to
       be a separate unlit quad that world.tick fades in with the sky */
    const gl = new THREE.Group();
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: MK.glowTexture(), color: 0xffb45a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.position.set(x, 0.07, z + 1.1);
    halo.userData.k = 0.55;
    gl.add(halo);
    for (const wx of [-1.05, 1.05]) {
      const q = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.8),
        new THREE.MeshBasicMaterial({ map: MK.glowTexture(), color: 0xffc46a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
      q.position.set(x + wx, 1.12, z + 1.47);
      q.userData.k = 0.95;
      gl.add(q);
    }
    propsGroup.add(gl);
    cottageGlow = gl;
  }
  return mesh;
}
export function addHeartTree(x, z) {
  const g = MK.heartTreeMesh();
  g.position.set(x, 0, z);
  g.updateMatrixWorld(true);
  entGroup.add(g);
  addPick(x, z, 3.2, 'heart', 'heart', {});
  return g;
}
export function addBridge(id, built) {
  const b = geo.BRIDGES[id];
  if (!b) return;
  if (built) {
    const g = MK.bridgeMesh(b.len, b.w, id.charCodeAt(2));
    g.position.set(b.x, 0.05, b.z);
    entGroup.add(g);
    bridgeRefs.set(id, { obj: g, built: true });
    addPick(b.x, b.z, 3.0, 'bridge', id, {});
  } else {
    const g = new THREE.Group();
    for (const sx of [-1, 1]) {
      MK.add(g, 'box', MK.mat(0x6b5238, { opacity: 0.85 }), [sx * (b.w / 2 + 0.1), 0.02, 0], [0.5, 0.06, b.len * 0.9]);
    }
    for (let i = 0; i < 4; i++) MK.add(g, 'cyl', MK.mat(0x4a3320), [(i % 2 ? 1 : -1) * (b.w / 2 + 0.1), 0.35, -b.len / 2 + (i > 1 ? b.len : 0)], [0.14, 0.7, 0.14]);
    const mesh = bakeAt(g, b.x, 0, b.z, 0);
    if (mesh) { mesh.userData = { kind: 'bridgeSite', id }; propsGroup.add(mesh); addPick(b.x, b.z, 3.0, 'bridgeSite', id, {}); }
    bridgeRefs.set(id, { obj: mesh, built: false });
  }
}
const bridgeRefs = new Map();
export function isBridgeBuilt(id) { const r = bridgeRefs.get(id); return !!(r && r.built); }
export function rebuildBridge(id) {
  const r = bridgeRefs.get(id);
  if (r && r.obj) { (r.obj.parent || entGroup).remove(r.obj); disposeObj(r.obj); }
  dropPick('bridge', id); dropPick('bridgeSite', id);
  addBridge(id, !!r && r.built);
}
export function markBridgeBuilt(id) {
  const r = bridgeRefs.get(id);
  if (r) r.built = true;
}

// ---------------------------------------------------------------- picking
export function pick(wx, wz) {
  let best = null, bd = 1e9;
  for (const p of pickables) {
    const d = Math.hypot(p.x - wx, p.z - wz);
    if (d < p.r && d < bd) { bd = d; best = p; }
  }
  return best;
}
export function cropAtCell(key) { return cropMeshes.get(key); }

// ---------------------------------------------------------------- fx
const fxList = [];
export function popText(x, y, text, color = '#ffe6a0') {
  const el = document.createElement('div');
  el.className = 'pop-text';
  el.textContent = text;
  el.style.color = color;
  document.getElementById('fx').appendChild(el);
  const sx = x, sy = y;
  el.style.left = sx + 'px'; el.style.top = sy + 'px';
  fxList.push({ el, t: 0, life: 1.15 });
}
export function burst(x, y, color = '#ffd97a', n = 12) {
  const host = document.getElementById('fx');
  if (!host) return;
  for (let i = 0; i < n; i++) {
    const el = document.createElement('i');
    el.className = 'spark';
    el.style.left = x + 'px'; el.style.top = y + 'px';
    el.style.setProperty('--c', color);
    const a = Math.random() * 6.28, d = 24 + Math.random() * 52;
    el.style.setProperty('--dx', Math.cos(a) * d + 'px');
    el.style.setProperty('--dy', (Math.sin(a) * d - 26) + 'px');
    host.appendChild(el);
    fxList.push({ el, t: 0, life: 0.72 });
  }
}
export function ripple(x, z, color = 0xffffff) {
  const g = new THREE.RingGeometry(0.2, 0.4, 20).rotateX(-Math.PI / 2);
  const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, depthWrite: false });
  const r = new THREE.Mesh(g, m);
  r.position.set(x, 0.1, z);
  fxGroup.add(r);
  ripples.push({ r, t: 0 });
}
const ripples = [];
const markers = [];
export function walkMarker(x, z) {
  const geo2 = new THREE.CircleGeometry(0.3, 18).rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo2, new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.9, depthWrite: false }));
  m.position.set(x, 0.08, z);
  fxGroup.add(m);
  markers.push({ m, t: 0 });
}
// ---------------------------------------------------------------- player avatar
let playerObj = null;
export function addPlayer(obj) {
  if (playerObj) entGroup.remove(playerObj);
  playerObj = obj;
  if (obj) entGroup.add(obj);
}
export function playerRef() { return playerObj; }

export function tick(dt, elapsed, S, cb) {
  if (cottageGlow) {
    const k = clamp((SC.state.night - 0.22) / 0.55, 0, 1);
    const flick = 0.9 + Math.sin(elapsed * 7.3) * 0.05 + Math.sin(elapsed * 2.1) * 0.05;
    for (const o of cottageGlow.children) o.material.opacity = k * (o.userData.k || 1) * flick;
  }
  // clouds bob / dying
  for (const [pid, c] of clouds) {
    c.t += dt;
    c.mesh.position.y += Math.sin(c.t * 0.8) * 0.004;
    c.mesh.rotation.y += dt * 0.06;
    if (c.hint.material) c.hint.material.opacity = 0.5 + Math.sin(c.t * 1.1) * 0.05;
    c.ring.material.opacity = 0.17 + Math.sin(c.t * 0.8 + c.phase) * 0.11;
  }
  // machines spin
  for (const [uid, m] of machineRefs) {
    const busy = m.busy;
    for (const s of m.mats) {
      if (!s.o) continue;
      if (busy) {
        if (s.axis === 'x') s.o.rotation.x += dt * s.speed * 3;
        else if (s.axis === 'y') s.o.rotation.y += dt * s.speed * 3;
        else s.o.rotation.z += dt * s.speed * 3;
        if (s.bob) s.o.position.y = (s.baseY || (s.baseY = s.o.position.y)) + Math.sin(elapsed * s.bob * 4) * 0.06;
      } else if (s.bob) {
        s.o.position.y = damp(s.o.position.y, s.baseY || s.o.position.y, 4, dt);
      }
    }
    if (m.obj.userData.flame) {
      const f = m.obj.userData.flame;
      const k = busy ? 1 : 0.35;
      f.scale.set(0.4 * k + Math.sin(elapsed * 14) * 0.05, 0.28 * k * (1 + Math.sin(elapsed * 9) * 0.25), 0.2 * k);
    }
  }
  // animals wander
  for (const [uid, a] of animalRefs) {
    a.t += dt;
    if (!a.moving) {
      if (a.nextMove === undefined || a.t > a.nextMove) {
        a.nextMove = a.t + 2 + Math.random() * 5;
        const ang = Math.random() * 6.28, d = 1 + Math.random() * 3;
        a.tx = a.home.x + Math.cos(ang) * d; a.tz = a.home.z + Math.sin(ang) * d;
        a.moving = true; a.speed = 0.5 + Math.random() * 0.6;
        a.dir = Math.atan2(a.tx - a.x, a.tz - a.z);
      }
    } else {
      const dx = a.tx - a.x, dz = a.tz - a.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.12) { a.moving = false; }
      else {
        const sp = a.speed * dt;
        a.x += dx / d * sp; a.z += dz / d * sp;
        a.dir = Math.atan2(dx, dz);
        a.obj.position.set(a.x, geo.heightAt(a.x, a.z, ownedCellSet) * 0.6, a.z);
        a.obj.rotation.y = damp(a.obj.rotation.y, a.dir, 8, dt);
        a.obj.position.y += Math.abs(Math.sin(a.t * 9)) * 0.05;
        if (a.obj.userData.wings) for (const w of a.obj.userData.wings) w.rotation.y = Math.sin(a.t * 16) * 0.7;
      }
    }
  }
  // fx dom
  for (let i = fxList.length - 1; i >= 0; i--) {
    const f = fxList[i];
    f.t += dt;
    const k = f.t / f.life;
    if (k >= 1) { f.el.remove(); fxList.splice(i, 1); continue; }
    f.el.style.setProperty('--k', k.toFixed(3));
  }
  for (let i = ripples.length - 1; i >= 0; i--) {
    const r = ripples[i];
    r.t += dt;
    const k = r.t / 0.6;
    if (k >= 1) { fxGroup.remove(r.r); r.r.geometry.dispose(); r.r.material.dispose(); ripples.splice(i, 1); continue; }
    r.r.scale.setScalar(0.5 + k * 2.4);
    r.r.material.opacity = 0.75 * (1 - k);
  }
  for (let i = markers.length - 1; i >= 0; i--) {
    const k2 = markers[i].t += dt, kk = k2 / 0.75;
    if (kk >= 1) { fxGroup.remove(markers[i].m); markers[i].m.geometry.dispose(); markers[i].m.material.dispose(); markers.splice(i, 1); continue; }
    markers[i].m.scale.setScalar(0.6 + kk * 1.6);
    markers[i].m.material.opacity = 0.85 * (1 - kk);
  }
  // reveal animations
  for (const [pid, c] of dyingClouds) {
    c.t += dt;
    const k = Math.min(1, c.t / 2.2);
    c.mesh.position.y += dt * 5.5 * k;
    c.mesh.rotation.y += dt * 0.9;
    c.mesh.traverse(o => { if (o.isMesh) { o.material.transparent = true; o.material.opacity = Math.max(0, 0.9 * (1 - k)); } });
    if (c.hint.material) c.hint.material.opacity = 0.5 * (1 - k);
    c.ring.material.opacity = Math.max(0, 0.26 * (1 - k));
    if (k >= 1) {
      propsGroup.remove(c.mesh, c.hint, c.ring);
      c.mesh.traverse(o => { if (o.isMesh && o.material && o.material.dispose) o.material.dispose(); });
      disposeObj(c.mesh);
      c.hint.geometry.dispose(); c.hint.material.dispose();
      c.ring.geometry.dispose(); c.ring.material.dispose();
      dyingClouds.delete(pid);
      c.cb && c.cb();
    }
  }
}

const dyingClouds = new Map();
export function revealPlot(pid, cb) {
  const c = clouds.get(pid);
  if (!c) { cb && cb(); return; }
  clouds.delete(pid);
  dropPick('cloud', pid);
  c.t = 0; c.cb = cb;
  dyingClouds.set(pid, c);
}
let _rainVis = -1;

export function disposeObj(o) {
  o.traverse && o.traverse(x => {
    if (x.isMesh || x.isPoints) {
      if (x.geometry && x.geometry.dispose) x.geometry.dispose();
    }
  });
}
export function clearAll() {
  for (const pid of [...propHolders.keys()]) removePlotProps(pid);
  for (const k of [...cropMeshes.keys()]) removeCropMesh(k);
  pickables.length = 0;
}
export { geo };
