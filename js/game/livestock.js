import * as C from '../content/index.js';
import * as geo from '../render/geo.js';
import * as W from '../render/world.js';
import { S, spend, canAfford, addItem, removeItem, count, addXp, bus, newUid, animalUnlocked, decorBonus, plotsCount, plotOwned, ownedPlots } from '../core/state.js';
import { now, clamp, mulberry, hash2, fmt } from '../core/util.js';

const MAX_PENDING = 3;          // how many un-fed cycles pile up before an animal stops
const PENDING_BONUS = 0.7;      // unfed produce is worth less

function defOf(a) { return C.ANIMALS[a.id] || null; }

function homeSpot(id) {
  const rng = mulberry(hash2(id.length * 977, S.animals.length + 3, 21));
  const owned = ownedPlots();
  const pid = owned[Math.min(owned.length - 1, Math.floor(rng() * owned.length))] || 'p00';
  const cells = geo.cellsOf(pid);
  if (!cells.length) return { x: 0, z: 4 };
  for (let i = 0; i < 40; i++) {
    const c = cells[Math.floor(rng() * cells.length)];
    const x = c[0] * geo.CELL + (rng() - 0.5) * 1.2;
    const z = c[1] * geo.CELL + (rng() - 0.5) * 1.2;
    if (geo.inWater(x, z, 0.5)) continue;
    if (Math.hypot(x, z) < 3.4) continue;
    let clash = false;
    for (const m of Object.values(S.machines)) if (Math.hypot(m.x - x, m.z - z) < 2.2) clash = true;
    for (const a of S.animals) if (Math.hypot(a.x - x, a.z - z) < 1.2) clash = true;
    if (!clash) return { x, z, pid };
  }
  const c = cells[0];
  return { x: c[0] * geo.CELL, z: c[1] * geo.CELL, pid };
}

export function animalList() { return S.animals; }
export function animalOf(uid) { return S.animals.find(a => a.uid === uid) || null; }
export function countOf(id) { return S.animals.filter(a => a.id === id).length; }

export function buyAnimal(id) {
  const def = C.ANIMALS[id];
  if (!def) return { ok: false, why: 'حيوان غير معروف' };
  if (!animalUnlocked(id)) return { ok: false, why: 'لم يُفتح بعد' };
  const n = countOf(id);
  const cost = Math.round(def.cost * Math.pow(1.18, n));
  if (!canAfford(cost)) return { ok: false, why: 'ذهب لا يكفي', need: cost };
  if (S.animals.length >= penCap()) return { ok: false, why: 'الحظيرة ممتلئة — افتح أرضاً أو ابنِ حظيرة' };
  if (!spend(cost)) return { ok: false, why: 'ذهب لا يكفي' };
  const spot = homeSpot(id);
  const uid = 'a' + newUid();
  const happy = clamp(0.55 + decorBonus('happy') * 0.08 + (def.happy && def.happy.decor ? def.happy.decor * 0.05 : 0), 0.4, 1.35);
  const rec = {
    uid, id, x: spot.x, z: spot.z, pid: spot.pid, happy,
    fedAt: now(), produceAt: now() + def.cycle, pending: 0, born: now(), pets: 0
  };
  S.animals.push(rec);
  W.addAnimal(uid, id, spot.x, spot.z, def.model, def.size);
  addXp(C.XP.actions.buy || 1);
  bus.emit('animalBought', uid, id);
  return { ok: true, uid, cost };
}

export function sellAnimal(uid) {
  const i = S.animals.findIndex(a => a.uid === uid);
  if (i < 0) return { ok: false, why: 'لا يوجد' };
  const a = S.animals[i];
  const def = defOf(a) || { cost: 100 };
  W.removeAnimal(uid);
  S.animals.splice(i, 1);
  const back = Math.round(def.cost * 0.4);
  addItem('feed_' + (a.id === 'cow' ? 'total' : 'grain'), 1);
  bus.emit('animalGone', uid);
  return { ok: true, back };
}

export function penCap() {
  const plots = plotsCount();
  const fences = S.decor.filter(d => (C.DECOR[d.id] || {}).kind === 'fence').length;
  return Math.min(40, 4 + Math.max(0, plots - 1) * 2 + Math.floor(fences / 3) * 2);
}

export function cycleMs(def, happy = 1) {
  const h = clamp(happy, 0.5, 1.5);
  return Math.max(20000, Math.round((def.cycle || 120000) / (0.75 + h * 0.35)));
}

