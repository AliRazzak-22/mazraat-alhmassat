import * as C from '../content/index.js';
import * as geo from '../render/geo.js';
import * as SC from '../render/scene.js';
import * as W from '../render/world.js';
import * as player from '../game/player.js';
import * as farm from '../game/farm.js';
import * as land from '../game/land.js';
import * as craft from '../game/craft.js';
import * as stock from '../game/livestock.js';
import * as quest from '../game/quest.js';
import { S, bus, energyNow, energyMax, xpProgress, plotsCount, save, marketPrice, restoreEnergy, count, addGold } from '../core/state.js';
import { Sound } from '../core/audio.js';
import { $, $$, el, clear, esc, on, tap, tip, changed, confirmBox, nfmt, tfmt, itemIcon, itemName, sfx, hook } from './dom.js';
import * as panels from './panels.js';

const TOOLS = [
  { id: 'till', ic: '⛏️', name: 'حرث' },
  { id: 'water', ic: '💧', name: 'ريّ' },
  { id: 'harvest', ic: '🌾', name: 'حصاد' },
  { id: 'clean', ic: '🧹', name: 'تنظيف' },
  { id: 'axe', ic: '🪓', name: 'قطع' }
];

let sheetKind = null, sheetTab = null;
let machineUid = null;
let dlg = null, cs = null;
let uiT = 0, hintT = 0;

/* ══════════════════════════════ boot ══════════════════════════════ */
export function init() {
  buildToolbelt();
  buildSeedPicker();
  wireChrome();
  bus.on('inv', () => { refresh(); if (sheetKind === 'bag') repaint(); });
  bus.on('gold', () => { refresh(); });
  bus.on('energy', refresh);
  bus.on('xp', refresh);
  bus.on('levelup', (lv) => celebrate('وصلت المستوى ' + lv, '⭐'));
  bus.on('worldChanged', () => { refresh(); if (sheetKind) repaint(); });
  bus.on('ui:changed', () => { refresh(); if (sheetKind) repaint(); });
  window.addEventListener('ui:changed', () => { refresh(); if (sheetKind) repaint(); if (machineUid) showMachine(machineUid, true); });
  bus.on('openMachine', uid => showMachine(uid));
  bus.on('wantPlot', pid => pid && showPlotCard(pid));
  bus.on('wantBridge', id => showBridgeCard(id));
  bus.on('home', openHome);
  bus.on('pickTool', id => selectTool(id));
  bus.on('uiOpen', k => openSheet(k));
  bus.on('uiEsc', closeTop);
  bus.on('uiCollect', () => player.harvestAround());
  bus.on('uiWater', () => player.waterAround());
  bus.on('uiHarvest', () => player.harvestAround());
  bus.on('petAnimal', uid => { stock.pet(uid); sfx('pet'); });
  bus.on('lore', L => showLore(L));
  bus.on('relic', R => showRelic(R));
  bus.on('whisper', w => showWhisper(w));
  bus.on('puzzleSolved', (id, out) => afterPuzzle(id, out));
  refresh();
}

/* ══════════════════════════════ hud ══════════════════════════════ */
function refresh() {
  if (!S) return;
  $('#v-gold').textContent = nfmt(S.gold);
  const e = energyNow(), mx = energyMax(S.player.level);
  $('#v-energy').textContent = Math.floor(e) + '/' + mx;
  $('#energy-fill').style.width = clampPct(e / mx);
  $('#v-level').textContent = S.player.level;
  const xp = xpProgress();
  $('#xp-fill').style.width = clampPct(xp.cur / Math.max(1, xp.need));
  $('#v-day').textContent = S.day;
  $('#v-time').textContent = timeText();
  $('#v-weather').textContent = S.weather.rain > 0 ? '🌧️' : (SC.state.night > 0.55 ? '🌙' : '☀️');
  const regen = mx > e ? (energyRegenLeft(mx) ) : 0;
  $('#v-regen').textContent = regen > 0 ? '+' + tfmt(regen) : '';
  const ch = quest.activeChapter();
  $('#qc-title').textContent = ch.title;
  $('#qc-goal').textContent = quest.nextHint();
  syncToolbelt();
}
function energyRegenLeft(mx) {
  const per = C.ENERGY.regenMs || 120000;
  return Math.max(0, per - (Date.now() - S.player.energyAt));
}
const clampPct = v => Math.round(Math.max(0, Math.min(1, v)) * 100) + '%';
function timeText() {
  const t = S.tod, mins = Math.floor(t * 1440);
  let h = Math.floor(mins / 60), m = mins % 60;
  const ap = h < 12 ? 'ص' : 'م';
  h = h % 12; if (h === 0) h = 12;
  return h + ':' + String(m).padStart(2, '0') + ' ' + ap;
}

