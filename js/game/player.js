import * as THREE from '../../vendor/three.module.js';
import * as MK from '../render/meshes.js';
import * as SC from '../render/scene.js';
import * as W from '../render/world.js';
import * as geo from '../render/geo.js';
import * as C from '../content/index.js';
import * as farm from './farm.js';
import { S, bus, energyNow, addItem, count, plotOwned, knownId, addXp } from '../core/state.js';
import { clamp, lerp, damp, now, fmt, fmtTime } from '../core/util.js';

const CELL = geo.CELL;
const P = {
  obj: null, parts: null, x: 0, z: 0, dir: 0, face: 0,
  speed: 3.0, runSpeed: 5.4, moving: false, running: false,
  goal: null, act: null, actT: 0, actDur: 0.55, acting: false,
  animT: 0, bob: 0, toolKind: 'till', seed: null, footT: 0,
  manual: { x: 0, z: 0 }, busy: false, lastCell: null
};
export { P };

const listeners = [];
export function onGoalDone(fn) { listeners.push(fn); }

export function create(gender = 'boy', skin = 0, x = 0, z = 2.6) {
  const g = MK.characterMesh(gender, skin);
  P.obj = g;
  g.scale.setScalar(1.3);
  P.parts = g.userData || {};
  P.x = x; P.z = z;
  W.addPlayer(g);
  setTool(P.toolKind, true);
  return g;
}

export function isBusy() { return P.acting || P.busy; }
export function pos() { return { x: P.x, z: P.z }; }

/* ───────────────────────────── tools ───────────────────────────── */
export function setTool(kind, silent) {
  if (kind === 'plant') {
    P.toolKind = 'plant';
  } else if (C.TOOLS[kind]) {
    P.toolKind = (C.TOOLS[kind].action || kind);
  } else {
    P.toolKind = kind;
  }
  S.tool = P.toolKind;
  const hold = P.parts && P.parts.toolHold;
  if (hold) {
    while (hold.children.length) { const c = hold.children[0]; hold.remove(c); c.traverse(o => o.isMesh && o.geometry && o.geometry.dispose()); }
    const tk = P.toolKind === 'clean' ? 'weeder' : P.toolKind === 'plant' ? 'seed' : P.toolKind;
    if (tk !== 'none') {
      const t = MK.toolMesh(tk);
      t.position.set(0, -0.1, 0.1);
      t.scale.setScalar(0.75);
      hold.add(t);
    }
  }
  if (!silent) bus.emit('tool', P.toolKind);
}

export function setSeed(cropId) {
  P.seed = cropId;
  if (cropId) setTool('plant');
  bus.emit('seed', cropId);
}

/* ─────────────────────────── navigation ────────────────────────── */
function walkable(x, z) {
  if (geo.onBridge(x, z)) return true;
  if (geo.inWater(x, z, -0.25)) return false;
  const [cx, cz] = geo.worldToCell(x, z);
  const pid = geo.plotOfCell(cx, cz);
  if (pid && plotOwned(pid)) return true;
  if (pid) return false;
  return false;
}
/** nearest walkable point around (x,z) — spiral sample, cheap */
function nearestWalkable(x, z, maxR = 5.5) {
  if (walkable(x, z)) return { x, z };
  for (let r = 0.5; r <= maxR; r += 0.45) {
    const n = Math.max(6, Math.round(r * 7));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + r;
      const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      if (walkable(px, pz)) return { x: px, z: pz };
    }
  }
  return null;
}

/** last owned tile along the line from the farmer to (x,z) — stops at the fence */
function edgeToward(x, z) {
  const dx = x - P.x, dz = z - P.z;
  for (let t = 0.85; t > 0.05; t -= 0.1) {
    const px = P.x + dx * t, pz = P.z + dz * t;
    if (walkable(px, pz)) return { x: px, z: pz };
  }
  return null;
}

export function goTo(x, z, opts = {}) {
  const w = nearestWalkable(x, z, opts.maxR || 6.5) || edgeToward(x, z);
  if (!w) return false;
  P.goal = { x: w.x, z: w.z, run: opts.run !== false, quiet: !!opts.quiet };
  P.act = opts.act || null;
  P.moving = true; P.running = !!opts.run;
  return true;
}

