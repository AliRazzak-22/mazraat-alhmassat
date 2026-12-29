import * as C from '../content/index.js';
import { clamp, now, safeLs, hash2 } from './util.js';
import * as GEO from '../render/geo.js';

const KEY = 'mazraat-alhmassat-save-v1';
export let S = null;

export function levelFromXp(xp) {
  const t = C.XP.levelTable;
  let lv = 1;
  for (let i = 0; i < t.length; i++) if (xp >= t[i]) lv = i + 2;
  return Math.min(lv, t.length + 1);
}

export function energyMax(level = S ? S.player.level : 1) {
  return C.ENERGY.base + Math.floor(Math.max(0, level - 1) / C.ENERGY.perLevelsEvery) * C.ENERGY.perLevelGain;
}

export function newGame(name, gender, seed = 1) {
  const g = {
    v: 1, created: now(), lastSeen: now(), playtime: 0,
    day: 1, tod: 0.22,
    gold: C.START.gold || 300,
    player: { name: name || 'راعي الغابة', gender: gender || 'boy', skin: 0, level: 1, xp: 0, x: 0, z: 2.6, energy: C.ENERGY.base, energyAt: now(), runTotal: 0 },
    plots: { p00: { owned: true, openedAt: now() } },
    bridges: {},
    cells: {},
    inv: Object.assign({}, C.START.items || {}),
    animals: [],
    machines: {},
    decor: [],
    relics: {},
    lore: {},
    puzzles: {},
    chapter: 'ch1',
    done: {},
    flags: {},
    weather: { rain: 0, next: now() + 900000 },
    market: { day: 0, seed: seed },
    tool: 'till',
    settings: { quality: null, sfx: 0.75, music: 0.5, muted: false, hints: true, lang: 'ar' },
    stats: { harvested: 0, crafted: 0, sold: 0, earned: 0, spent: 0, cleared: 0, puzzles: 0, distance: 0 },
    seen: {},
    tutorial: { step: 0 },
    uid: 1
  };
  for (const it in g.inv) g.inv[it] = Math.max(1, g.inv[it] | 0);
  return g;
}

export function save() {
  if (!S) return;
  S.lastSeen = now();
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { console.warn('save failed', e); }
}
export function loadGame() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const g = JSON.parse(raw);
    if (!g || !g.player) return null;
    return g;
  } catch (e) { console.warn('load failed', e); return null; }
}
export function hasSave() { try { return !!localStorage.getItem(KEY); } catch (e) { return false; } }
export function wipe() { try { localStorage.removeItem(KEY); } catch (e) { } }
export function adopt(g) { S = g; return S; }

export const ownedPlots = () => Object.keys(S.plots).filter(k => S.plots[k] && S.plots[k].owned);
export const plotOwned = (id) => !!(S.plots[id] && S.plots[id].owned);
export const bridgeBuilt = (id) => !!S.bridges[id];
export const plotsCount = () => ownedPlots().length;

export function canReach(id) {
  const n = parseInt(String(id).slice(1), 10);
  if (Number.isNaN(n)) return true;
  if (n <= 5) return true;
  if (n <= 12) return bridgeBuilt('br1');
  return bridgeBuilt('br1') && bridgeBuilt('br2');
}

export function hasNeighbor(id) {
  const P = GEO.PLOTS[id];
  if (!P) return false;
  for (const other of GEO.PLOT_IDS) {
    if (other === id || !plotOwned(other)) continue;
    const O = GEO.PLOTS[other];
    if (Math.hypot(P.x - O.x, P.z - O.z) < P.r + O.r + 17) return true;
  }
  return false;
}

export function plotUnlockGate(id) {
  const n = parseInt(String(id).slice(1), 10);
  if (Number.isNaN(n) || n === 0) return null;
  for (const pid in C.PUZZLES) {
    const pz = C.PUZZLES[pid];
    if (pz.unlockPlot === id && !S.puzzles[pid]) return { type: 'puzzle', id: pid, plot: pz.plot, name: pz.title || 'لغز' };
  }
  if (id === 'br1') return plotOwned('p05') || plotsCount() >= 4 ? null : { type: 'plot', id: 'p05', name: C.PLOTS.p05 ? C.PLOTS.p05.name : 'p05' };
  if (id === 'br2') return plotOwned('p12') || plotOwned('p11') ? null : { type: 'plot', id: 'p12', name: C.PLOTS.p12 ? C.PLOTS.p12.name : 'p12' };
  if (!hasNeighbor(id)) return { type: 'reach', name: 'قطعة مجاورة' };
  if (n >= 6 && n <= 12 && !bridgeBuilt('br1')) return { type: 'bridge', id: 'br1', name: 'الجسر الأول' };
  if (n >= 13 && !bridgeBuilt('br2')) return { type: 'bridge', id: 'br2', name: 'جسر الجذور' };
  if (n >= 13 && n <= 19 && !S.relics['rel-1']) return { type: 'relic', id: 'rel-1', name: C.RELICS['rel-1'].name };
  if (n >= 20 && !S.relics['rel-4']) return { type: 'relic', id: 'rel-4', name: C.RELICS['rel-4'].name };
  return null;
}