function buildToolbelt() {
  const belt = $('#toolbelt');
  clear(belt);
  for (const t of TOOLS) {
    const b = el('button', 'tool');
    b.dataset.tool = t.id;
    b.innerHTML = `<i>${t.ic}</i><span class="cost">${t.name}</span>`;
    tap(b, () => { selectTool(t.id); sfx('click'); });
    belt.appendChild(b);
  }
  const plant = el('button', 'tool plant');
  plant.dataset.tool = 'plant';
  plant.innerHTML = `<i>🌱</i><span class="cost">زرع</span>`;
  tap(plant, () => { $('#seedpick').classList.toggle('hidden'); sfx('click'); });
  belt.appendChild(plant);
  syncToolbelt();
}
function selectTool(id) {
  if (id === 'plant') { buildSeedPicker(); $('#seedpick').classList.remove('hidden'); return; }
  if (id === 'clean') { player.setTool('clean'); tip('المس أي جذع أو صخرة لإزالتها'); return; }
  if (id === 'axe') { player.setTool('axe'); tip('الفأس يقطع الشجر — الطاقة أغلى لكن الخشب أكثر'); return; }
  player.setTool(id);
  const def = C.TOOLS[id];
  if (def) tip(def.name + ' — ' + def.desc);
  syncToolbelt();
}
function syncToolbelt() {
  if (!S) return;
  const cur = S.tool || player.P.toolKind;
  for (const b of $$('#toolbelt .tool')) b.classList.toggle('on', b.dataset.tool === cur || (cur === 'plant' && b.dataset.tool === 'plant'));
  buildSeedPicker();
}
function buildSeedPicker() {
  const host = $('#seedpick');
  if (!host || !S) return;
  const crops = Object.keys(C.CROPS).filter(id => {
    const c = C.CROPS[id];
    return c.unlock === 'start' || S.flags['seen:' + id] || count(c.seedItem) > 0;
  });
  clear(host);
  for (const id of crops) {
    const c = C.CROPS[id];
    const b = el('button', 'seed' + (player.P.seed === id ? ' on' : ''));
    b.dataset.seed = id;
    b.innerHTML = `<i>${itemIcon(c.seedItem)}</i><span class="qty">${count(c.seedItem)}</span><span class="cost">${esc(c.name)}</span>`;
    tap(b, () => {
      if (!count(c.seedItem)) {
        tip('ما معك بذر من ' + c.name + ' — شتره من المتجر أو اترك كيس الأرض يعطيك');
        sfx('error'); return;
      }
      player.setSeed(id); sfx('click'); buildSeedPicker();
    });
    host.appendChild(b);
  }
  if (!host.children.length) host.appendChild(el('div', 'empty', 'ماكو بذور بعد — افتح قطعة أرض'));
}

function wireChrome() {
  for (const b of $$('#menu-btns [data-open]')) tap(b, () => { openSheet(b.dataset.open); sfx('open'); });
  for (const b of $$('#cam-btns [data-cam]')) tap(b, () => {
    const k = b.dataset.cam;
    if (k === 'in') SC.zoomBy(-0.16);
    else if (k === 'out') SC.zoomBy(0.16);
    else { SC.CAM.follow = true; SC.focusOn(player.P.x, player.P.z); }
    sfx('click');
  });
  tap($('#sheet-close'), () => closeSheet());
  tap($('#machine #mach-close') || $('#mach-close'), () => { machineUid = null; $('#machine').classList.add('hidden'); });
  tap($('#mach-up'), () => { const r = craft.upgradeMachine(machineUid); if (r.ok) { tip('طُوّرت الآلة — مستوى ' + r.level); sfx('upgrade'); showMachine(machineUid, true); } else { tip(r.why || 'ما تكدر'); sfx('error'); } changed(); });
  tap($('#mach-collect'), () => { const out = craft.collectDone(machineUid); if (out.length) { tip(out.map(o => o.got).join(' · ')); sfx('collect'); } else tip('لسه ما كملت'); changed(); showMachine(machineUid, true); });
  tap($('#dlg-next'), () => nextLine());
  tap($('#dlg-skip'), () => endDialog());
  tap($('#cs-skip'), () => endCutscene());
  tap($('#wc-close'), () => $('#welcome').classList.add('hidden'));
  tap($('#end-close'), () => $('#ending').classList.add('hidden'));
  $('#quest-chip') && tap($('#quest-chip'), () => openSheet('quest'));
  on(document, 'pointerdown', () => { if (Sound.ctx && Sound.ctx.state === 'suspended') Sound.resume(); }, { passive: true });
}

