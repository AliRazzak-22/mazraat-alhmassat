import * as C from '../content/index.js';
import * as geo from '../render/geo.js';
import * as W from '../render/world.js';
import { S, spend, canAfford, addItem, removeItem, hasItems, takeItems, count, addGold, addXp, marketPrice, spendEnergy, bus, knownId, plotOwned, machineUnlocked, newUid, decorUnlocked } from '../core/state.js';
import { now, clamp } from '../core/util.js';

export function machineSlots(def, level) {
  return Math.max(1, Math.round((def.slots || 2) + (level - 1)));
}
export function machineSpeed(def, level) {
  return Math.pow(0.9, Math.max(0, (level || 1) - 1));
}
export function machineUpgradeCost(def, level) {
  const arr = def.upgradeCost || [];
  return Math.round(arr[Math.max(0, Math.min(2, level - 1))] || 1000);
}
export function machinesOf(id) {
  return Object.keys(S.machines).map(k => S.machines[k]).filter(m => m.id === id);
}
export function machineCount(id) { return machinesOf(id).length; }

export function craftTime(rec, def, level) {
  return Math.max(4000, Math.round((rec.ms || 120000) * machineSpeed(def, level)));
}

export function placeMachine(id, x, z) {
  const def = C.MACHINES[id];
  if (!def) return { ok: false, why: 'آلة غير معروفة' };
  if (!machineUnlocked(id)) return { ok: false, why: 'لم تُفتح هذه الآلة بعد' };
  if (!canAfford(def.cost)) return { ok: false, why: 'ذهب لا يكفي', need: def.cost };
  const key = geo.cellKey(...geo.worldToCell(x, z));
  const p = key.split(',').map(Number);
  const pid = geo.plotOfCell(p[0], p[1]);
  if (!pid || !plotOwned(pid)) return { ok: false, why: 'ابْنِ على أرضك' };
  if (Math.hypot(x, z) < 3.2 && pid === 'p00') return { ok: false, why: 'قريب من الكوخ' };
  if (S.cells[key] && S.cells[key].c) return { ok: false, why: 'البقعة مزروعة' };
  for (const k in S.machines) if (Math.hypot(S.machines[k].x - x, S.machines[k].z - z) < 2.4) return { ok: false, why: 'قريب من آلة أخرى' };
  for (const pid2 in S.plots) {
    if (!S.plots[pid2].debris) continue;
    for (const d of S.plots[pid2].debris) if (Math.hypot(d.x - x, d.z - z) < 1.8) return { ok: false, why: 'أزل العوائق أولاً' };
  }
  if (!spend(def.cost)) return { ok: false, why: 'ذهب لا يكفي' };
  const uid = 'm' + newUid();
  S.machines[uid] = { id, level: 1, x, z, pid, queue: [], made: 0 };
  W.addMachine(id, uid, x, z, def.model, 1);
  S.cells[key] = S.cells[key] || {};
  S.cells[key].block = 1;
  addXp(C.XP.actions.buy || 1);
  bus.emit('machineBuilt', uid);
  return { ok: true, uid };
}

export function placeDecor(id, x, z) {
  const def = C.DECOR[id];
  if (!def) return { ok: false, why: 'غير معروف' };
  if (!canAfford(def.cost)) return { ok: false, why: 'ذهب لا يكفي', need: def.cost };
  const p = geo.worldToCell(x, z);
  const pid = geo.plotOfCell(p[0], p[1]);
  if (!pid || !plotOwned(pid)) return { ok: false, why: 'ضعها على أرضك' };
  if (!spend(def.cost)) return { ok: false, why: 'ذهب لا يكفي' };
  const uid = 'd' + newUid();
  S.decor.push({ uid, id, x, z, pid });
  W.addDecorMesh(id, uid, x, z);
  bus.emit('decorPlaced', uid);
  return { ok: true, uid };
}

export function removeDecor(uid) {
  const i = S.decor.findIndex(d => d.uid === uid);
  if (i < 0) return { ok: false };
  const d = S.decor[i];
  S.decor.splice(i, 1);
  addGold(Math.round((d.cost || 0) / 2), 'refund');
  W.removeDecorMesh(uid);
  bus.emit('decorRemoved', uid);
  return { ok: true };
}

export function recipesFor(uid) {
  const m = S.machines[uid];
  if (!m) return [];
  const def = C.MACHINES[m.id];
  if (!def) return [];
  const out = [];
  for (const rk in def.recipes) {
    const r = def.recipes[rk];
    out.push({
      rk, def: r, time: craftTime(r, def, m.level),
      can: hasItems(r.in) && r.needsPlayerLevel <= S.player.level,
      locked: r.needsPlayerLevel > S.player.level,
      need: r.in
    });
  }
  return out;
}

export function queueLen(uid) {
  const m = S.machines[uid];
  if (!m) return 0;
  return (m.queue || []).length;
}
export function freeSlot(uid) {
  const m = S.machines[uid];
  if (!m) return false;
  const def = C.MACHINES[m.id];
  return queueLen(uid) < machineSlots(def, m.level);
}

