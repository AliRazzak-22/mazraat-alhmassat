import * as BASE from './base.js';
import { mulberry } from '../core/util.js';

const PLOT_IDS = (() => {
  const a = [];
  for (let i = 0; i <= 23; i++) a.push('p' + String(i).padStart(2, '0'));
  return a.concat(['br1', 'br2']);
})();
const PLOT_SET = new Set(PLOT_IDS);
const clone = (o) => JSON.parse(JSON.stringify(o));

function mergeTable(baseObj, richObj) {
  const out = {};
  for (const k in baseObj) out[k] = clone(baseObj[k]);
  if (richObj && typeof richObj === 'object') {
    for (const k in richObj) {
      const v = richObj[k];
      if (v && typeof v === 'object' && !Array.isArray(v)) out[k] = { ...(out[k] || {}), ...clone(v), id: (v.id || (out[k] && out[k].id) || k) };
      else if (v !== undefined && v !== null) out[k] = v;
    }
  }
  return out;
}

function fallbackItem(id, cat) {
  return { id, name: id, cat: cat || 'material', icon: '📦', sell: 4, tier: 1, desc: '' };
}

async function tryImport(path) {
  try {
    const m = await import(path);
    return m && Object.keys(m).length ? m : null;
  } catch (e) {
    console.warn('[content] falling back for', path, e && e.message);
    return null;
  }
}

const rich = await tryImport('./data.js');
const storyRich = await tryImport('./story.js');

export const ITEMS = mergeTable(BASE.ITEMS, rich && rich.ITEMS);
export const CROPS = mergeTable(BASE.CROPS, rich && rich.CROPS);
export const ANIMALS = mergeTable(BASE.ANIMALS, rich && rich.ANIMALS);
export const MACHINES = mergeTable(BASE.MACHINES, rich && rich.MACHINES);
export const DECOR = mergeTable(BASE.DECOR, rich && rich.DECOR);
export const TOOLS = mergeTable(BASE.TOOLS, rich && rich.TOOLS);

export const PLOT_COST = { ...BASE.PLOT_COST, ...(rich && rich.PLOT_COST && typeof rich.PLOT_COST === 'object' ? rich.PLOT_COST : {}) };
export const PLOT_REWARD = mergeTable(BASE.PLOT_REWARD, rich && rich.PLOT_REWARD);
export const ENERGY = { ...BASE.ENERGY, ...(rich && rich.ENERGY && typeof rich.ENERGY === 'object' ? rich.ENERGY : {}) };
export const SELL = { ...BASE.SELL, ...(rich && rich.SELL && typeof rich.SELL === 'object' ? rich.SELL : {}) };
export const XP = { ...BASE.XP, ...(rich && rich.XP && typeof rich.XP === 'object' ? rich.XP : {}) };
export const CLEAR_COST = { ...BASE.CLEAR_COST, ...(rich && rich.CLEAR_COST && typeof rich.CLEAR_COST === 'object' ? rich.CLEAR_COST : {}) };
export const START = { ...BASE.START, ...(rich && rich.START && typeof rich.START === 'object' ? rich.START : {}) };
export const SHOP = (rich && rich.SHOP && rich.SHOP.tabs) ? rich.SHOP : BASE.SHOP;

if (!Array.isArray(ENERGY.drinks) && ENERGY.drinks) {
  const d = {};
  for (const k in ENERGY.drinks) d[k] = Number(ENERGY.drinks[k]) || 5;
  ENERGY.drinks = d;
} else if (!ENERGY.drinks) ENERGY.drinks = { potion_mint: 6 };
if (!Array.isArray(XP.levelTable) || XP.levelTable.length < 10) XP.levelTable = BASE.XP.levelTable;
XP.levelTable = XP.levelTable.map((v, i) => Math.max(1, Math.round(Number(v) || 40 * (i + 1))));
for (let i = 1; i < XP.levelTable.length; i++) if (XP.levelTable[i] <= XP.levelTable[i - 1]) XP.levelTable[i] = XP.levelTable[i - 1] + 10;
XP.actions = { ...BASE.XP.actions, ...(XP.actions || {}) };

export const PLOT_TIME = [0, 120, 180, 260, 340, 460, 900, 1500, 2400, 3800, 6200, 9800, 15000, 24000, 40000, 62000, 96000, 150000, 230000, 320000, 420000, 520000, 640000, 760000];

function num(v, d) { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : d; }
function num0(v, d) { const n = Number(v); return Number.isFinite(n) && n >= 0 ? n : d; }