/* ══════════════════════════════ sheets ══════════════════════════════ */
export function openSheet(kind, tab) {
  const story = kind === 'quest';
  sheetKind = kind;
  if (story) { renderQuest(clear($('#sheet-body'))); setTabs(null); }
  else if (!panels.hasKind(kind)) { renderQuest(clear($('#sheet-body'))); setTabs(null); }
  else {
    const tabs = panels.tabsFor(kind);
    sheetTab = tab || (tabs && tabs[0] ? tabs[0].id : null);
    setTabs(kind, tabs);
    repaint();
  }
  $('#sheet').classList.remove('hidden');
  $('#sheet').dataset.kind = kind;
  refresh();
}
export function closeSheet() {
  sheetKind = null; sheetTab = null;
  $('#sheet').classList.add('hidden');
}
function repaint() {
  if (!sheetKind) return;
  if (sheetKind === 'quest') { renderQuest(clear($('#sheet-body'))); return; }
  const body = clear($('#sheet-body'));
  try { panels.render(sheetKind, sheetTab, body); }
  catch (e) { console.warn(e); body.appendChild(el('div', 'empty', 'هذا القسم تعطّل — ' + esc(String(e && e.message || e)))); }
}
function setTabs(kind, tabs) {
  const host = clear($('#sheet-tabs'));
  if (!tabs || !tabs.length) {
    host.appendChild(el('b', 'sheet-title', kind ? '' : ''));
    return;
  }
  for (const t of tabs) {
    const b = el('button', 'tab' + (t.id === sheetTab ? ' on' : ''));
    b.innerHTML = esc(t.name) + (t.badge ? `<span class="badge">${t.badge}</span>` : '');
    tap(b, () => { sheetTab = t.id; setTabs(kind, tabs); repaint(); sfx('click'); });
    host.appendChild(b);
  }
}
function setTitle(txt) {
  const h = $('#sheet-tabs');
  const b = h.querySelector('.sheet-title') || h.appendChild(el('b', 'sheet-title'));
  b.textContent = txt;
}

/* ══════════════════════════════ quest sheet ══════════════════════════════ */
function renderQuest(body) {
  setTitle('القصة والفصول');
  const L = quest.log();
  const wrap = el('div', 'quest-wrap');
  for (const ch of L.chapters) {
    const card = el('div', 'card q-card' + (ch.done ? ' done' : '') + (ch.ready ? ' now' : ''));
    card.innerHTML = `<div class="card-h"><span class="card-name">${esc(ch.title)}</span><span class="card-tag">${esc(ch.subtitle || '')}</span></div>
      <div class="card-desc">${esc(ch.brief || '')}</div>
      <div class="q-obj">${ch.objectives.map(o => `<div class="rowline"><span class="dot ${o.done ? 'ok' : ''}"></span><span>${esc(o.t)}</span></div>`).join('')}</div>`;
    wrap.appendChild(card);
  }
  body.appendChild(wrap);

  const sec = el('div', 'section-title', 'همسات مكتشفة · ' + L.lore.length + '/' + Object.keys(C.LORE).length);
  body.appendChild(sec);
  const grid = el('div', 'grid lore-grid');
  for (const id of Object.keys(C.LORE)) {
    const found = !!S.lore[id];
    const L2 = C.LORE[id];
    const card = el('div', 'card lore-card' + (found ? '' : ' off'));
    card.innerHTML = `<div class="card-h"><span class="card-ic">${found ? '📜' : '❔'}</span><span class="card-name">${esc(found ? L2.title : 'صفحة ما قرأتها')}</span>
      <span class="card-tag">${esc(quest.plotName(L2.plot))}</span></div>
      ${found ? `<div class="card-desc">${esc(L2.text)}</div>` : `<div class="card-desc">افتح الأرض المجاورة لتنبعث.</div>`}`;
    if (found) tap(card, () => showLore(L2));
    grid.appendChild(card);
  }
  body.appendChild(grid);

  body.appendChild(el('div', 'section-title', 'القطع الأثرية · ' + L.relics.length + '/' + Object.keys(C.RELICS).length));
  const rg = el('div', 'grid');
  for (const id of Object.keys(C.RELICS)) {
    const R = C.RELICS[id], found = !!S.relics[id];
    const card = el('div', 'card relic-card' + (found ? '' : ' off'));
    card.innerHTML = `<div class="card-h"><span class="card-ic">${found ? '🏺' : '🔒'}</span><span class="card-name">${esc(found ? R.name : 'أثر مجهول')}</span></div>
      <div class="card-desc">${esc(found ? R.desc : 'شيء مدفون في الغابة تنتظر يدك.')}</div>
      ${found ? `<div class="kv"><span>يفتح</span><span>${esc(R.use || '')}</span></div>` : ''}`;
    rg.appendChild(card);
  }
  body.appendChild(rg);

  body.appendChild(el('div', 'section-title', 'الألغاز · ' + L.pz.done + '/' + L.pz.total));
  const pg = el('div', 'grid');
  for (const id of Object.keys(C.PUZZLES)) {
    const pz = C.PUZZLES[id], done = !!S.puzzles[id];
    const here = plotOwnedHere(pz.plot);
    const card = el('div', 'card pz-card' + (done ? ' done' : here ? '' : ' off'));
    card.innerHTML = `<div class="card-h"><span class="card-ic">${done ? '✅' : here ? '❖' : '🔒'}</span><span class="card-name">${esc(pz.title)}</span><span class="card-tag">${esc(quest.plotName(pz.plot))}</span></div>
      <div class="card-desc">${esc(done ? 'حُلّ. ' + ((pz.reward && pz.reward.lines && pz.reward.lines[0]) || '') : here ? pz.brief : 'الأرض مقفولة — احلّ غيرها أولًا.')}</div>
      <div class="card-foot">${done ? '' : `<button class="btn mini" ${here ? '' : 'disabled'}>${here ? 'افتح اللغز' : 'مقفل'}</button>`}</div>`;
    const btn = card.querySelector('button');
    if (btn && here && !done) tap(btn, () => { closeSheet(); showPuzzle(id); });
    pg.appendChild(card);
  }
  body.appendChild(pg);
}
const plotOwnedHere = pid => !!(S.plots[pid] && S.plots[pid].owned);