export function startCraft(uid, rk, times = 1) {
  const m = S.machines[uid];
  if (!m) return { ok: false, why: 'آلة غير موجودة' };
  const def = C.MACHINES[m.id];
  const rec = def && def.recipes[rk];
  if (!rec) return { ok: false, why: 'وصفة غير معروفة' };
  times = clamp(times | 0 || 1, 1, 8);
  let started = 0, why = '';
  for (let i = 0; i < times; i++) {
    if (!freeSlot(uid)) { why = 'الطابور ممتلئ'; break; }
    if (!hasItems(rec.in)) { why = 'مكونات ناقصة'; break; }
    if (rec.needsPlayerLevel > S.player.level) { why = 'مستواك غير كافٍ'; break; }
    takeItems(rec.in);
    const dur = craftTime(rec, def, m.level);
    const last = m.queue[m.queue.length - 1];
    const base = last ? last.end : now();
    m.queue.push({ rk, start: base, end: base + dur });
    if (!started) bus.emit('craftStart', uid, rk);
    started++;
  }
  if (!started) return { ok: false, why: why || 'لا يمكن' };
  return { ok: true, n: started, uid };
}

export function cancelCraft(uid, idx = 0) {
  const m = S.machines[uid];
  if (!m || !m.queue.length) return { ok: false };
  const it = m.queue.splice(idx, 1)[0];
  const def = C.MACHINES[m.id];
  const rec = def && def.recipes[it.rk];
  if (rec) for (const k in rec.in) addItem(k, rec.in[k]);
  bus.emit('craftCancel', uid);
  return { ok: true };
}

export function upgradeMachine(uid) {
  const m = S.machines[uid];
  if (!m) return { ok: false, why: 'لا آلة' };
  const def = C.MACHINES[m.id];
  if (m.level >= 4) return { ok: false, why: 'أقصى تطوير' };
  const cost = machineUpgradeCost(def, m.level);
  if (!canAfford(cost)) return { ok: false, why: 'ذهب لا يكفي', need: cost };
  if (!spend(cost)) return { ok: false, why: 'ذهب لا يكفي' };
  m.level++;
  const ref = W.machineAt(uid);
  if (ref) ref.level = m.level;
  bus.emit('upgrade', uid, m.level);
  addXp(12);
  return { ok: true, level: m.level };
}

export function collectDone(uid) {
  const m = S.machines[uid];
  if (!m) return [];
  const def = C.MACHINES[m.id];
  const out = [];
  while (m.queue.length && now() >= m.queue[0].end) {
    const it = m.queue.shift();
    const rec = def && def.recipes[it.rk];
    if (!rec) continue;
    const got = [];
    for (const k in rec.out) {
      let n = rec.out[k];
      if (m.level >= 4 && Math.random() > 0.7) n += 1;
      addItem(k, n);
      got.push((C.ITEMS[k] ? C.ITEMS[k].icon : '📦') + ' ' + n);
    }
    m.made = (m.made || 0) + 1;
    S.stats.crafted += 1;
    addXp(rec.xp || 6);
    out.push({ rk: it.rk, got: got.join('  ') });
    bus.emit('craftDone', uid, it.rk);
  }
  return out;
}

export function tickMachines() {
  let n = 0;
  for (const uid in S.machines) n += collectDone(uid).length; // auto-collect into inventory
  for (const uid in S.machines) {
    const m = S.machines[uid];
    const ref = W.machineAt(uid);
    if (ref) {
      ref.busy = !!(m.queue && m.queue.length);
      if (ref.obj && ref.obj.userData.spin) for (const s of ref.obj.userData.spin) if (s.bob && !s.baseY) s.baseY = s.o.position.y;
    }
  }
  return n;
}

export function nextDone(uid) {
  const m = S.machines[uid];
  if (!m || !m.queue || !m.queue.length) return 0;
  return Math.max(0, m.queue[0].end - now());
}

export function machineLabel(uid) {
  const m = S.machines[uid];
  if (!m) return '';
  const def = C.MACHINES[m.id];
  if (!m.queue.length) return '';
  const it = m.queue[0];
  const rec = def.recipes[it.rk];
  const outName = Object.keys(rec.out).map(k => (C.ITEMS[k] ? C.ITEMS[k].name : k)).join(' + ');
  return outName;
}

export function sellableItems() {
  const out = [];
  for (const k in S.inv) {
    const it = C.ITEMS[k];
    if (!it || !it.sell || S.inv[k] <= 0) continue;
    out.push({ id: k, n: S.inv[k], price: marketPrice(k, 1) });
  }
  return out;
}

export function sellItem(id, n = 1) {
  const it = C.ITEMS[id];
  if (!it || !it.sell) return { ok: false, why: 'لا يُباع' };
  if (count(id) < n) return { ok: false, why: 'لا تملك الكمية' };
  const total = marketPrice(id, n);
  removeItem(id, n);
  addGold(total, 'sell');
  S.stats.sold += n;
  addXp(1);
  bus.emit('sell', id, n, total);
  return { ok: true, gold: total, n };
}

export function sellAll(cat) {
  let gold = 0, items = 0;
  for (const k in S.inv) {
    const it = C.ITEMS[k];
    if (!it || !it.sell) continue;
    if (cat && it.cat !== cat) continue;
    if (it.cat === 'seed' || it.cat === 'feed') continue;
    const n = S.inv[k];
    if (n <= 0) continue;
    gold += marketPrice(k, n);
    items += n;
    delete S.inv[k];
  }
  if (gold) {
    addGold(gold, 'sell');
    S.stats.sold += items;
    bus.emit('sellAll', items, gold);
  }
  return { gold, items };
}