/** stand next to a world point and perform `act` on arrival */
export function approachAnd(x, z, act, opts = {}) {
  const back = opts.dist || 1.15;
  let dx = x - P.x, dz = z - P.z;
  const d = Math.hypot(dx, dz) || 1;
  let tx = x - (dx / d) * Math.min(back, d * 0.8);
  let tz = z - (dz / d) * Math.min(back, d * 0.8);
  if (d < back * 0.8) { tx = x; tz = z; }
  let stand = nearestWalkable(tx, tz, 4.5) || nearestWalkable(x, z, 6.5) || edgeToward(x, z);
  if (!stand) return false;
  P.goal = { x: stand.x, z: stand.z, run: true, to: { x, z } };
  P.act = act;
  P.moving = true; P.running = true;
  return true;
}

export function stop() { P.goal = null; P.act = null; P.moving = false; P.acting = false; P.busy = false; }

/* manual movement (keyboard / gamepad) */
export function moveVec(dx, dz, run) {
  const l = Math.hypot(dx, dz);
  if (l < 0.001) { P.manual.x = 0; P.manual.z = 0; return; }
  P.manual.x = dx / l; P.manual.z = dz / l;
  P.manual.run = !!run;
  P.goal = null; P.moving = true;
}

/* ─────────────────────────── command ─────────────────────────── */
export function screenOf(x, z, y = 0.9) {
  const cam = SC.getCamera();
  if (!cam) return { x: 0, y: 0 };
  const v = new THREE.Vector3(x, y, z).project(cam);
  return { x: (v.x * 0.5 + 0.5) * window.innerWidth, y: (-v.y * 0.5 + 0.5) * window.innerHeight };
}

/** the single entry point for "player tapped the world" */
export function command(wx, wz) {
  if (P.busy) return;
  const hit = W.pick(wx, wz);
  if (hit) {
    if (Math.hypot(hit.x - P.x, hit.z - P.z) > 3.2) { W.walkMarker(hit.x, hit.z); SC.CAM.follow = true; }
    if (!approachAnd(hit.x, hit.z, () => resolvePick(hit, wx, wz))) fail('ما أوصل لهناك');
    return;
  }
  const key = farm.keyOf(wx, wz);
  const cell = S.cells[key];
  const pid = plotOfPoint(wx, wz);
  if (pid && !plotOwned(pid)) { bus.emit('wantPlot', pid); return; }
  if (Math.hypot(wx - P.x, wz - P.z) > 3.0) W.walkMarker(wx, wz);
  if (!approachAnd(wx, wz, () => resolveCell(key, wx, wz))) fail('ما أوصل لهناك');
}

function plotOfPoint(x, z) {
  const [cx, cz] = geo.worldToCell(x, z);
  return geo.plotOfCell(cx, cz);
}

/* ───────────────────────── actions ───────────────────────────── */
function toast(x, z, text, color) {
  const s = screenOf(x, z);
  W.popText(s.x, s.y, text, color);
}

function fail(why, x, z) {
  if (why) { toast(x || P.x, z || P.z, why, '#ff9a8a'); bus.emit('uiError', why); }
}

function resolvePick(hit, wx, wz) {
  const extra = hit.extra || {};
  switch (hit.kind) {
    case 'debris': {
      const r = farm.clearDebris(hit.id, extra.pid);
      if (!r.ok) return fail(r.why, hit.x, hit.z);
      if (r.part) {
        toast(hit.x, hit.z, '✂️ ' + (r.kind === 'tree' ? 'بقي شوي' : 'تحرّك'), '#ffe6a0');
        W.ripple(hit.x, hit.z, 0xffe0a0);
        bus.emit('hitDebris', hit.id);
      } else {
        toast(hit.x, hit.z, r.got || 'أُزيل', '#b9f5a0');
        const s = screenOf(hit.x, hit.z); W.burst(s.x, s.y, '#c8e59b', 14);
      }
      bus.emit('worldChanged');
      return;
    }
    case 'cloud': { bus.emit('wantPlot', hit.id); return; }
    case 'machine': { bus.emit('openMachine', hit.id); return; }
    case 'animal': {
      bus.emit('petAnimal', hit.id);
      toast(hit.x, hit.z, '🐾', '#ffe6a0');
      return;
    }
    case 'decor': {
      const def = C.DECOR[extra.did] || {};
      toast(hit.x, hit.z, (def.icon || '🏺') + ' ' + (def.name || 'زينة'), '#cfe6ff');
      return;
    }
    case 'cottage': { bus.emit('home'); return; }
    case 'heart': { bus.emit('heartTree'); return; }
    case 'bridge':
    case 'bridgeSite': { bus.emit('wantBridge', hit.id); return; }
    default: break;
  }
  return resolveCell(farm.keyOf(wx, wz), wx, wz);
}