/* ══════════════════════════════ machine ══════════════════════════════ */
export function showMachine(uid, quiet) {
  machineUid = uid;
  const host = $('#machine');
  if (!host) return;
  if (!quiet) sfx('open');
  try { panels.renderMachine(uid, host); } catch (e) { console.warn(e); }
  host.classList.remove('hidden');
}

/* ══════════════════════════════ plot / bridge cards ══════════════════════════════ */
export function showPlotCard(pid) {
  const info = land.plotInfo(pid);
  const host = $('#popups');
  clear(host);
  const box = el('div', 'plot-card');
  const rewards = C.PLOT_REWARD[pid] || {};
  const seed = rewards.seed ? C.CROPS[rewards.seed] : null;
  box.innerHTML = `
    <div class="pc-name">${esc(info.name)}</div>
    <div class="pc-tag">${esc(info.tag || '')} · ${esc(zoneName(pid))}</div>
    <div class="pc-blurb">${esc(info.blurb || '')}</div>
    ${info.owned ? `<div class="pc-prog"><span>مستصلحة</span><span class="bar"><i style="width:${Math.round((info.clear || 0) * (info.clear <= 1 ? 100 : 1))}%"></i></span></div>` : ''}
    ${!info.owned && info.gate ? `<div class="pc-gate">🔒 ${esc(land.gateReason(info.gate))}</div>` : ''}
    ${!info.owned ? `<div class="kv"><span>ثمن القطعة</span><span class="price">🪙 ${nfmt(info.cost)}</span></div>` : ''}
    ${seed ? `<div class="kv"><span>معها</span><span>${itemIcon(seed.seedItem)} بذر ${esc(seed.name)}</span></div>` : ''}
    ${rewards.relic ? `<div class="kv"><span>مدفون</span><span>🏺 ${esc(quest.relicName(rewards.relic))}</span></div>` : ''}
    ${rewards.gold ? `<div class="kv"><span>موجود</span><span>🪙 ${nfmt(rewards.gold)}</span></div>` : ''}
    <div class="pc-buy card-foot"></div>`;
  const foot = box.querySelector('.card-foot');
  if (info.owned) {
    const b = el('button', 'btn mini', 'روح هناك');
    tap(b, () => { SC.CAM.follow = false; SC.focusOn(geo.PLOTS[pid].x, geo.PLOTS[pid].z); closePop(); });
    foot.appendChild(b);
  } else if (info.gate) {
    if (info.gate.type === 'puzzle' && plotOwnedHere(info.gate.plot)) {
      const b = el('button', 'btn', '❖ حلّ «' + esc(info.gate.name) + '»');
      tap(b, () => { closePop(); showPuzzle(info.gate.id); });
      foot.appendChild(b);
    } else {
      const b = el('button', 'btn lock', land.gateReason(info.gate));
      tap(b, () => { sfx('error'); tip(land.gateReason(info.gate)); });
      foot.appendChild(b);
    }
  } else {
    const b = el('button', 'cta sm', 'افتحها 🪙 ' + nfmt(info.cost));
    tap(b, () => {
      const r = land.buyPlot(pid);
      if (!r.ok) { sfx('error'); tip(r.why || 'ما تكفي'); return; }
      sfx('unlock'); SC.shake(0.35);
      closePop();
      land.revealPlot(pid, () => {
        const g = grant(pid);
        afterOpen(pid, g);
      });
    });
    if (!info.afford) { b.classList.add('off'); b.textContent = 'تحتاج 🪙 ' + nfmt(info.cost - S.gold) + ' أكثر'; }
    foot.appendChild(b);
  }
  const x = el('button', 'x-btn', '✕');
  tap(x, closePop);
  box.appendChild(x);
  host.appendChild(box);
  $('#sheet').classList.add('hidden');
  player.approachAnd(geo.PLOTS[pid].x, geo.PLOTS[pid].z, () => { });
}
function closePop() { clear($('#popups')); }
function zoneName(pid) {
  const n = parseInt(String(pid).slice(1), 10) || 0;
  return n <= 5 ? 'فسحة الكوخ' : n <= 12 ? 'بستان الليل' : n <= 19 ? 'الغابة القديمة' : 'قلب الغابة';
}
function grant(pid) {
  const g = land.grantPlotRewards(pid);
  W.rebuildTerrain(S.plots);
  W.rebuildSoil(S.plots);
  farm.ensureDebris(pid);
  W.buildPlotProps(pid, S.plots[pid].debris || []);
  return g;
}
function afterOpen(pid, g) {
  const lines = [];
  if (g.seed) lines.push({ who: 'نور', mood: 'joyful', text: 'كيس مختوم ببذرة ما أعرفها: ' + g.seed.name + '. لو أنبتت؟' });
  if (g.relic) lines.push({ who: 'عمّ سرجون', mood: 'eerie', text: 'رفات قديمة: ' + quest.relicName(g.relic) + '. الغابة تعرف اسمك الآن.' });
  const pz = quest.puzzlesHere(pid)[0];
  if (pz) lines.push({ who: 'عمّ سرجون', mood: 'eerie', text: 'هنا حجر ينتظر جوابًا — «' + C.PUZZLES[pz].title + '».' });
  if (lines.length) showDialog(lines, () => { if (pz) showPuzzle(pz); });
  changed();
  save();
}

