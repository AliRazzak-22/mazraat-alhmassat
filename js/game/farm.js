import * as C from '../content/index.js';
import * as W from '../render/world.js';
import * as geo from '../render/geo.js';
import { S, spendEnergy, addXp, addItem, count, removeItem, bus, knownId, plotOwned } from '../core/state.js';
import { now, clamp, mulberry, hash2 } from '../core/util.js';

export const CELL = geo.CELL;
export const keyOf = (x, z) => geo.cellKey(...geo.worldToCell(x, z));
export const cellXY = (key) => { const p = key.split(',').map(Number); return [p[0] * CELL, p[1] * CELL]; };

export const cellGet = (key) => S.cells[key] || null;
export const cellAt = (x, z) => S.cells[keyOf(x, z)] || null;

export function plotCells(pid) {
  return geo.cellsOf(pid)
    .map(c => ({ cx: c[0], cz: c[1], x: c[0] * CELL, z: c[1] * CELL, d: c[2] }))
    .filter(c => !geo.inWater(c.x, c.z, 1.2));
}

export function plotInfluence() {
  const owned = [];
  for (const pid in S.plots) if (S.plots[pid] && S.plots[pid].owned) owned.push(pid);
  const inf = new Map();
  for (const pid of Object.keys(geo.PLOTS)) {
    if (S.plots[pid] && S.plots[pid].owned) continue;
    const P = geo.PLOTS[pid];
    let best = 0;
    for (const op of owned) {
      const O = geo.PLOTS[op];
      if (!O) continue;
      const d = Math.hypot(P.x - O.x, P.z - O.z) - (P.r + O.r) * 0.5;
      best = Math.max(best, clamp(1 - d / 26, 0, 1));
    }
    if (best > 0) inf.set(pid, best);
  }
  return inf;
}

// ------------------------------------------------------------------ debris
export function generateDebris(pid) {
  const P = geo.PLOTS[pid];
  const cells = plotCells(pid);
  const rng = mulberry(P.seed * 7 + 13);
  const n = parseInt(pid.slice(1), 10);
  const deep = n >= 13;
  const out = [];
  let uid = 1;
  const near = (x, z, r) => out.some(d => Math.hypot(d.x - x, d.z - z) < r);
  const kinds = n === 23 ? [['rock', 2]] : n === 0 ? [
    ['weed', 4 + Math.floor(rng() * 3)],
    ['rock', 1 + Math.floor(rng() * 2)],
    ['tree', 1 + Math.floor(rng() * 2)],
    ['stump', 1],
    ['log', 1]
  ] : [
    ['weed', 6 + Math.floor(rng() * 6)],
    ['rock', 2 + Math.floor(rng() * 4)],
    ['tree', (deep ? 4 : 2) + Math.floor(rng() * 3)],
    ['stump', 1 + Math.floor(rng() * 3)],
    ['log', 1 + Math.floor(rng() * 2)]
  ];
  if (deep) kinds.push(['mush', 2 + Math.floor(rng() * 3)]);
  if (n >= 6 && n <= 12) kinds.push(['flower', 2 + Math.floor(rng() * 3)]);
  for (const [t, k] of kinds) {
    for (let i = 0; i < k; i++) {
      for (let tries = 0; tries < 26; tries++) {
        const c = cells[Math.floor(rng() * cells.length)];
        if (!c) break;
        const x = c.x + (rng() - 0.5) * CELL * 0.5, z = c.z + (rng() - 0.5) * CELL * 0.5;
        if (near(x, z, t === 'tree' ? 3.2 : 1.5)) continue;
        if (Math.hypot(x - (n === 0 ? 0 : P.x), z - (n === 0 ? 0 : P.z)) < (n === 0 ? 4.5 : 1)) { }
        if (n === 0 && Math.hypot(x, z) < 5.5) continue;
        out.push({
          uid: uid++, t, k: Math.floor(rng() * 4), x, z, a: rng() * 6.28,
          s: 0.8 + rng() * 0.6, hp: t === 'tree' ? (deep ? 3 : 2) : 1
        });
        break;
      }
    }
  }
  return out;
}

export function ensureDebris(pid) {
  const rec = S.plots[pid];
  if (!rec || !rec.owned) return [];
  if (!rec.debris) { rec.debris = generateDebris(pid); rec.totalDebris = rec.debris.length; }
  return rec.debris;
}
export const debrisIn = (pid) => (S.plots[pid] && S.plots[pid].debris) || [];
export function debrisAt(pid, uid) { return debrisIn(pid).find(d => d.uid === uid) || null; }
export function debrisBlocked(x, z, pid) {
  const list = (S.plots[pid] || {}).debris;
  if (!list) return null;
  for (const d of list) if (Math.hypot(d.x - x, d.z - z) < (d.t === 'tree' ? 1.7 : 1.0)) return d;
  return null;
}
export function plotClearPct(pid) {
  const rec = S.plots[pid];
  if (!rec || !rec.totalDebris) return 1;
  return 1 - debrisIn(pid).length / rec.totalDebris;
}

