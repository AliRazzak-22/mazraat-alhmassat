import * as C from '../content/index.js';
import * as geo from '../render/geo.js';
import { S, bus, addGold, addXp, addItem, count, restoreEnergy, plotOwned, plotsCount, knownId, currentChapter, chapterProgress } from '../core/state.js';
import { now, mulberry, hash2 } from '../core/util.js';

/* ───────────────────────── chapters / objectives ───────────────────── */
export function chapterDone(id) { return !!S.done[id]; }

export function chapterReady(id) {
  const c = C.chapterById(id);
  if (!c) return false;
  const r = c.requires || {};
  for (const p of r.plots || []) if (!plotOwned(p)) return false;
  for (const x of r.relics || []) if (!S.relics[x]) return false;
  for (const p of r.puzzles || []) if (!S.puzzles[p]) return false;
  return true;
}

export function activeChapter() {
  let cur = C.CHAPTERS[0];
  for (const c of C.CHAPTERS) if (chapterReady(c.id)) cur = c;
  S.chapter = cur.id;
  return cur;
}

export function chapterObjectives(id) {
  const c = C.chapterById(id || S.chapter);
  const out = [];
  const r = c.requires || {};
  for (const p of r.plots || []) out.push({ t: 'افتح «' + plotName(p) + '»', done: plotOwned(p) });
  for (const x of r.relics || []) out.push({ t: 'اعثر على ' + relicName(x), done: !!S.relics[x] });
  for (const p of r.puzzles || []) out.push({ t: 'حلّ لغز «' + (C.PUZZLES[p] ? C.PUZZLES[p].title : p) + '»', done: !!S.puzzles[p] });
  if (!out.length) out.push({ t: c.goal || 'طوّر مزرعتك', done: false });
  return out;
}

export function nextHint() {
  const ch = activeChapter();
  const obj = chapterObjectives(ch.id).filter(o => !o.done);
  if (obj.length) return obj[0].t;
  const pz = nextPuzzle();
  if (pz) return 'لغز ينتظرك في ' + plotName(C.PUZZLES[pz].plot);
  const buyable = geo.PLOT_IDS.find(pid => !plotOwned(pid) && !gateOf(pid) && costOf(pid) <= S.gold);
  if (buyable) return 'استطرح «' + plotName(buyable) + '»';
  return 'ابعِد حرثاً وريّاً — الغابة تراقب';
}

const gateOf = pid => { try { return pidGate(pid); } catch (e) { return null; } };
function pidGate(pid) {
  for (const k in C.PUZZLES) if (C.PUZZLES[k].unlockPlot === pid && !S.puzzles[k]) return C.PUZZLES[k];
  return null;
}
const costOf = pid => (C.PLOT_COST && C.PLOT_COST[pid]) || 0;
export const plotName = pid => (C.PLOTS[pid] && C.PLOTS[pid].name) || pid;
export const relicName = id => (C.RELICS[id] && C.RELICS[id].name) || id;

export function nextPuzzle() {
  for (const id of Object.keys(C.PUZZLES)) {
    const pz = C.PUZZLES[id];
    if (S.puzzles[id]) continue;
    if (plotOwned(pz.plot)) return id;
  }
  return null;
}

export function puzzlesHere(pid) {
  return Object.keys(C.PUZZLES).filter(k => C.PUZZLES[k].plot === pid && !S.puzzles[k]);
}

/* ─────────────────────────── lore / relics ─────────────────────────── */
export function discoverLore(loreId, silent) {
  const L = C.LORE[loreId];
  if (!L) return null;
  if (S.lore[loreId]) return null;
  S.lore[loreId] = { at: now() };
  addXp(C.XP.actions.lore || 12);
  if (!silent) bus.emit('lore', L);
  return L;
}

export function loreHere(pid) {
  const list = (C.loreByPlot && C.loreByPlot[pid]) || [];
  return list.filter(k => !S.lore[k]);
}

export function grantRelic(id, silent) {
  if (!id || !C.RELICS[id] || S.relics[id]) return null;
  S.relics[id] = { at: now() };
  addItem('relic_' + id, 1);
  S.flags['k:relic:' + id] = 1;
  addXp(C.XP.actions.relic || 25);
  if (!silent) bus.emit('relic', C.RELICS[id]);
  return C.RELICS[id];
}