// ---- repair pass: never let a bad reference take the game down ----
for (const id in ITEMS) {
  const it = ITEMS[id];
  if (!it) { delete ITEMS[id]; continue; }
  it.id = id;
  it.name = it.name || id;
  it.cat = it.cat || 'material';
  it.icon = it.icon || '📦';
  it.tier = num0(it.tier, 1);
  if (it.sell !== null && it.sell !== undefined) it.sell = num(it.sell, 2);
}
const needItem = (id, cat) => { if (!ITEMS[id]) { ITEMS[id] = fallbackItem(id, cat); console.warn('[content] missing item repaired:', id); } return ITEMS[id]; };

for (const id in CROPS) {
  const c = CROPS[id];
  if (!c) { delete CROPS[id]; continue; }
  c.id = id;
  c.produceItem = c.produceItem || (ITEMS[id] ? id : id + '_produce');
  needItem(c.produceItem, 'produce');
  c.seedItem = c.seedItem || id + '_seed';
  needItem(c.seedItem, 'seed');
  ITEMS[c.seedItem].cat = 'seed';
  c.kind = c.kind === 'tree' ? 'tree' : 'annual';
  c.model = c.model || 'stalk';
  c.color = /^#[0-9a-f]{6}$/i.test(c.color) ? c.color : '#8fbf6a';
  c.tall = num(c.tall, c.kind === 'tree' ? 1.4 : 0.8);
  if (!Array.isArray(c.stages) || c.stages.length !== 4 || !num(c.stages[0], 0)) c.stages = BASE.CROPS[id] ? BASE.CROPS[id].stages : [60000, 150000, 250000, 380000];
  c.stages = c.stages.map((s, i) => Math.max(i ? c.stages[i - 1] + 1000 : 1000, num(s, 60000 * (i + 1))));
  c.waterEvery = c.waterEvery === null || c.waterEvery === 0 ? null : num(c.waterEvery, 300000);
  if (!Array.isArray(c.yields)) c.yields = BASE.CROPS[id] ? BASE.CROPS[id].yields : [2, 3];
  c.yields = [num(Math.min(c.yields[0], c.yields[1]), 2), num(Math.max(c.yields[0], c.yields[1]), 3)];
  c.seedCost = num(c.seedCost, Math.max(8, (ITEMS[c.produceItem].sell || 8) * c.yields[0] * 0.45));
  c.xp = num(c.xp, 3);
  c.unlock = c.unlock === 'start' || (PLOT_SET.has(String(c.unlock).replace('plot:', ''))) ? (c.unlock === 'start' ? 'start' : 'plot:' + String(c.unlock).replace('plot:', '')) : (BASE.CROPS[id] ? BASE.CROPS[id].unlock : 'start');
  c.name = c.name || id;
  if (!ITEMS[c.produceItem].name || ITEMS[c.produceItem].name === c.produceItem) ITEMS[c.produceItem].name = c.name;
}

for (const id in ANIMALS) {
  const a = ANIMALS[id];
  if (!a) { delete ANIMALS[id]; continue; }
  a.id = id;
  a.name = a.name || id;
  a.cost = num(a.cost, 400);
  a.cycle = num(a.cycle, 300000);
  a.xp = num(a.xp, 4);
  a.size = num(a.size, 0.7);
  a.feedPerCycle = num0(a.feedPerCycle, 1);
  if (a.feedItem) needItem(a.feedItem, 'feed');
  a.produceItem = needItem(a.produceItem || id + '_produce', 'produce').id;
  if (a.extraProduce && a.extraProduce.item) needItem(a.extraProduce.item, 'produce');
  a.unlock = a.unlock || { plots: 1, needs: [] };
  a.unlock.plots = num0(a.unlock.plots, 1);
  a.unlock.needs = Array.isArray(a.unlock.needs) ? a.unlock.needs.filter(Boolean) : [];
  a.model = a.model || 'chicken';
}