export function clearDebris(uid, pid) {
  const rec = S.plots[pid];
  if (!rec || !rec.debris) return { ok: false, why: 'لا شيء هنا' };
  const idx = rec.debris.findIndex(d => d.uid === uid);
  if (idx < 0) return { ok: false, why: 'أُزيل' };
  const d = rec.debris[idx];
  const cost = (C.CLEAR_COST[d.t] || 2) * (d.s > 1.15 ? 1.3 : 1);
  if (!spendEnergy(cost)) return { ok: false, why: 'طاقة لا تكفي', need: cost };
  d.hp--;
  if (d.hp > 0) return { ok: true, part: true, kind: d.t };
  rec.debris.splice(idx, 1);
  W.removeDebrisMesh(pid, uid);
  const gain = d.t === 'tree' ? { wood: 2 + Math.floor(d.s * 2) }
    : d.t === 'log' ? { wood: 3, log: 1 }
      : d.t === 'stump' ? { wood: 2 }
        : d.t === 'rock' ? { stone: 1 + (d.s > 1.1 ? 1 : 0) }
          : d.t === 'mush' ? { mushroom: 1 } : { herb: 1 };
  const got = [];
  for (const it in gain) { addItem(it, gain[it]); got.push((C.ITEMS[it] ? C.ITEMS[it].icon : '📦') + ' ' + gain[it]); }
  S.stats.cleared++;
  addXp(C.XP.actions.clear || 2);
  if (hash2(uid, parseInt(pid.slice(1), 10), 5) > 0.9) { addItem('herb', 2); got.push('🌿 2'); }
  bus.emit('cleared', pid);
  return { ok: true, got: got.join('  '), kind: d.t };
}

// ------------------------------------------------------------------ crops
export function stageOf(def, g) {
  if (!def || !def.stages) return 0;
  const s = def.stages;
  if (g >= s[3]) return 3;
  if (g >= s[2]) return 2;
  if (g >= s[1]) return 1;
  return 0;
}
export function cropStage(cell, def) {
  if (!cell || !cell.c) return 0;
  return stageOf(def || C.CROPS[cell.c.id], cell.c.g);
}
export const isRipe = (cell) => !!(cell && cell.c && (() => { const d = C.CROPS[cell.c.id]; return d && cell.c.g >= d.stages[3]; })());
export function ripePct(cell) {
  if (!cell || !cell.c) return 0;
  const def = C.CROPS[cell.c.id];
  return def ? clamp(cell.c.g / def.stages[3], 0, 1) : 0;
}
export function growPct(cell) { return ripePct(cell); }
export function nextStageIn(cell) {
  if (!cell || !cell.c) return 0;
  const def = C.CROPS[cell.c.id];
  if (!def) return 0;
  const g = cell.c.g;
  for (const t of def.stages) if (g < t) return t - g;
  return 0;
}
export function isStalled(cell) {
  if (!cell || !cell.c) return false;
  const def = C.CROPS[cell.c.id];
  return !!(def && def.waterEvery && cell.c.m <= 0 && cell.c.g < def.stages[3]);
}
export function dryPct(cell) {
  if (!cell || !cell.c) return 0;
  const def = C.CROPS[cell.c.id];
  if (!def || !def.waterEvery) return 0;
  return clamp(1 - cell.c.m / def.waterEvery, 0, 1);
}

export function canTill(x, z) {
  const key = keyOf(x, z);
  const p = key.split(',').map(Number);
  const pid = geo.plotOfCell(p[0], p[1]);
  if (!pid || !plotOwned(pid)) return { ok: false, why: 'الأرض ليست ملكك بعد' };
  if (geo.inWater(x, z, 0.4)) return { ok: false, why: 'هنا ماء' };
  const blk = debrisBlocked(x, z, pid);
  if (blk) return { ok: false, why: blk.t === 'tree' ? 'اقطع الشجرة أولاً' : 'أزل العائق أولاً', debris: blk };
  if (S.cells[key] && S.cells[key].s) return { ok: false, why: 'محرثّة بالفعل' };
  return { ok: true, key, pid };
}