export function showBridgeCard(id) {
  const info = land.bridgeInfo(id);
  if (!info) return;
  const host = $('#popups');
  clear(host);
  const box = el('div', 'plot-card');
  box.innerHTML = `<div class="pc-name">${esc(info.name || 'جسر')}</div>
    <div class="pc-blurb">الماء عميق والحمل ثقيل. جسر خشبي يوصلك إلى القطع اللي وراه — وألغاز ما انفتحت لك.</div>
    ${info.gate ? `<div class="pc-gate">🔒 ${esc(land.gateReason(info.gate))}</div>` : ''}
    <div class="kv"><span>الثمن</span><span class="price">🪙 ${nfmt(info.cost)}</span></div><div class="card-foot"></div>`;
  const foot = box.querySelector('.card-foot');
  if (info.built) foot.appendChild(el('div', 'pill', 'الجسر قائم'));
  else if (info.gate) { const b = el('button', 'btn lock', land.gateReason(info.gate)); tap(b, () => sfx('error')); foot.appendChild(b); }
  else {
    const b = el('button', 'cta sm', 'ابنِه 🪙 ' + nfmt(info.cost));
    tap(b, () => {
      const r = land.buildBridge(id);
      if (!r.ok) { sfx('error'); tip(r.why || 'ما تكفي'); return; }
      sfx('build'); SC.shake(0.5);
      W.markBridgeBuilt(id); W.rebuildBridge(id);
      closePop();
      showDialog([{ who: 'نور', mood: 'joyful', text: 'آخر لوح استقر. من هاللجهة الغابة تتكلم بطريقة ثانية.' }]);
      const first = geo.PLOT_IDS.find(p => !plotIsOwned(p) && !land.plotInfo(p).gate && land.plotCost(p) <= S.gold);
      changed(); save();
    });
    if (!info.afford) { b.classList.add('off'); b.textContent = 'ناقصك 🪙 ' + nfmt(info.cost - S.gold); }
    foot.appendChild(b);
  }
  const x = el('button', 'x-btn', '✕'); tap(x, closePop); box.appendChild(x);
  host.appendChild(box);
}
const plotIsOwned = pid => !!(S.plots[pid] && S.plots[pid].owned);

/* ══════════════════════════════ dialogue ══════════════════════════════ */
export function showDialog(lines, done) {
  if (!lines || !lines.length) { done && done(); return; }
  dlg = { lines: lines.slice(), i: 0, done, typed: 0, full: '' };
  $('#dialogue').classList.remove('hidden');
  player.stop();
  renderLine();
  sfx('talk');
}
function renderLine() {
  const L = dlg.lines[dlg.i];
  const who = (C.NPCS.self && L.who === C.NPCS.self.name) ? 'self' : null;
  const npc = Object.keys(C.NPCS).find(k => C.NPCS[k].name === L.who);
  const color = npc ? C.NPCS[npc].color : '#e0b25f';
  $('#dlg-name').textContent = L.who || 'الغابة';
  $('#dlg-name').style.setProperty('--who', color);
  $('#dlg-mood').textContent = moodLabel(L.mood);
  const box = $('.dlg-box');
  if (box) { box.className = 'dlg-box mood-' + (L.mood || 'calm'); }
  $('#dlg-i').textContent = dlg.i + 1;
  $('#dlg-n').textContent = dlg.lines.length;
  dlg.full = L.text || '';
  dlg.typed = 0;
  $('#dlg-text').innerHTML = '<span class="tw"></span>';
  dlg.ticker = setInterval(() => {
    dlg.typed += 2;
    const t = $('#dlg-text .tw');
    if (t) t.textContent = dlg.full.slice(0, dlg.typed);
    if (dlg.typed >= dlg.full.length) { clearInterval(dlg.ticker); dlg.ticker = 0; }
  }, 18);
}
const moodLabel = m => ({ calm: '', warm: 'دفء', eerie: 'همس', joyful: 'فرح', grim: 'ثقل', sad: 'حزن' }[m] || '');
function nextLine() {
  if (!dlg) return;
  if (dlg.ticker) { dlg.typed = dlg.full.length; clearInterval(dlg.ticker); dlg.ticker = 0; const t = $('#dlg-text .tw'); if (t) t.textContent = dlg.full; return; }
  dlg.i++;
  if (dlg.i >= dlg.lines.length) return endDialog();
  renderLine(); sfx('talk');
}
function endDialog() {
  if (dlg && dlg.ticker) clearInterval(dlg.ticker);
  const d = dlg; dlg = null;
  $('#dialogue').classList.add('hidden');
  if (d && d.done) d.done();
}