function resolveCell(key, wx, wz) {
  const cell = S.cells[key];
  const pid = plotOfPoint(wx, wz);
  if (pid && !plotOwned(pid)) { bus.emit('wantPlot', pid); return; }

  // ripe crop always wins
  if (cell && cell.c) {
    const def = C.CROPS[cell.c.id];
    if (def && farm.ripePct(cell) >= 1) return doHarvest(key);
    if (def && farm.isStalled(cell)) return doWater(key);
    if (def) { toast(wx, wz, '🌱 ' + Math.round(farm.growPct(cell) * 100) + '%', '#bfe6a0'); return; }
  }
  if (cell && cell.s && !cell.c) {
    if (P.seed && count(C.CROPS[P.seed] ? C.CROPS[P.seed].seedItem : '') > 0) return doPlant(key);
    const unlocked = unlockedSeedCrop();
    if (unlocked) { setSeed(unlocked); return doPlant(key); }
    return doTill(key);
  }
  switch (P.toolKind) {
    case 'till': return doTill(key);
    case 'water': return doWater(key);
    case 'harvest': return doHarvest(key);
    case 'clean': case 'weeder': return bus.emit('wantPlot', pid || null);
    default: {
      const unlocked = unlockedSeedCrop();
      if (cell && cell.s && unlocked) { setSeed(unlocked); return doPlant(key); }
      return doTill(key);
    }
  }
}

function unlockedSeedCrop() {
  const list = C ? Object.keys(C.CROPS).filter(id => knownId('crop:' + id) || C.CROPS[id].unlock === 'start') : [];
  for (const id of list) { const it = C.CROPS[id].seedItem; if (it && count(it) > 0) return id; }
  return null;
}

const ACTION_ANIM = { till: 0.62, plant: 0.5, water: 0.55, harvest: 0.6 };

function runAct(name, fn, x, z) {
  P.acting = true; P.actT = 0; P.actDur = ACTION_ANIM[name] || 0.55;
  P.pending = () => {
    const r = fn();
    if (r && r.ok === false) fail(r.why, x, z);
    else bus.emit('worldChanged');
    P.acting = false; P.pending = null;
  };
}

function doTill(key) {
  const [cx, cz] = key.split(',').map(Number);
  const [x, z] = geo.cellToWorld(cx, cz);
  runAct('till', () => {
    const r = farm.till(x, z);
    if (r.ok) { const s = screenOf(x, z); W.burst(s.x, s.y, '#a98a5f', 10); toast(x, z, '⛏️', '#ffd9a0'); }
    return r;
  }, x, z);
}
function doPlant(key) {
  const [cx, cz] = key.split(',').map(Number);
  const [x, z] = geo.cellToWorld(cx, cz);
  const cropId = P.seed || unlockedSeedCrop();
  runAct('plant', () => {
    const r = farm.plant(x, z, cropId);
    if (r.ok) { const s = screenOf(x, z); W.burst(s.x, s.y, '#8fd36a', 8); toast(x, z, (C.ITEMS[C.CROPS[cropId].seedItem] || {}).icon || '🌱', '#bfe6a0'); }
    return r;
  }, x, z);
}
function doWater(key) {
  const [cx, cz] = key.split(',').map(Number);
  const [x, z] = geo.cellToWorld(cx, cz);
  runAct('water', () => {
    const r = farm.water(key);
    if (r.ok) { const s = screenOf(x, z); W.burst(s.x, s.y, '#8ecbff', 12); W.ripple(x, z, 0x9ed2ff); toast(x, z, '💧', '#bfe4ff'); }
    return r;
  }, x, z);
}
function doHarvest(key) {
  const [cx, cz] = key.split(',').map(Number);
  const [x, z] = geo.cellToWorld(cx, cz);
  runAct('harvest', () => {
    const r = farm.harvest(x, z);
    if (r.ok) {
      const s = screenOf(x, z);
      W.burst(s.x, s.y, '#ffe08a', 18);
      toast(x, z, r.got || '🌾', '#ffe6a0');
    }
    return r;
  }, x, z);
}

