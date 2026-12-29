import * as C from '../content/index.js';
import * as geo from '../render/geo.js';
import * as W from '../render/world.js';
import { S, spend, canAfford, plotOwned, bridgeBuilt, plotUnlockGate, addGold, addItem, addXp, bus, plotsCount, restoreEnergy } from '../core/state.js';
import { now } from '../core/util.js';
import { ensureDebris, plotClearPct } from './farm.js';

export function plotCost(pid) {
  const base = C.PLOT_COST[pid] || 0;
  return Math.round(base);
}

export function plotInfo(pid) {
  const meta = C.PLOTS[pid] || { name: pid, tag: 'الغابة', blurb: '' };
  const owned = plotOwned(pid);
  const gate = owned ? null : plotUnlockGate(pid);
  const cost = plotCost(pid);
  return {
    pid, meta, owned, gate, cost,
    name: meta.name, tag: meta.tag, blurb: meta.blurb,
    afford: canAfford(cost),
    clear: owned ? plotClearPct(pid) : 0,
    seed: (C.PLOT_REWARD[pid] || {}).seed || null,
    relic: (C.PLOT_REWARD[pid] || {}).relic || null
  };
}

export function buyPlot(pid, silent) {
  if (plotOwned(pid)) return { ok: false, why: 'أرضك بالفعل' };
  const gate = plotUnlockGate(pid);
  if (gate) return { ok: false, why: gateReason(gate), gate };
  const cost = plotCost(pid);
  if (!spend(cost)) return { ok: false, why: 'ذهب لا يكفي', need: cost };
  S.plots[pid] = { owned: true, openedAt: now(), revealed: false };
  addXp(C.XP.actions.newPlot || 30);
  bus.emit('plotBought', pid);
  return { ok: true, cost, pid };
}

export function gateReason(g) {
  if (!g) return '';
  if (g.type === 'bridge') return 'لا بد من بناء ' + (g.name || 'جسر') + ' للعبور';
  if (g.type === 'relic') return 'تحتاج ' + (g.name || 'أثراً') + ' قبل الدخول';
  if (g.type === 'puzzle') return 'لغز «' + (g.name || '') + '» يغلق هذه الأرض';
  if (g.type === 'reach') return 'لا بد أن تفتح أرضاً مجاورة أولاً';
  return 'مقفولة';
}

export function bridgeInfo(id) {
  const b = geo.BRIDGES[id];
  if (!b) return null;
  const cost = C.PLOT_COST[id] || 1200;
  const gate = plotUnlockGate(id);
  const P = C.PLOTS[id] || {};
  return { id, built: bridgeBuilt(id), cost, afford: canAfford(cost), gate, name: P.name || 'جسر', tag: P.tag || 'الجسر', blurb: P.blurb || '' };
}

export function buildBridge(id) {
  const info = bridgeInfo(id);
  if (!info) return { ok: false, why: 'لا جسر هنا' };
  if (info.built) return { ok: false, why: 'الجسر قائم' };
  if (info.gate) return { ok: false, why: gateReason(info.gate), gate: info.gate };
  if (!spend(info.cost)) return { ok: false, why: 'ذهب لا يكفي', need: info.cost };
  S.bridges[id] = { built: true, at: now() };
  addXp(C.XP.actions.newPlot || 30);
  bus.emit('bridgeBuilt', id);
  return { ok: true, id };
}

export function grantPlotRewards(pid) {
  const r = C.PLOT_REWARD[pid];
  const out = { seed: null, lore: null, relic: null, gold: 0 };
  if (!r) return out;
  if (r.seed && C.CROPS[r.seed]) {
    const def = C.CROPS[r.seed];
    out.seed = { id: r.seed, name: def.name, icon: (C.ITEMS[def.produceItem] || {}).icon || '🌱' };
    addItem(def.seedItem, 4 + Math.floor(Math.random() * 3));
    S.flags['seen:' + r.seed] = 1;
  }
  const lores = C.loreByPlot && C.loreByPlot[pid];
  if (lores && lores.length) {
    for (const k of lores) if (!S.lore[k]) { S.lore[k] = { at: now() }; out.lore = k; }
  } else if (r.lore && C.LORE[r.lore] && !S.lore[r.lore]) {
    S.lore[r.lore] = { at: now() }; out.lore = r.lore;
  }
  if (r.relic && !S.relics[r.relic]) {
    S.relics[r.relic] = { at: now() };
    out.relic = r.relic;
    addItem('relic_' + r.relic, 1);
  }
  if (r.gold) { addGold(r.gold, 'plot'); out.gold = r.gold; }
  if (pid === 'p23') { addItem('heart_seed', 1); out.heart = true; }
  return out;
}

export function revealPlot(pid, done) {
  ensureDebris(pid);
  W.revealPlot(pid, () => {
    const rec = S.plots[pid];
    if (rec) rec.revealed = true;
    done && done();
  });
}

export function refreshWorldFromState() {
  for (const pid in S.plots) {
    if (!S.plots[pid].owned) continue;
    ensureDebris(pid);
    W.buildPlotProps(pid, S.plots[pid].debris || []);
    const list = S.plots[pid].debris || [];
    for (const d of list) { if (!W.pickables.some(p => p.kind === 'debris' && p.id === d.uid)) { } }
  }
}

export function zoneOf(pid) {
  const n = parseInt(String(pid).slice(1), 10);
  if (Number.isNaN(n)) return 'water';
  if (n <= 5) return 'clearing';
  if (n <= 12) return 'orchard';
  if (n <= 19) return 'deep';
  return 'high';
}

export function nextSuggestedPlot() {
  let best = null, bp = 1e18;
  for (const pid of geo.PLOT_IDS) {
    if (pid === 'br1' || pid === 'br2') continue;
    const i = plotInfo(pid);
    if (i.owned) continue;
    if (i.gate) continue;
    const p = i.cost;
    if (p <= S.gold * 1.6 && p < bp) { bp = p; best = pid; }
  }
  if (best) return best;
  for (const bid of ['br1', 'br2']) {
    const b = bridgeInfo(bid);
    if (b && !b.built && !b.gate && b.cost <= S.gold * 1.6) return bid;
  }
  return null;
}