/* ══════════════════════════════ cutscene ══════════════════════════════ */
const ART = {
  road: '🚌 🌾', letter: '📜 ✒️', gate: '⛩️ 🌫️', 'forest-edge': '🌲🌲🌲', hut: '🏚️ 🌿',
  'first-light': '🌅 🌱', 'whisper-face': '👁️ 🍂', roots: '🪢 🌰', map: '🗺️ ⭕', night: '🌙 🦉',
  seed: '🌰 ➜ 🌾', heart: '🌳 💚', end: '🌄 🛖'
};
export function showCutscene(pages, done) {
  cs = { pages: pages.slice(), i: 0, t: 0, done, per: 4.2 };
  $('#cutscene').classList.remove('hidden');
  player.stop();
  renderCs();
}
function renderCs() {
  const p = cs.pages[cs.i];
  $('#cs-art').textContent = ART[p.art] || '🌲 🌫️';
  $('#cs-text').textContent = p.text || '';
  $('#cs-fill').style.width = Math.round((cs.i / cs.pages.length) * 100) + '%';
  sfx('page');
}
function endCutscene() {
  const c = cs; cs = null;
  $('#cutscene').classList.add('hidden');
  if (c && c.done) c.done();
}
export function tickUI(dt) {
  uiT += dt;
  if (cs) {
    cs.t += dt;
    if (cs.t > 0.06) { $('#cs-fill').style.width = Math.round(((cs.i + Math.min(1, cs.t / cs.per)) / cs.pages.length) * 100) + '%'; }
    if (cs.t >= cs.per) { cs.t = 0; cs.i++; if (cs.i >= cs.pages.length) return endCutscene(); renderCs(); }
  }
  const el2 = $('#world-tip');
  if (hintT > 0) { hintT -= dt; if (hintT <= 0) el2.classList.add('hidden'); }
}
export function hint(text, ms = 2400) {
  const t = $('#world-tip');
  if (!t) return;
  t.textContent = text;
  t.classList.remove('hidden');
  hintT = ms / 1000;
}

/* ══════════════════════════════ puzzle UI ══════════════════════════════ */
export function showPuzzle(id) {
  const chk = quest.puzzleOpen(id);
  if (!chk.ok) { if (chk.why) tip(chk.why); return; }
  const pz = chk.pz;
  const host = $('#pz-box');
  clear(host);
  $('#puzzle').classList.remove('hidden');
  player.stop();
  sfx('riddle');
  const state = { picked: [], lit: new Set(), hints: 0 };
  const wrap = el('div', 'pz-body');
  wrap.innerHTML = `<div class="pz-title">❖ ${esc(pz.title)}</div><div class="pz-brief">${esc(pz.brief || '')}</div>`;
  host.appendChild(wrap);

  const foot = el('div', 'pz-foot');
  const hintBtn = el('button', 'ghost sm', 'تلميح');
  const closeBtn = el('button', 'ghost sm', 'أغلّق');
  foot.appendChild(hintBtn); foot.appendChild(closeBtn);
  const hintLine = el('div', 'pz-hint');
  tap(closeBtn, () => $('#puzzle').classList.add('hidden'));
  tap(hintBtn, () => {
    state.hints++;
    hintLine.textContent = (state.hints === 1 ? pz.hint : pz.hint2) || 'ماكو أكثر';
    sfx('page');
  });

  if (pz.type === 'riddle') {
    wrap.appendChild(el('div', 'pz-q', esc((pz.data && pz.data.question) || '')));
    for (const o of (pz.data && pz.data.options) || []) {
      const b = el('button', 'pz-opt', esc(o.t));
      tap(b, () => submit(id, (pz.data.options.indexOf(o)), b, pz));
      wrap.appendChild(b);
    }
  } else if (pz.type === 'decision') {
    wrap.appendChild(el('div', 'pz-q', esc((pz.data && pz.data.prompt) || '')));
    for (const o of (pz.data && pz.data.options) || []) {
      const b = el('button', 'pz-opt', esc(o.t));
      tap(b, () => submit(id, (pz.data.options.indexOf(o)), b, pz));
      wrap.appendChild(b);
    }
  } else if (pz.type === 'offer') {
    wrap.appendChild(el('div', 'pz-q', esc((pz.data && pz.data.prompt) || '')));
    wrap.appendChild(el('div', 'pz-need', 'الثمن: ' + esc((pz.data && pz.data.want) || 'شيء من حقلك')));
    wrap.appendChild(el('div', 'pz-need off', esc((pz.data && pz.data.alt) || '')));
    const yes = el('button', 'pz-opt cta', 'اقبل وادفع الثمن');
    const no = el('button', 'pz-opt ghost', 'رفضت');
    tap(yes, () => submit(id, 'accept', yes, pz));
    tap(no, () => submit(id, 'refuse', no, pz));
    wrap.appendChild(yes); wrap.appendChild(no);
  } else if (pz.type === 'sequence') {
    wrap.appendChild(el('div', 'pz-q', esc((pz.data && pz.data.clue) || 'رتّب العلامات')));
    const strip = el('div', 'pz-seq');
    const chosen = [];
    const g = el('div', 'pz-glyphs');
    for (const gl of (pz.data && pz.data.glyphs) || []) {
      const b = el('button', 'glyph');
      b.innerHTML = `<b>${gl.g}</b><span>${esc(gl.n)}</span>`;
      tap(b, () => {
        if (chosen.some(c => c.n === gl.n)) return;
        chosen.push(gl); b.classList.add('picked'); sfx('tick');
        clear(strip);
        for (const c of chosen) strip.appendChild(el('span', 'seq-i', c.g + ' ' + c.n));
        if (chosen.length === ((pz.data.order || []).length)) { submit(id, chosen.map(c => c.n), strip, pz); }
      });
      g.appendChild(b);
    }
    wrap.appendChild(g);
    wrap.appendChild(strip);
    const reset = el('button', 'ghost sm', 'مسح');
    tap(reset, () => { chosen.length = 0; clear(strip); for (const b of g.children) b.classList.remove('picked'); });
    foot.insertBefore(reset, closeBtn);
  } else if (pz.type === 'pattern') {
    wrap.appendChild(el('div', 'pz-q', esc((pz.data && pz.data.seed) || 'اضغط المربّعات')));
    const grid = el('div', 'pz-grid');
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      const b = el('button', 'pz-cell');
      const k = r + ',' + c;
      tap(b, () => {
        if (state.lit.has(k)) { state.lit.delete(k); b.classList.remove('lit'); }
        else { state.lit.add(k); b.classList.add('lit'); }
        sfx('tick');
      });
      grid.appendChild(b);
    }
    wrap.appendChild(grid);
    const ok = el('button', 'cta sm', 'هذا الشكل');
    tap(ok, () => submit(id, [...state.lit], ok, pz));
    foot.insertBefore(ok, closeBtn);
  } else {
    wrap.appendChild(el('div', 'pz-q', 'الحجر يطلب جوابًا.'));
    const b = el('button', 'cta sm', 'أجبت');
    tap(b, () => submit(id, 0, b, pz));
    wrap.appendChild(b);
  }
  host.appendChild(hintLine);
  host.appendChild(foot);
}