/* batch helpers used by long-press / keys */
export function harvestAround() {
  let n = 0;
  for (const key in S.cells) {
    const c = S.cells[key];
    if (!c || !c.c) continue;
    if (!C.CROPS[c.c.id] || farm.ripePct(c) < 1) continue;
    if (Math.hypot((c.x || 0) - P.x, (c.z || 0) - P.z) > 6.5) continue;
    if (farm.harvest(c.x, c.z).ok) n++;
    if (n >= 12) break;
  }
  if (n) bus.emit('worldChanged');
  return n;
}
export function waterAround() {
  let n = 0;
  for (const key in S.cells) {
    const c = S.cells[key];
    if (!c || !c.c) continue;
    if (Math.hypot((c.x || 0) - P.x, (c.z || 0) - P.z) > 6.5) continue;
    if (farm.water(key).ok) n++;
    if (n >= 12) break;
  }
  if (n) bus.emit('worldChanged');
  return n;
}

/* ─────────────────────────── per-frame ────────────────────────── */
export function update(dt) {
  if (!P.obj) return;
  /* من يقف خارج أرضه لا يملك اتجاهاً مسموحاً واحدًا — كان يجمد بصمت.
     ينسحب لأقرب البلاط المسموح بدل أن يبقى العالم يدور وهو واقف. */
  if (!walkable(P.x, P.z)) {
    const rescue = nearestWalkable(P.x, P.z, 9) || nearestWalkable(0, 2.6, 14) || null;
    if (rescue) { P.x = rescue.x; P.z = rescue.z; P.goal = null; P.act = null; }
  }
  let vx = 0, vz = 0;
  const speed = (P.manual.run ? P.runSpeed : P.speed);

  if (P.acting) {
    P.actT += dt;
    animateAction(clamp(P.actT / P.actDur, 0, 1));
    if (P.actT >= P.actDur && P.pending) { const f = P.pending; P.pending = null; f(); }
  } else if (P.goal) {
    const dx = P.goal.x - P.x, dz = P.goal.z - P.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.14) {
      const act = P.act, to = P.goal.to;
      P.goal = null; P.act = null; P.moving = false;
      if (act) { faceTo(to); act(); }
      else for (const f of listeners) { try { f(); } catch (e) { } }
    } else {
      P.running = !!P.goal.run && d > 1.2;
      vx = dx / d; vz = dz / d;
    }
  } else if (Math.abs(P.manual.x) + Math.abs(P.manual.z) > 0.001) {
    vx = P.manual.x; vz = P.manual.z;
    P.moving = true;
  } else {
    P.moving = false;
  }

  if (vx || vz) {
    const sp = (P.running ? P.runSpeed : P.speed) * (P.acting ? 0 : 1);
    let nx = P.x + vx * sp * dt, nz = P.z + vz * sp * dt;
    if (walkable(nx, nz)) { P.x = nx; P.z = nz; }
    else {
      /* الانزلاق كان يفحص المحور المتحرّك وحده، ثم يقرّب المحور الآخر من
         الهدف بلا فحص — فتلكّؤ خطوة عند السياج كان يزحزح الفلاح شويّة شويّة
         خارج أرضه إلى أن يصير كل اتجاه ممنوعاً، فيقف في العراء للأبد بلا خطأ. */
      const gz = damp(P.z, P.goal ? P.goal.z : P.z, 3, dt);
      const gx = damp(P.x, P.goal ? P.goal.x : P.x, 3, dt);
      if (walkable(nx, P.z) && walkable(nx, gz)) { P.x = nx; P.z = gz; }
      else if (walkable(P.x, nz) && walkable(gx, nz)) { P.x = gx; P.z = nz; }
      else if (walkable(nx, P.z)) { P.x = nx; }
      else if (walkable(P.x, nz)) { P.z = nz; }
      else if (P.goal) { P.goal = null; P.act = null; P.moving = false; }
    }
    P.face = Math.atan2(vx, vz);
    S.stats.distance += sp * dt / CELL;
    P.footT += dt * (P.running ? 2.6 : 1.7);
    if (P.footT > 1) { P.footT = 0; bus.emit('footstep'); }
  }

  if (P.moving && !P.acting) { P.animT += dt * (P.running ? 12 : 8); P.bob = Math.abs(Math.sin(P.animT)) * (P.running ? 0.09 : 0.05); }
  else { P.animT += dt * 2.2; P.bob = damp(P.bob, 0, 8, dt); }

  const h = geo.heightAt(P.x, P.z, W.getOwnedCells());
  P.obj.position.set(P.x, h + P.bob, P.z);
  P.obj.rotation.y = damp(P.obj.rotation.y, P.face, 12, dt);
  if (!P.acting) animateWalk();

  if (SC.CAM.follow !== false) SC.focusOn(damp(SC.CAM.tx, P.x, 4.2, dt), damp(SC.CAM.tz, P.z, 4.2, dt));
}