export function feedOne(uid) {
  const a = animalOf(uid);
  if (!a) return { ok: false, why: 'لا حيوان' };
  const def = defOf(a);
  const need = def.feedPerCycle || 1;
  if (!def.feedItem) return { ok: false, why: 'لا يحتاج علفًا' };
  if (a.pending >= MAX_PENDING) return { ok: true, idle: true };
  if (count(def.feedItem) < need) return { ok: false, why: 'علف ناقص: ' + def.feedItem, need };
  removeItem(def.feedItem, need);
  a.fedAt = now();
  a.produceAt = now() + cycleMs(def, a.happy);
  addXp(C.XP.actions.animalFeed || 2);
  bus.emit('animalFed', uid);
  return { ok: true };
}

export function collectOne(uid) {
  const a = animalOf(uid);
  if (!a) return { ok: false, why: 'لا حيوان' };
  const def = defOf(a);
  if (a.pending <= 0) return { ok: false, why: 'لا شيء بعد' };
  const got = [];
  const n = a.pending;
  const factor = a.fedFresh ? 1 : PENDING_BONUS;
  const main = def.produceItem;
  const qty = Math.max(1, Math.round(n * (1 + (a.happy - 1) * 0.6)));
  addItem(main, qty);
  got.push(iconOf(main) + ' ' + qty);
  let bonus = 0;
  if (def.extraProduce && def.extraProduce.item) {
    for (let i = 0; i < n; i++) {
      if (Math.random() < (def.extraProduce.chance || 0.2) * (0.7 + a.happy * 0.5)) bonus++;
    }
    if (bonus) { addItem(def.extraProduce.item, bonus); got.push(iconOf(def.extraProduce.item) + ' ' + bonus); }
  }
  a.pending = 0;
  a.produceAt = now() + cycleMs(def, a.happy);
  a.fedFresh = false;
  addXp((def.xp || 3) * n);
  S.stats.harvested += qty + bonus;
  bus.emit('animalCollected', uid, got.join(' '));
  return { ok: true, got: got.join('  '), n };
}

function iconOf(id) { return (C.ITEMS[id] || {}).icon || '🥚'; }

export function readyCount() { return S.animals.filter(a => a.pending > 0).length; }
export function pendingTotal() { let n = 0; for (const a of S.animals) n += (a.pending || 0); return n; }
export function collectPending() {
  const got = [];
  for (const a of S.animals) {
    if (!a.pending) continue;
    const r = collectOne(a.uid);
    if (r && r.ok && r.got) got.push(r.got);
  }
  return got;
}
export function feedNeed() {
  const map = {};
  for (const a of S.animals) {
    const def = defOf(a);
    if (!def || !def.feedItem) continue;
    if (a.pending >= MAX_PENDING) continue;
    map[def.feedItem] = (map[def.feedItem] || 0) + (def.feedPerCycle || 1);
  }
  return map;
}
export function feedAll() {
  let n = 0;
  for (const a of S.animals) if (feedOne(a.uid).ok) n++;
  return n;
}
export function collectAll() {
  let n = 0, list = [];
  for (const a of S.animals) {
    if (a.pending > 0) { const r = collectOne(a.uid); if (r.ok) { n++; list.push(r.got); } }
  }
  return { n, list };
}
export function pet(uid) {
  const a = animalOf(uid);
  if (!a) return;
  a.pets = (a.pets || 0) + 1;
  a.happy = clamp((a.happy || 1) + 0.02, 0.4, 1.5);
  if (a.pets % 6 === 0) addXp(1);
}

/** time-based production, works for offline catch-up too */
export function tickLivestock(dtMs) {
  let changed = 0;
  for (const a of S.animals) {
    const def = defOf(a);
    if (!def) continue;
    const ref = W.animalRef(a.uid);
    if (ref && ref.obj && ref.obj.userData) { /* ref used for anim hooks */ }
    if (a.pending >= MAX_PENDING) continue;
    let guard = 0;
    while (now() >= a.produceAt && a.pending < MAX_PENDING && guard++ < 400) {
      a.pending++;
      a.fedFresh = now() - a.fedAt < cycleMs(def, a.happy) * 1.2;
      a.produceAt += cycleMs(def, a.happy);
      changed++;
    }
    if (now() > a.produceAt) a.produceAt = now() + cycleMs(def, a.happy) * 0.4;
  }
  return changed;
}

/** rebuild the herd meshes after loading a save */
export function restoreLivestock() {
  for (const a of S.animals) {
    const def = defOf(a) || { model: 'chicken', size: 0.55 };
    W.addAnimal(a.uid, a.id, a.x, a.z, def.model, def.size);
    const ref = W.animalRef(a.uid);
    if (ref) ref.ready = a.pending > 0;
  }
}

export function markReady(uid) {
  const ref = W.animalRef(uid);
  if (ref) ref.ready = true;
}

export function summary() {
  const byId = {};
  for (const a of S.animals) byId[a.id] = (byId[a.id] || 0) + 1;
  return Object.keys(byId).map(id => ({ id, n: byId[id], name: (C.ANIMALS[id] || {}).name || id }));
}