for (const id in MACHINES) {
  const m = MACHINES[id];
  if (!m) { delete MACHINES[id]; continue; }
  m.id = id;
  m.name = m.name || id;
  m.cost = num(m.cost, 800);
  m.slots = Math.round(num(m.slots, 2));
  m.model = m.model || 'mill';
  if (!Array.isArray(m.upgradeCost) || m.upgradeCost.length !== 3) m.upgradeCost = [Math.round(m.cost * 0.8), Math.round(m.cost * 1.8), Math.round(m.cost * 3.6)];
  m.upgradeCost = m.upgradeCost.map((c, i) => num(c, m.cost * (i + 1)));
  const recs = {};
  const src = m.recipes || {};
  for (const rk in src) {
    const r = src[rk];
    if (!r || !r.in || !r.out) continue;
    const inp = {}; let bad = false; let inVal = 0;
    for (const i in r.in) {
      const n = Math.round(num(r.in[i], 1));
      if (n <= 0) continue;
      needItem(i); inp[i] = n; inVal += (ITEMS[i].sell || 3) * n;
    }
    const outp = {};
    for (const i in r.out) {
      const n = Math.round(num(r.out[i], 1));
      if (n <= 0) continue;
      needItem(i); outp[i] = n;
    }
    if (!Object.keys(inp).length || !Object.keys(outp).length) bad = true;
    if (bad) continue;
    recs[rk] = {
      id: rk, in: inp, out: outp,
      ms: num(r.ms, 120000),
      xp: num(r.xp, 5),
      needsPlayerLevel: Math.round(num0(r.needsPlayerLevel, 1)),
      value: outVal(outp) - inVal
    };
  }
  m.recipes = recs;
  if (!Object.keys(m.recipes).length) { console.warn('[content] machine without recipes:', id); m.recipes = BASE.MACHINES[id] ? clone(BASE.MACHINES[id].recipes) : {}; }
  for (const rk in m.recipes) {
    const r = m.recipes[rk];
    r.ms = num(r.ms, 120000);
    r.needsPlayerLevel = Math.round(num0(r.needsPlayerLevel, 1));
    r.in = r.in || {}; r.out = r.out || {};
    for (const i in r.in) needItem(i);
    for (const i in r.out) needItem(i);
  }
  m.unlock = m.unlock || 'start';
}

function outVal(outp) {
  let v = 0;
  for (const i in outp) v += (ITEMS[i].sell || 3) * outp[i];
  return v;
}

for (const id in DECOR) {
  const d = DECOR[id];
  if (!d) { delete DECOR[id]; continue; }
  d.id = id;
  d.name = d.name || id;
  d.cost = num(d.cost, 200);
  d.kind = d.kind || 'statue';
  d.bonus = d.bonus || {};
  d.unlock = d.unlock || 'start';
}
for (const id in TOOLS) {
  const t = TOOLS[id];
  t.energy = num(t.energy, 2);
  t.action = t.action || id;
  t.name = t.name || id;
}
for (const pid of PLOT_IDS) if (!Number.isFinite(PLOT_COST[pid])) PLOT_COST[pid] = BASE.PLOT_COST[pid] || 500;
for (const pid in PLOT_REWARD) {
  const r = PLOT_REWARD[pid];
  if (r.seed && !CROPS[r.seed]) { console.warn('[content] unknown reward seed', r.seed, 'in', pid); r.seed = null; }
  r.gold = num0(r.gold, 0);
}