function faceTo(t) {
  const dx = (t ? t.x : P.x) - P.x, dz = (t ? t.z : P.z) - P.z;
  if (Math.abs(dx) + Math.abs(dz) > 0.05) P.face = Math.atan2(dx, dz);
}

function animateWalk() {
  const u = P.parts;
  if (!u) return;
  const sw = P.moving ? (P.running ? 0.85 : 0.55) : 0.06;
  const s = Math.sin(P.animT) * sw;
  if (u.legL) u.legL.rotation.x = s;
  if (u.legR) u.legR.rotation.x = -s;
  if (u.armL) u.armL.rotation.x = -s * 0.8;
  if (u.armR) u.armR.rotation.x = s * 0.8;
  if (u.torso) {
    u.torso.rotation.z = Math.sin(P.animT * 0.5) * (P.moving ? 0.05 : 0.012);
    u.torso.position.y = P.moving ? Math.abs(Math.sin(P.animT)) * 0.045 : 0;
  }
  if (u.head) u.head.rotation.y = Math.sin(P.animT * 0.32) * (P.moving ? 0.12 : 0.28);
}

function animateAction(k) {
  const u = P.parts;
  if (!u) return;
  const e = Math.sin(k * Math.PI);
  if (u.armR) { u.armR.rotation.x = -1.5 * e; u.armR.rotation.z = 0.3 * e; }
  if (u.armL) u.armL.rotation.x = 0.5 * e;
  if (u.torso) { u.torso.rotation.x = 0.32 * e; u.torso.position.y = -0.05 * e; }
  if (u.head) u.head.rotation.x = 0.28 * e;
  if (u.legL) u.legL.rotation.x = 0.16 * e;
  if (u.legR) u.legR.rotation.x = -0.16 * e;
}

export function placeAt(x, z) {
  P.x = x; P.z = z; P.goal = null; P.act = null; P.moving = false;
  if (P.obj) { const h = geo.heightAt(x, z, W.getOwnedCells()); P.obj.position.set(x, h, z); }
}

/* energy-aware helpers used by UI */
export function energyLeft() { return Math.floor(energyNow()); }
export function costOf(action) {
  const t = C.TOOLS[action];
  return t ? (t.energy || 1) : 1;
}
export function sellHandful(id, n) {
  if (!count(id)) return 0;
  const take = Math.min(n, count(id));
  return take;
}

/* idle whisper timer + auto-follow of the camera target */
let idleT = 0;
export function tickIdle(dt) {
  idleT += P.moving || P.acting ? 0 : dt;
  if (idleT > 22) { idleT = 0; bus.emit('idle', P.x, P.z); }
}

export function restoreFrom(S2) {
  const p = S2.player;
  P.toolKind = S2.tool || 'till';
  setTool(P.toolKind, true);
  placeAt(p.x || 0, p.z || 2.6);
}

export function savePos() {
  S.player.x = P.x; S.player.z = P.z;
}