function submit(id, ans, node, pz) {
  const r = quest.answer(id, ans);
  if (r.ok && r.win) {
    if (node) node.classList.add('right');
    sfx('riddleOk'); SC.shake(0.4);
    setTimeout(() => { $('#puzzle').classList.add('hidden'); afterPuzzle(id, r.win, r); }, 420);
    return;
  }
  if (r.refused) {
    if (node) node.classList.add('right');
    const box = $('#pz-box');
    box.appendChild(el('div', 'pz-hint', esc(r.line || 'رفضت الصفقة')));
    tip('الحجر ما زال ينتظر');
    sfx('page');
    setTimeout(() => $('#puzzle').classList.add('hidden'), 1400);
    return;
  }
  if (r.solved) { $('#puzzle').classList.add('hidden'); return; }
  if (node) { node.classList.add('wrong'); setTimeout(() => node.classList.remove('wrong'), 700); }
  sfx('error');
  const line = el('div', 'pz-hint bad', esc(r.fail || r.why || 'خطأ'));
  $('#pz-box').appendChild(line);
  setTimeout(() => line.remove(), 2600);
  if (r.soft) {
    const again = el('button', 'ghost sm', 'أعيد القرّر');
    tap(again, () => { again.remove(); });
  }
}

function afterPuzzle(id, win, r) {
  const pz = C.PUZZLES[id];
  const lines = [];
  if (win && win.lines) for (const t of win.lines) lines.push({ who: 'عمّ سرجون', mood: 'eerie', text: t });
  if (r && r.line) lines.unshift({ who: 'نور', mood: 'calm', text: 'جوابي: ' + r.line });
  if (win && win.gold) lines.push({ who: 'نور', mood: 'joyful', text: 'خرج من الحجر 🪙 ' + nfmt(win.gold) + ' — الغابة تدفع من تحت التراب.' });
  if (win && win.relic) lines.push({ who: 'عمّ سرجون', mood: 'eerie', text: 'خذ هذا: ' + win.relic.name + '. ' + (win.relic.use || '') });
  changed();
  showDialog(lines, () => {
    if (win && win.plot && win.plot.startsWith('br')) {
      W.markBridgeBuilt(win.plot);
      W.rebuildBridge(win.plot);
      tip('الجسر انفتح — اعبر متى ما تريد');
    } else if (win && win.plot && geo.PLOTS[win.plot]) {
      W.rebuildTerrain(S.plots);
      tip('انفتحت «' + quest.plotName(win.plot) + '» — روح شوفها');
      hook.focusPlot && hook.focusPlot(win.plot);
    }
    if (quest.endingReady()) showEndingChoice();
    save();
  });
}