export function till(x, z) {
  const r = canTill(x, z);
  if (!r.ok) return r;
  if (!spendEnergy(C.TOOLS.till.energy)) return { ok: false, why: 'طاقة لا تكفي', need: C.TOOLS.till.energy };
  const c = S.cells[r.key] || (S.cells[r.key] = {});
  c.p = r.pid; c.s = 1; c.wet = 0; c.x = x; c.z = z;
  addXp(C.XP.actions.till);
  bus.emit('soil');
  return { ok: true, key: r.key };
}

export function canPlant(key, cropId) {
  const c = S.cells[key];
  if (!c || !c.s) return { ok: false, why: 'لا بد من حرث الأرض أولاً' };
  if (c.c) return { ok: false, why: 'هذه البقعة مزروعة', crop: c.c.id };
  const def = C.CROPS[cropId];
  if (!def) return { ok: false, why: 'بذور غير معروفة' };
  if (def.unlock !== 'start' && !plotOwned(String(def.unlock).replace('plot:', ''))) return { ok: false, why: 'لم تكتشف هذه النبتة بعد' };
  if (count(def.seedItem) < 1) return { ok: false, why: 'نفدت البذور', seed: def.seedItem };
  return { ok: true, def };
}

export function plant(x, z, cropId) {
  const key = keyOf(x, z);
  const r = canPlant(key, cropId);
  if (!r.ok) return r;
  if (!spendEnergy(1)) return { ok: false, why: 'طاقة لا تكفي', need: 1 };
  if (!removeItem(r.def.seedItem, 1)) return { ok: false, why: 'نفدت البذور' };
  const c = S.cells[key];
  c.c = { id: cropId, g: 0, m: r.def.waterEvery ? Math.round(r.def.waterEvery * 1.3) : 0, b: 0, bg: 0 };
  addXp(C.XP.actions.plant);
  W.setCropMesh(key, c, r.def);
  bus.emit('plant', key);
  return { ok: true, key, name: r.def.name };
}

export function canWater(key) {
  const c = S.cells[key];
  if (!c || !c.c) return { ok: false, why: 'لا نبتة هنا' };
  const def = C.CROPS[c.c.id];
  if (!def) return { ok: false, why: 'نبتة غريبة' };
  if (!def.waterEvery) return { ok: false, why: 'هذه النبتة تكتفي بمطر الغابة', done: true };
  if (c.c.g >= def.stages[3]) return { ok: false, why: 'ناضجة — احصدها', ripe: true };
  if (c.c.m > def.waterEvery * 0.7) return { ok: false, why: 'التربة رطبة بما يكفي', damp: true };
  return { ok: true, def };
}
export function water(key) {
  const r = canWater(key);
  if (!r.ok) return r;
  if (!spendEnergy(C.TOOLS.water.energy)) return { ok: false, why: 'طاقة لا تكفي', need: C.TOOLS.water.energy };
  const c = S.cells[key];
  c.c.m = Math.round(r.def.waterEvery * 1.5);
  c.wet = 1;
  addXp(C.XP.actions.water);
  bus.emit('water', key);
  return { ok: true };
}

export function fertilize(key) {
  const c = S.cells[key];
  if (!c || !c.c) return { ok: false, why: 'لا نبتة هنا' };
  if (count('compost') < 1) return { ok: false, why: 'لا سماد عندك' };
  if (!spendEnergy(1)) return { ok: false, why: 'طاقة لا تكفي' };
  removeItem('compost', 1);
  c.c.b = 1; c.c.bg = 20 * 60000;
  addXp(2);
  return { ok: true };
}

export function harvest(x, z) {
  const key = keyOf(x, z);
  const c = S.cells[key];
  if (!c || !c.c) return { ok: false, why: 'لا شيء يُحصد هنا' };
  const def = C.CROPS[c.c.id];
  if (!def) return { ok: false, why: 'نبتة غريبة' };
  if (c.c.g < def.stages[3]) return { ok: false, why: 'لم تنضج بعد' };
  if (!spendEnergy(C.TOOLS.harvest.energy)) return { ok: false, why: 'طاقة لا تكفي', need: C.TOOLS.harvest.energy };
  const rng = mulberry(Math.floor(now() / 7777) + key.length * 31 + c.c.id.length * 7);
  let n = def.yields[0] + Math.floor(rng() * (def.yields[1] - def.yields[0] + 1));
  if (c.c.b && rng() > 0.5) n += 1;
  if (rng() > 0.86) n += 1;
  addItem(def.produceItem, n);
  const extra = [];
  if (def.kind === 'tree' && rng() > 0.7) { addItem(def.seedItem, 1); extra.push('🌱'); }
  S.stats.harvested += n;
  addXp((C.XP.actions.harvest || 4) + (def.tier || 1));
  const icon = (C.ITEMS[def.produceItem] && C.ITEMS[def.produceItem].icon) || '🌿';
  if (def.kind === 'tree') {
    c.c.g = Math.round(def.stages[2] * 0.9);
    c.c.m = def.waterEvery ? Math.round(def.waterEvery * 0.8) : 0;
    W.setCropMesh(key, c, def);
  } else {
    c.c = null;
    if (rng() > 0.75) c.s = 0;
    W.removeCropMesh(key);
  }
  bus.emit('harvest', key, def.id);
  return { ok: true, got: icon + ' ' + n + (extra.length ? '  ' + extra.join(' ') : ''), crop: def.id, n };
}