export function plotAvailable(id) { return !plotUnlockGate(id); }

export function gold() { return S.gold; }
export function addGold(n, reason) {
  n = Math.round(n);
  S.gold = Math.max(0, S.gold + n);
  if (n > 0) S.stats.earned += n; else S.stats.spent += -n;
  bus.emit('gold', n, reason);
  return S.gold;
}
export function canAfford(n) { return S.gold >= Math.round(n); }
export function spend(n) {
  n = Math.round(n);
  if (S.gold < n) return false;
  S.gold -= n; S.stats.spent += n;
  bus.emit('gold', -n, 'spend');
  return true;
}

export function count(id) { return S.inv[id] || 0; }
export function addItem(id, n = 1) {
  if (!id) return;
  if (!C.ITEMS[id]) C.ITEMS[id] = { id, name: id, cat: 'material', icon: '📦', sell: 2, tier: 1, desc: '' };
  S.inv[id] = (S.inv[id] || 0) + Math.round(n);
  if (S.inv[id] <= 0) delete S.inv[id];
  bus.emit('inv', id);
}
export function removeItem(id, n = 1) {
  if ((S.inv[id] || 0) < n) return false;
  S.inv[id] -= Math.round(n);
  if (S.inv[id] <= 0) delete S.inv[id];
  bus.emit('inv', id);
  return true;
}
export function hasItems(obj) {
  for (const k in obj) if (count(k) < obj[k]) return false;
  return true;
}
export function takeItems(obj) {
  if (!hasItems(obj)) return false;
  for (const k in obj) removeItem(k, obj[k]);
  return true;
}
export function invValue() {
  let v = 0;
  for (const k in S.inv) v += (C.ITEMS[k] && C.ITEMS[k].sell ? C.ITEMS[k].sell * S.inv[k] : 0);
  return v;
}
export function invSlots() { return Object.keys(S.inv).length; }
export function storageCap() { return 40 + Object.keys(S.machines).length * 2 + count('chest') * 12; }

export function marketPrice(id, qty = 1) {
  const it = C.ITEMS[id];
  if (!it || !it.sell) return 0;
  const d = S.market.day;
  const h = hash2(d + 1, id.charCodeAt(0) * 31 + (id.length * 7), d);
  const wave = C.SELL.priceWave || 0.08;
  let p = it.sell * (1 + (h - 0.5) * 2 * wave);
  const bulk = C.SELL.bulk || {};
  for (const k of [100, 50, 10]) if (qty >= +k && bulk[k]) p *= bulk[k];
  const bonus = decorBonus('sellBonus');
  if (bonus) p *= 1 + bonus;
  return Math.max(1, Math.round(p * qty));
}

export function decorBonus(kind) {
  let best = 0;
  for (const d of S.decor) {
    const def = C.DECOR[d.id];
    if (def && def.bonus && def.bonus[kind]) best += def.bonus[kind];
  }
  return best;
}
export function energyRegenMs() {
  const b = decorBonus('energyRegenMs');
  return Math.max(30000, (C.ENERGY.regenMs || 120000) + (b || 0) * Math.min(6, decorCount()));
}
function decorCount() { return S.decor.length; }

export function energyNow() {
  const p = S.player;
  const mx = energyMax(p.level);
  if (p.energy >= mx) { p.energyAt = now(); return mx; }
  const gain = (now() - p.energyAt) / energyRegenMs();
  p.energy = clamp(p.energy + gain, 0, mx);
  if (p.energy >= mx) p.energyAt = now();
  return p.energy;
}
export function spendEnergy(n) {
  const e = energyNow();
  if (e < n) return false;
  S.player.energy = e - n;
  S.player.energyAt = now();
  bus.emit('energy');
  return true;
}
export function restoreEnergy(n) {
  const p = S.player;
  const mx = energyMax(p.level);
  p.energy = clamp(energyNow() + n, 0, mx);
  p.energyAt = now();
  bus.emit('energy');
}
export function xpBonus() { return 1 + decorBonus('xpGain'); }
export function addXp(n) {
  const before = S.player.level;
  S.player.xp += Math.round(n * xpBonus());
  const lv = levelFromXp(S.player.xp);
  if (lv > before) {
    S.player.level = lv;
    restoreEnergy(energyMax(lv) * 0.35);
    bus.emit('levelup', lv, before);
  } else S.player.level = lv;
  bus.emit('xp');
  return lv;
}
export function xpProgress() {
  const t = C.XP.levelTable;
  const lv = S.player.level;
  const prev = lv <= 1 ? 0 : (t[lv - 2] || 0);
  const next = t[lv - 1] || (prev + 100);
  return { cur: S.player.xp - prev, need: Math.max(1, next - prev), next };
}