/** called when debris is cleared: buried pages turn up */
export function onClear(pid, kind) {
  const out = { lore: null, puzzle: null, gold: 0 };
  const pend = loreHere(pid);
  if (pend.length && hash2(S.stats.cleared, pend.length, 3) > (kind === 'rock' || kind === 'stump' ? 0.25 : 0.62)) {
    out.lore = discoverLore(pend[0]);
  }
  if (!pend.length) {
    const pz = puzzlesHere(pid)[0];
    if (pz && hash2(pid.length, S.stats.cleared, 9) > 0.6) out.puzzle = pz;
  }
  if (kind === 'stump' && hash2(S.stats.cleared, 11, pid.length) > 0.86) { out.gold = 8 + Math.floor(Math.random() * 22); addGold(out.gold, 'dig'); }
  return out;
}

/* ───────────────────────────── puzzles ─────────────────────────────── */
export function puzzleById(id) { return C.PUZZLES[id] || null; }
export function puzzleOpen(id) {
  const pz = puzzleById(id);
  if (!pz) return { ok: false, why: 'لا لغز' };
  if (S.puzzles[id]) return { ok: false, solved: true };
  if (!plotOwned(pz.plot)) return { ok: false, why: 'افتح الأرض أولًا' };
  return { ok: true, pz };
}

function applyReward(pz, extra) {
  const r = pz.reward || {};
  const out = { gold: 0, lines: (r.lines || []).slice(), relic: null, plot: null };
  if (r.gold) { addGold(r.gold, 'puzzle'); out.gold = r.gold; }
  if (pz.relicId) out.relic = grantRelic(pz.relicId, true) || C.RELICS[pz.relicId];
  if (pz.unlockPlot) out.plot = pz.unlockPlot;
  S.puzzles[pz.id] = { at: now(), choices: extra || null };
  S.stats.puzzles++;
  addXp(C.XP.actions.puzzle || 45);
  restoreEnergy(4);
  bus.emit('puzzleSolved', pz.id, out);
  return out;
}

/**
 * answer shapes by type:
 *   riddle   → option index
 *   decision → option index
 *   sequence → array of glyph names in chosen order
 *   pattern  → array of "r,c" keys (lit cells)
 *   offer    → 'accept' | 'refuse'
 */
export function answer(id, ans) {
  const pz = puzzleById(id);
  if (!pz) return { ok: false, why: 'لا لغز' };
  if (S.puzzles[id]) return { ok: false, solved: true };
  const d = pz.data || {};
  switch (pz.type) {
    case 'riddle': {
      const o = (d.options || [])[ans | 0];
      if (!o) return { ok: false, why: 'اختر جوابًا' };
      if (o.ok) return { ok: true, win: applyReward(pz, ans), explain: d.explain || '', line: o.t };
      return { ok: false, wrong: true, fail: pz.fail || 'جواب خطأ', line: o.t };
    }
    case 'decision': {
      const o = (d.options || [])[ans | 0];
      if (!o) return { ok: false, why: 'قرّر' };
      const e = o.effect || {};
      if (e.gold) addGold(e.gold, 'choice');
      if (e.energy) restoreEnergy(e.energy);
      if (o.ok) return { ok: true, win: applyReward(pz, ans), line: o.t, result: o.result || '' };
      return { ok: false, wrong: true, fail: o.result || pz.fail || 'لم يقبل الحجر', line: o.t, soft: true };
    }
    case 'sequence': {
      const want = d.order || [];
      const got = Array.isArray(ans) ? ans : [];
      if (got.length !== want.length) return { ok: false, wrong: true, fail: 'كمل الترتيب: ' + want.length + ' علامات' };
      for (let i = 0; i < want.length; i++) if (got[i] !== want[i]) return { ok: false, wrong: true, fail: pz.fail || 'الترتيب خطأ' };
      return { ok: true, win: applyReward(pz, got), line: got.join(' ← ') };
    }
    case 'pattern': {
      const sol = (d.solution || []).map(p => p[0] + ',' + p[1]);
      const lit = new Set((Array.isArray(ans) ? ans : []).map(String));
      if (lit.size !== sol.length) return { ok: false, wrong: true, fail: pz.fail || 'الشكل خطأ' };
      for (const s of sol) if (!lit.has(s)) return { ok: false, wrong: true, fail: pz.fail || 'الشكل خطأ' };
      return { ok: true, win: applyReward(pz, sol), line: 'الشكل صح' };
    }
    case 'offer': {
      if (ans === 'refuse') {
        return { ok: false, refused: true, line: (d.lines && d.lines.refuse) || 'رفضت الصفقة', fail: 'الحجر ينتظر قرارًا آخر' };
      }
      const need = d.needs && typeof d.needs === 'object' ? d.needs : null;
      if (need) {
        for (const k in need) if (count(k) < need[k]) return { ok: false, why: 'ما معك ' + ((C.ITEMS[k] || {}).name || k) };
        for (const k in need) { if (!removeSome(k, need[k])) return { ok: false, why: 'ما كفى' }; }
      }
      return { ok: true, win: applyReward(pz, 'accept'), line: (d.lines && d.lines.accept) || 'تمّت الصفقة' };
    }
    default:
      return { ok: true, win: applyReward(pz, ans) };
  }
}
function removeSome(id, n) {
  if (count(id) < n) return false;
  S.inv[id] -= n;
  if (S.inv[id] <= 0) delete S.inv[id];
  bus.emit('inv', id);
  return true;
}