export function tickCrops(dtMs, raining) {
  if (!dtMs) return 0;
  let changed = 0;
  for (const key in S.cells) {
    const c = S.cells[key];
    if (!c || !c.c) continue;
    const def = C.CROPS[c.c.id];
    if (!def) continue;
    if (def.waterEvery) {
      c.c.m = Math.max(0, c.c.m - dtMs);
      if (raining) c.c.m = Math.max(c.c.m, Math.round(def.waterEvery * 0.85));
      if (c.wet && c.c.m <= 0 && !raining) c.wet = 0;
    }
    if (c.c.bg) { c.c.bg = Math.max(0, c.c.bg - dtMs); if (!c.c.bg) c.c.b = 0; }
    if (c.c.g >= def.stages[3]) continue;
    if (def.waterEvery && c.c.m <= 0) continue;
    const before = stageOf(def, c.c.g);
    const wasRipe = c.c.g >= def.stages[3];
    c.c.g = Math.min(def.stages[3], c.c.g + dtMs * (c.c.b ? 1.5 : 1));
    const after = stageOf(def, c.c.g);
    if (after !== before || (!wasRipe && c.c.g >= def.stages[3])) {
      changed++;
      W.setCropMesh(key, c, def);
      if (c.c.g >= def.stages[3]) bus.emit('ripe', key);
    }
  }
  return changed;
}

export function countRipe() {
  let n = 0;
  for (const key in S.cells) if (isRipe(S.cells[key])) n++;
  return n;
}
export function countThirsty() {
  let n = 0;
  for (const key in S.cells) if (isStalled(S.cells[key])) n++;
  return n;
}
export function harvestAll() {
  const out = [];
  for (const key in S.cells) {
    if (!isRipe(S.cells[key])) continue;
    const [x, z] = cellXY(key);
    const r = harvest(x, z);
    if (r.ok) out.push(r);
  }
  return out;
}
export function waterAll() {
  let n = 0;
  for (const key in S.cells) {
    if (!canWater(key).ok) continue;
    if (!spendEnergy(C.TOOLS.water.energy)) break;
    const c = S.cells[key];
    c.c.m = Math.round(C.CROPS[c.c.id].waterEvery * 1.5);
    c.wet = 1;
    addXp(C.XP.actions.water);
    n++;
  }
  if (n) bus.emit('waterAll', n);
  return n;
}
export function plantNear(x, z, cropId, r = 3.4) {
  let best = null, bd = 1e9;
  for (const key in S.cells) {
    const c = S.cells[key];
    if (!c.s || c.c) continue;
    const [wx, wz] = cellXY(key);
    const d = Math.hypot(wx - x, wz - z);
    if (d < r && d < bd) { bd = d; best = key; }
  }
  if (!best) return { ok: false, why: 'لا بقعة محرثّة قريبة' };
  const [wx, wz] = cellXY(best);
  return plant(wx, wz, cropId);
}
export function tillAround(x, z, n = 1, radius = 3.2) {
  const done = [];
  const keys = Object.keys(S.cells);
  const cand = [];
  for (const pid in S.plots) {
    if (!S.plots[pid].owned) continue;
    for (const c of plotCells(pid)) {
      const key = geo.cellKey(c.cx, c.cz);
      if (S.cells[key] && S.cells[key].s) continue;
      const d = Math.hypot(c.x - x, c.z - z);
      if (d <= radius) cand.push({ x: c.x, z: c.z, d, key });
    }
  }
  cand.sort((a, b) => a.d - b.d);
  for (let i = 0; i < Math.min(n, cand.length); i++) {
    const c = cand[i];
    if (debrisBlocked(c.x, c.z, geo.plotOfCell(...geo.worldToCell(c.x, c.z)))) continue;
    const r = till(c.x, c.z);
    if (r.ok) done.push(r.key);
  }
  return done;
}