export function unlockedCrops() {
  const out = [];
  for (const id in C.CROPS) {
    const c = C.CROPS[id];
    if (c.unlock === 'start') { out.push(id); continue; }
    const pid = String(c.unlock).replace('plot:', '');
    if (plotOwned(pid)) out.push(id);
  }
  return out;
}
export function cropUnlocked(id) {
  const c = C.CROPS[id];
  if (!c) return false;
  if (c.unlock === 'start') return true;
  return plotOwned(String(c.unlock).replace('plot:', ''));
}
export function animalUnlocked(id) {
  const a = C.ANIMALS[id];
  if (!a) return false;
  if (plotsCount() < (a.unlock.plots || 1)) return false;
  for (const n of (a.unlock.needs || [])) if (!knownId(n)) return false;
  if (a.feedItem) {
    const mid = machineForFeed(a.feedItem);
    if (!mid || !machineUnlocked(mid)) return false;
  }
  return true;
}
function countOrKnown(feed) { return !feed || count(feed) > 0; }
function machineForFeed(feed) {
  for (const mid in C.MACHINES) {
    const m = C.MACHINES[mid];
    for (const rk in m.recipes) if (m.recipes[rk].out && m.recipes[rk].out[feed]) return mid;
  }
  return null;
}
export function feedSourceMachine(feed) { return machineForFeed(feed); }
export function knownId(n) {
  if (!n) return false;
  if (n === 'start') return true;
  if (C.CROPS[n]) return cropUnlocked(n);
  if (C.ANIMALS[n]) return plotsCount() >= (C.ANIMALS[n].unlock.plots || 1);
  if (C.ITEMS[n]) return count(n) > 0 || !!S.flags['k:' + n];
  if (String(n).startsWith('machine:')) return !!S.machines[String(n).slice(8).split(':')[0]];
  if (String(n).startsWith('crop:')) return cropUnlocked(String(n).slice(5));
  if (String(n).startsWith('animal:')) return S.animals.some(a => a.id === String(n).slice(7));
  if (String(n).startsWith('plot:')) return plotOwned(String(n).slice(5));
  if (String(n).startsWith('relic:')) return !!S.relics[String(n).slice(6)];
  if (String(n).startsWith('puzzle:')) return !!S.puzzles[String(n).slice(7)];
  if (String(n).startsWith('level:')) return S.player.level >= +String(n).slice(6);
  return !!S.flags['k:' + n];
}
export function machineUnlocked(id) {
  const m = C.MACHINES[id];
  if (!m) return false;
  return knownId(m.unlock === 'start' ? 'start' : m.unlock) || m.unlock === 'start';
}
export function decorUnlocked(id) {
  const d = C.DECOR[id];
  if (!d) return false;
  return d.unlock === 'start' || knownId(d.unlock);
}

export function currentChapter() {
  const ch = C.CHAPTERS;
  let cur = ch[0];
  for (const c of ch) {
    const need = (c.requires && c.requires.plots) || [];
    if (need.every(p => plotOwned(p))) cur = c;
  }
  S.chapter = cur.id;
  return cur;
}
export function chapterProgress(id) {
  const c = C.CHAPTERS.find(x => x.id === id);
  if (!c) return { done: 0, total: 0 };
  const plots = ((c.requires && c.requires.plots) || []);
  const done = plots.filter(p => plotOwned(p)).length;
  return { done, total: plots.length };
}

export function newUid() { return S.uid++; }

const busMap = new Map();
export const bus = {
  on(ev, fn) { if (!busMap.has(ev)) busMap.set(ev, new Set()); busMap.get(ev).add(fn); return () => busMap.get(ev).delete(fn); },
  emit(ev, a, b) { const s = busMap.get(ev); if (s) for (const f of s) { try { f(a, b); } catch (e) { console.warn(e); } } }
};

export function offlineSummary(ms) { return ms; }

export function tickClock(dtMs) {
  const DAY_MS = 12 * 60 * 1000;
  S.tod += dtMs / DAY_MS;
  if (S.tod >= 1) { S.tod -= 1; S.day++; S.market.day = S.day; }
  S.playtime += dtMs;
}

export function timeLabel() {
  const t = S.tod;
  const mins = Math.floor(t * 24 * 60);
  let h = Math.floor(mins / 60), m = mins % 60;
  const ap = h < 12 ? 'ص' : 'م';
  h = h % 12; if (h === 0) h = 12;
  return `${h}:${String(m).padStart(2, '0')} ${ap}`;
}