// ---------------- story ----------------
const SD = storyRich || {};
export const INTRO = Array.isArray(SD.INTRO) && SD.INTRO.length ? SD.INTRO : [
  { art: 'road', text: 'في آخر الطريق الترابي، توقّف الباص الذي لا يذهب أحدٌ إليه.' },
  { art: 'letter', text: 'في يدي ورقة مطويّة: «قطعة أرض وسط الغابة… سعر لا يُصدَّق».' },
  { art: 'hut', text: 'لا مال في جيبي، ولا مستقبل في المدينة. بقيت الغابة.' }
];
export const CHAPTERS = Array.isArray(SD.CHAPTERS) && SD.CHAPTERS.length ? SD.CHAPTERS : [
  { id: 'ch1', title: 'الفأس الأول', subtitle: 'بداية الكدّ', goal: 'افتح قطعتين وازرع شيئاً تأكله الغابة.', requires: { plots: ['p00'] } }
];
export const PLOTS = (() => {
  const out = {};
  for (const pid of PLOT_IDS) {
    const s = (SD.PLOTS && SD.PLOTS[pid]) || {};
    out[pid] = {
      id: pid,
      name: s.name || (pid === 'br1' ? 'الجسر الشمالي' : pid === 'br2' ? 'جسر الجذور' : 'قطعة ' + pid.slice(1)),
      tag: s.tag || 'الغابة',
      blurb: s.blurb || 'قطعة أرض تنتظر من يعمرها.',
      whisperId: s.whisperId || null
    };
  }
  return out;
})();
export const LORE = (() => {
  const out = {};
  const src = SD.LORE || {};
  for (const k in src) {
    const l = src[k];
    if (!l || !l.text) continue;
    out[k] = { id: k, title: l.title || 'ورقة قديمة', text: l.text, plot: PLOT_SET.has(l.plot) ? l.plot : 'p01', chapter: l.chapter || 'ch1' };
  }
  let i = 1;
  for (const pid of PLOT_IDS.slice(1, 24)) {
    const key = 'lore-' + String(i).padStart(2, '0');
    if (!out[key]) out[key] = { id: key, title: 'خربشة على لحاء', text: '«لا تحفر أكثر مما تحتاج. الغابة تسمع عدد الضربات.»', plot: pid, chapter: 'ch1' };
    i++;
  }
  return out;
})();
export const PUZZLES = (() => {
  const out = {};
  const src = SD.PUZZLES || {};
  const TYPES = new Set(['riddle', 'sequence', 'pattern', 'decision', 'offer']);
  for (const k in src) {
    const p = src[k];
    if (!p || !TYPES.has(p.type) || !p.data || !PLOT_SET.has(p.plot)) continue;
    out[k] = {
      id: k, plot: p.plot, chapter: p.chapter || 'ch1', title: p.title || 'لغز', brief: p.brief || '',
      type: p.type, data: p.data, hint: p.hint || '', hint2: p.hint2 || '', fail: p.fail || 'ليس بعد… الغابة لا تقتنع.',
      reward: p.reward || {}, unlockPlot: PLOT_SET.has(p.unlockPlot) ? p.unlockPlot : null, relicId: p.relicId || null
    };
  }
  const plotList = Object.keys(out).map(k => out[k].plot);
  for (const k in out) if (out[k].unlockPlot && plotList.includes(out[k].unlockPlot) && out[out[k].unlockPlot] !== out[k]) out[k].unlockPlot = null;
  return out;
})();
export const DIALOGS = (() => {
  const out = {};
  const src = SD.DIALOGS || {};
  for (const k in src) {
    const arr = src[k];
    if (!Array.isArray(arr)) continue;
    out[k] = arr.filter(l => l && l.text).map(l => ({ who: l.who || 'guardian', mood: l.mood || 'calm', text: String(l.text) }));
  }
  return out;
})();
export const NPCS = { self: { name: 'أنت', role: '', color: '#f0c674' }, guardian: { name: 'الحارس', role: '', color: '#8fd0ff' }, rooted: { name: 'المتجذّر', role: '', color: '#b78cff' }, ...(SD.NPCS || {}) };
export const WHISPERS = Array.isArray(SD.WHISPERS) ? SD.WHISPERS.filter(w => w && w.text).map((w, i) => ({ id: w.id || 'w-' + i, text: String(w.text), plot: PLOT_SET.has(w.plot) ? w.plot : null, when: w.when || 'idle', sound: w.sound || 'whisper' })) : [];
export const RELICS = (() => {
  const out = {};
  const src = SD.RELICS || {};
  for (let i = 1; i <= 6; i++) {
    const k = 'rel-' + i;
    const r = src[k] || {};
    out[k] = { id: k, name: r.name || 'أثر غامض ' + i, desc: r.desc || 'شيء قديم تركه حرّاس الغابة.', use: r.use || '' };
  }
  return out;
})();
export const TIPS = Array.isArray(SD.TIPS) ? SD.TIPS.filter(t => typeof t === 'string').map(String) : ['اسقِ محصولك قبل أن تجفّ التربة، فالنموّ يتوقّف بلا ماء.'];
export const ENDINGS = SD.ENDINGS && SD.ENDINGS.good && SD.ENDINGS.dark ? SD.ENDINGS : {
  good: { title: 'الحرّية', lines: ['أعدت البذرة إلى التراب، لا إلى يدك.'] },
  dark: { title: 'المتجذّر الجديد', lines: ['أخذت القلب… فصرت شجرة تحكي.'] }
};
if (!DIALOGS['dlg-start']) DIALOGS['dlg-start'] = [{ who: 'guardian', mood: 'calm', text: 'مرحباً أيّها الجديد. ستتعلم هنا أن الأرض تُعطى لمن يصبر.' }];

// chapter ordering helper
export const CHAPTER_ORDER = CHAPTERS.map(c => c.id);
export const chapterById = (id) => CHAPTERS.find(c => c.id === id) || CHAPTERS[0];

// derived lookups
export const SEED_TO_CROP = {};
for (const id in CROPS) SEED_TO_CROP[CROPS[id].seedItem] = id;

export const puzzlesByPlot = {};
for (const k in PUZZLES) puzzlesByPlot[PUZZLES[k].plot] = k;
export const loreByPlot = {};
for (const k in LORE) {
  const p = LORE[k].plot;
  if (!loreByPlot[p]) loreByPlot[p] = [];
  loreByPlot[p].push(k);
}
export const rng = mulberry(20261229);
export const ALL = { ITEMS, CROPS, ANIMALS, MACHINES, DECOR, TOOLS, PLOT_COST, PLOT_REWARD, ENERGY, SELL, XP, CLEAR_COST, START, SHOP };