function showEndingChoice() {
  showDialog([
    { who: 'عمّ سرجون', mood: 'grim', text: 'البذرة قدامك. تأخذها وتصير الغابة لك، أو تتركها وتصير أنت حر.' },
    { who: 'نور', mood: 'calm', text: 'سبع سنين من العمّر… والقرار الآن بشبر تراب.' }
  ], () => {
    const host = $('#popups');
    clear(host);
    const box = el('div', 'plot-card end-choice');
    box.innerHTML = `<div class="pc-name">قرار أخير</div><div class="pc-blurb">ماكو رجعة بعد هذا.</div>
      <div class="card-foot"></div>`;
    const foot = box.querySelector('.card-foot');
    const a = el('button', 'cta sm', 'أترك البذرة — أحرسها');
    const b = el('button', 'ghost sm', 'آخذها — الحقل لي');
    tap(a, () => { clear(host); showEnding('good'); });
    tap(b, () => { clear(host); showEnding('dark'); });
    foot.appendChild(a); foot.appendChild(b);
    host.appendChild(box);
  });
}
export function showEnding(kind) {
  const e = quest.ending(kind);
  if (!e) return;
  const host = $('#ending');
  $('#end-title').textContent = e.title;
  const box = clear($('#end-lines'));
  e.lines.forEach((t, i) => {
    const p = el('p', 'end-line', esc(t));
    p.style.animationDelay = (i * 0.55) + 's';
    box.appendChild(p);
  });
  host.classList.remove('hidden');
  sfx(kind === 'dark' ? 'omen' : 'choir');
}

/* ══════════════════════════════ story bits ══════════════════════════════ */
function showLore(L) {
  showDialog([{ who: 'نور', mood: 'calm', text: '📜 ' + L.title + ' — ' + L.text }]);
  sfx('page');
}
function showRelic(R) {
  showDialog([{ who: 'عمّ سرجون', mood: 'eerie', text: '🏺 ' + R.name + '. ' + R.desc + ' — ' + (R.use || '') }]);
}
function showWhisper(w) {
  const s = screenPlayer(1.6);
  W.popText(s.x, s.y, '🍂 ' + w.text, '#cfe0ff');
  const t = $('#toasts');
  if (t) tip('<span class="wsp">🌫️ ' + esc(w.text) + '</span>', 4200);
  sfx('whisper');
}
function screenPlayer(dy) {
  return player.screenOf(player.P.x, player.P.z, 1.4 + (dy || 0));
}
function celebrate(text, ic) {
  const s = screenPlayer(2.2);
  W.popText(s.x, s.y, ic + ' ' + text, '#ffe6a0');
  sfx('levelup');
}

function openHome() {
  const lines = [
    { who: 'نور', mood: 'calm', text: 'الكوخ صغير، لكن سقفه يعرف اسمي.' },
    { who: 'نور', mood: 'warm', text: 'أنام هنا؟ النوم يسترجع بعض الطاقة، ويقرّب الصباح.' }
  ];
  showDialog(lines, () => {
    const mx = energyMax(S.player.level);
    if (count('bread') > 0 || count('fig') > 0) { }
    const r = Math.min(mx, energyNow() + mx * 0.28);
    restoreEnergy(mx * 0.28);
    S.tod = (S.tod + 0.16) % 1;
    SC.setTimeOfDay(S.tod);
    tip('نمت شويّة — الطاقة ' + Math.floor(r) + '/' + mx);
    changed();
    openSheet('bag');
  });
}

/* ══════════════════════════════ welcome back ══════════════════════════════ */
export function showWelcome(info) {
  const box = clear($('#wc-lines'));
  const rows = [
    ['غبت عن الحقل', tfmt(info.ms)],
    ['طاقة رجعت', '+' + info.energy],
    ['محصول نضج', info.crops + ' بقعة'],
    ['منتجات جاهزة', info.produce + ' حيوان'],
    ['صناعة اكتملت', info.crafts + ' وصفة'],
    ['وقت الغابة', 'ساعة ' + info.hours + ' = ' + (info.hours * 2) + ' يوم بالواقع']
  ];
  for (const [k, v] of rows) box.appendChild(el('div', 'kv', `<span>${esc(k)}</span><b>${esc(String(v))}</b>`));
  $('#welcome').classList.remove('hidden');
}

export function currentSheet() { return sheetKind; }
export function anyModalOpen() { return !!(dlg || cs) || !$('#puzzle').classList.contains('hidden') || !$('#sheet').classList.contains('hidden'); }
export function closeTop() {
  if (!$('#puzzle').classList.contains('hidden')) { $('#puzzle').classList.add('hidden'); return; }
  if (dlg) { endDialog(); return; }
  if (cs) { endCutscene(); return; }
  if (!$('#machine').classList.contains('hidden')) { machineUid = null; $('#machine').classList.add('hidden'); return; }
  if ($('#popups').children.length) { clear($('#popups')); return; }
  if (sheetKind) { closeSheet(); return; }
  if (!$('#seedpick').classList.contains('hidden')) $('#seedpick').classList.add('hidden');
}