/** a soft puzzle (decision) still grants its unlock even when the "good" answer is refused */
export function forceSolve(id) {
  const pz = puzzleById(id);
  if (!pz || S.puzzles[id]) return null;
  return applyReward(pz, 'forced');
}

export function puzzleProgress() {
  const all = Object.keys(C.PUZZLES);
  return { done: all.filter(k => S.puzzles[k]).length, total: all.length };
}

/* ───────────────────────────── whispers ───────────────────────────── */
let lastWhisper = 0;
export function maybeWhisper(ctx) {
  const t = now();
  if (t - lastWhisper < 42000) return null;
  const list = C.WHISPERS || [];
  if (!list.length) return null;
  const owned = ownedOpenPlots();
  const pool = list.filter(w => {
    if (S.flags['w:' + w.id] && list.length > 12) return false;
    if (w.plot && !owned.includes(w.plot)) return false;
    if (w.when === 'night' && !ctx.night) return false;
    if (w.when === 'rain' && !ctx.rain) return false;
    if (w.when === 'idle' && ctx.moving) return false;
    if (w.when === 'moving' && !ctx.moving) return false;
    return true;
  });
  const src = pool.length ? pool : list;
  const w = src[Math.floor(Math.random() * src.length)];
  lastWhisper = t;
  S.flags['w:' + w.id] = 1;
  bus.emit('whisper', w);
  return w;
}
function ownedOpenPlots() {
  const out = [];
  for (const pid in S.plots) if (S.plots[pid].owned && S.plots[pid].revealed !== false) out.push(pid);
  return out.length ? out : ['p00'];
}

/* ───────────────────────────── dialogue ───────────────────────────── */
export function dialog(id) {
  const d = C.DIALOGS[id];
  if (!d || !d.length) return null;
  return d;
}
export function seenDialog(id) { return !!S.seen['dlg:' + id]; }
export function markDialog(id) { S.seen['dlg:' + id] = 1; }

/** one-shot story beats that fire off state transitions */
export function checkBeats(evt, arg) {
  const map = {
    firstHarvest: 'dlg-first-seed',
    firstMachine: 'dlg-first-mill',
    firstAnimal: 'dlg-first-animal',
    firstBridge: 'dlg-first-bridge',
    plotFive: 'dlg-five-plots'
  };
  const id = map[evt];
  if (!id) return null;
  if (seenDialog(id)) return null;
  const d = dialog(id);
  if (!d) return null;
  markDialog(id);
  return d;
}

/* ───────────────────────────── endings ─────────────────────────────── */
export function endingReady() {
  return plotOwned('p23') && !!S.puzzles['pz-8'];
}
export function ending(kind) {
  const e = C.ENDINGS[kind === 'dark' ? 'dark' : 'good'];
  if (!e) return null;
  if (!S.done['ending:' + kind]) {
    S.done['ending:' + kind] = 1;
    addXp(220);
    addGold(kind === 'dark' ? 400 : 900, 'ending');
    bus.emit('ending', kind, e);
  }
  return e;
}

/* ───────────────────────── story log export ───────────────────────── */
export function log() {
  const chapters = C.CHAPTERS.map(c => ({
    id: c.id, title: c.title, subtitle: c.subtitle, ready: chapterReady(c.id),
    done: !!S.done[c.id], objectives: chapterObjectives(c.id), brief: c.chapterBrief
  }));
  const lore = Object.keys(C.LORE).filter(k => S.lore[k]).map(k => ({ id: k, ...C.LORE[k] }));
  const relics = Object.keys(C.RELICS).filter(k => S.relics[k]).map(k => ({ id: k, ...C.RELICS[k] }));
  const pz = puzzleProgress();
  return { chapters, lore, relics, pz, plots: plotsCount() };
}

export function tickQuest(dtMs, ctx) {
  const ch = activeChapter();
  if (!S.done[ch.id] && chapterReady(ch.id) && (ctx.t % 5000) < dtMs) {
    const obj = chapterObjectives(ch.id);
    if (!obj.length || obj.every(o => o.done)) {
      S.done[ch.id] = 1;
      addGold(60 + 40 * C.CHAPTERS.indexOf(ch), 'chapter');
      addXp(60);
      bus.emit('chapterDone', ch);
    }
  }
  if (ctx && ctx.idle) maybeWhisper(ctx);
}
