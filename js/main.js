import * as THREE from '../vendor/three.module.js';
import * as SC from './render/scene.js';
import * as W from './render/world.js';
import * as geo from './render/geo.js';
import * as C from './content/index.js';
import * as player from './game/player.js';
import * as farm from './game/farm.js';
import * as land from './game/land.js';
import * as craft from './game/craft.js';
import * as stock from './game/livestock.js';
import * as quest from './game/quest.js';
import * as input from './input.js';
import { Sound } from './core/audio.js';
import { $, $$, tip, sfx, changed, hook } from './ui/dom.js';
import * as ui from './ui/ui.js';
import * as panels from './ui/panels.js';
import {
  S, newGame, loadGame, hasSave, adopt, save, wipe, bus,
  energyNow, energyMax, plotOwned, restoreEnergy, count, removeItem, addItem, addGold, addXp, spend
} from './core/state.js';
import { clamp, now, fmt, fmtTime } from './core/util.js';

const SAVE_KEY = 'mazraat-alhmassat-save-v1';
const DAY_MS = 12 * 60 * 1000;
let started = false, lastT = 0, elapsed = 0, acc = 0, uiAcc = 0, saveAcc = 0;
let placing = null;           // {kind:'machine'|'decor', id, def}
let ghostOk = false;

/* ═══════════════════════════════ boot ═══════════════════════════════ */
async function boot() {
  setLoad(0.1, 'يداوية الغابة…');
  const canvas = $('#gl');
  try { SC.init(canvas); } catch (e) { fatal('المتصفح ما يقدر يرسم ثلاثي الأبعاد: ' + e.message); return; }
  W.init(SC.getScene());
  setLoad(0.35, 'أجهّز الحقل…');
  Sound.init();
  input.init(canvas);
  ui.init();
  wireHooks();
  wireEvents();
  setLoad(0.55, 'همس الشجر…');
  await gateInstall();
  setLoad(1, 'جاهز');
  $('#loading').classList.add('hidden');
  showTitle();
  requestAnimationFrame(loop);
}

function setLoad(k, msg) {
  const f = $('#load-fill'); if (f) f.style.width = Math.round(k * 100) + '%';
  const m = $('#load-msg'); if (m) m.textContent = msg;
}
function fatal(msg) {
  const e = $('#err');
  if (e) { e.textContent = '🛑 ' + msg; e.classList.remove('hidden'); }
  console.error(msg);
}

/* ═══════════════════════════════ install ═══════════════════════════════ */
let deferred = null;
function standalone() {
  return window.matchMedia('(display-mode: standalone)').matches
    || window.navigator.standalone === true
    || /android|iphone|ipad/i.test(navigator.userAgent) && window.innerWidth === window.screen.width;
}
function gateInstall() {
  return new Promise(resolve => {
    const seen = (() => { try { return localStorage.getItem('mh-install-asked'); } catch (e) { return null; } })();
    if (standalone() || seen) return resolve();
    const host = $('#install');
    host.classList.remove('hidden');
    fillSteps('android');
    for (const b of $$('#ins-tabs .tab')) {
      b.addEventListener('click', () => {
        for (const o of $$('#ins-tabs .tab')) o.classList.remove('on');
        b.classList.add('on');
        fillSteps(b.dataset.plat);
      });
    }
    $('#ins-btn').addEventListener('click', async () => {
      if (deferred) {
        try {
          await deferred.prompt();
          const r = await deferred.userChoice;
          if (r && r.outcome === 'accepted') { dismiss(); return resolve(); }
        } catch (e) { }
      }
      const plat = ($('#ins-tabs .tab.on') || {}).dataset ? $('#ins-tabs .tab.on').dataset.plat : 'android';
      $('#ins-note').textContent = plat === 'iphone'
        ? 'على الآيفون: اضغط زر المشاركة ⬆️ فوق، ثم «Add to Home Screen» / «إضافة إلى الشاشة الرئيسية».'
        : plat === 'pc'
          ? 'على الكمبيوتر: من قائمة المتصفح ⋮ اختر «Install app» أو «تثبيت هذا الموقع كتطبيق».'
          : 'على أندرويد: من قائمة ⋮ اختر «Add to Home screen» ثم أكّد التثبيت.';
      $('#ins-note').classList.add('on');
    });
    $('#install-later').addEventListener('click', () => { dismiss(); resolve(); });
    window.addEventListener('beforeinstallprompt', e => {
      e.preventDefault();
      deferred = e;
      const b = $('#ins-btn');
      b.textContent = 'ثبّت اللعبة الآن';
      b.classList.add('ready');
    });
    function dismiss() {
      host.classList.add('hidden');
      try { localStorage.setItem('mh-install-asked', String(now())); } catch (e) { }
    }
  });
}
const STEPS = {
  android: [
    'افتح الرابط بمتصفح كروم (أو إيدج).',
    'اضغط قائمة ⋮ فوق يمين.',
    'اختر «Add to Home screen» — إضافة إلى الشاشة الرئيسية.',
    'أكّد «Add automatically» وافتح اللعبة من الأيقونة.'
  ],
  iphone: [
    'افتح الرابط بـ Safari (غير كروم ما يطلع التطبيق).',
    'اضغط زر المشاركة ⬆️ بالشريط السفلي.',
    'اختر «إضافة إلى الشاشة الرئيسية» / Add to Home Screen.',
    'اضغط «إضافة»، وافتح اللعبة من الأيقونة الجديدة.'
  ],
  pc: [
    'افتح الرابط بـ Chrome أو Edge.',
    'Chrome: أيقونة التثبيت 🖥️⬇️ داخل شريط العنوان.',
    'Edge: القائمة ⋯ ← التطبيقات ← تثبيت هذا الموقع كتطبيق.',
    'ستفتح اللعبة بنافذة خاصة وتشتغل بدون إنترنت.'
  ]
};
function fillSteps(plat) {
  const ol = $('#ins-steps');
  ol.innerHTML = '';
  for (const t of STEPS[plat] || []) {
    const li = document.createElement('li');
    li.textContent = t;
    ol.appendChild(li);
  }
}

/* ═══════════════════════════════ title ═══════════════════════════════ */
function showTitle() {
  $('#title').classList.remove('hidden');
  $('#btn-continue').classList.toggle('hidden', !hasSave());
  let gender = 'boy';
  for (const b of $$('#genders .gnd')) {
    b.addEventListener('click', () => {
      for (const o of $$('#genders .gnd')) o.classList.remove('on');
      b.classList.add('on');
      gender = b.dataset.g;
      sfx('click');
    });
  }
  $('#btn-new').addEventListener('click', () => {
    const nm = ($('#pname').value || '').trim();
    const g = newGame(nm || (gender === 'girl' ? 'نور' : 'نور'), gender, Math.floor(Math.random() * 9999));
    adopt(g);
    wipeOld();
    start(true);
  });
  $('#btn-continue').addEventListener('click', () => {
    const g = loadGame();
    if (!g) { tip('ماكو حفظ'); return; }
    adopt(g);
    start(false);
  });
}
function wipeOld() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } }

/* ═══════════════════════════════ start ═══════════════════════════════ */
function start(fresh) {
  $('#title').classList.add('hidden');
  $('#ui').classList.remove('hidden');
  started = true;
  const g = S;
  if (!g.settings.quality) SC.setQuality(SC.detectQuality());
  else SC.setQuality(g.settings.quality);
  Sound.setSfxVolume(g.settings.sfx);
  Sound.setMusicVolume(g.settings.music);
  if (Sound.getLevels().muted !== !!g.settings.muted) Sound.toggleMute();

  buildWorldFromState();
  player.create(g.player.gender, g.player.skin, g.player.x || 0, g.player.z || 2.6);
  player.setTool(g.tool || 'till', true);

  if (fresh) {
    Sound.music('day');
    ui.showCutscene(C.INTRO, () => {
      quest.markDialog('intro');
      ui.showDialog([
        { who: 'نور', mood: 'calm', text: 'إذاً هيذي أرضي. شبر تراب وشجرة تين وسقف يسرّب القمر.' },
        { who: 'عمّ سرجون', mood: 'eerie', text: 'حرثك أول مقياس. الغابة تقرأ اليدين لا الورقة.' }
      ], () => {
        ui.openSheet('shop', 'seeds');
        tip('شتر بذر، لمس الأرض لتحريك الراعي، وكرّر على البقعة للحرث ثم الزرع');
      });
    });
  } else {
    applyOffline();
    Sound.music('day');
  }
  SC.setTimeOfDay(g.tod);
  Sound.resume();
  save();
}

function buildWorldFromState() {
  W.rebuildTerrain(S.plots);
  W.rebuildSoil(S.cells);
  W.addCottage(0, -1.6);
  for (const pid in geo.PLOTS) {
    if (pid === 'p00') { farm.ensureDebris('p00'); W.buildPlotProps('p00', S.plots.p00.debris || []); continue; }
    if (plotOwned(pid)) {
      farm.ensureDebris(pid);
      W.buildPlotProps(pid, (S.plots[pid] && S.plots[pid].debris) || []);
      W.clearCloud(pid);
    } else if (visibleLocked(pid)) {
      W.setCloud(pid, true);
    }
  }
  for (const bid in geo.BRIDGES) W.addBridge(bid, !!S.bridges[bid]);
  // crops
  for (const key in S.cells) {
    const c = S.cells[key];
    if (c.c && C.CROPS[c.c.id]) W.setCropMesh(key, c, C.CROPS[c.c.id]);
  }
  for (const uid in S.machines) {
    const m = S.machines[uid];
    const def = C.MACHINES[m.id];
    if (def) W.addMachine(m.id, uid, m.x, m.z, def.model, m.level);
  }
  for (const d of S.decor) {
    const def = C.DECOR[d.id];
    if (def) W.addDecorMesh(d.id, d.uid, d.x, d.z);
  }
  stock.restoreLivestock();
  if (plotOwned('p23') && S.flags['heart:planted']) W.addHeartTree(geo.PLOTS.p23.x, geo.PLOTS.p23.z);
  craft.tickMachines();
}
function visibleLocked(pid) {
  const P = geo.PLOTS[pid];
  if (!P) return false;
  for (const other of geo.PLOT_IDS) {
    if (other === pid || !plotOwned(other)) continue;
    const O = geo.PLOTS[other];
    if (Math.hypot(P.x - O.x, P.z - O.z) < P.r + O.r + 22) return true;
  }
  return false;
}

/* ═══════════════════════════ offline catch-up ═══════════════════════════ */
function applyOffline() {
  const last = S.lastSeen || now();
  let ms = clamp(now() - last, 0, 36 * 3600 * 1000);
  if (ms < 60000) return;
  const energyBefore = energyNow();
  const beforeCrops = ripeAt();
  // day clock
  let guard = 0;
  while (ms > 1000 && guard++ < 5000) {
    const step = Math.min(ms, 30000);
    ms -= step;
    advanceClock(step);
  }
  farm.tickCrops(0, false);
  const cropsRipe = ripeAt() - beforeCrops;
  const crafts = craft.tickMachines();
  const produce = stock.tickLivestock(0);
  const energy = Math.max(0, Math.floor(energyNow() - energyBefore));
  const hours = Math.round((now() - (S.lastSeen || now())) / 3600000 * 10) / 10;
  S.lastSeen = now();
  if (hours >= 0.2) ui.showWelcome({ ms: now() - last, energy, crops: cropsRipe, produce, crafts, hours });
}
function ripeAt() { let n = 0; for (const k in S.cells) { const c = S.cells[k]; if (c && c.c && farm.ripePct(c) >= 1) n++; } return n; }

function advanceClock(dtMs) {
  const before = S.day;
  S.tod += dtMs / DAY_MS;
  if (S.tod >= 1) { S.tod -= 1; S.day++; S.market.day = S.day; }
  S.playtime += dtMs;
  if (S.day !== before) {
    S.weather.rain = 0;
    SC.setRain(0);
  }
  farm.tickCrops(dtMs, S.weather.rain > 0);
}

/* ═══════════════════════════════ hooks ═══════════════════════════════ */
function wireHooks() {
  hook.selectSeed = id => {
    const def = C.CROPS[id];
    if (!def) return;
    if (!count(def.seedItem)) { tip('ما معك بذر من ' + def.name); sfx('error'); return; }
    player.setSeed(id);
    tip('البذر مختار: ' + def.name + ' — لمس بقعة محرثه للزرع');
    $('#seedpick').classList.add('hidden');
    ui.closeSheet();
    sfx('click');
  };
  hook.setTool = id => { player.setTool(id); changed(); };
  hook.placeMachine = id => {
    const def = C.MACHINES[id];
    if (!def) return;
    ui.closeSheet();
    placing = { kind: 'machine', id, def, cost: def.cost };
    tip('حرّك إصبعك وحدّد المكان، ثم لمس للتثبيت');
    sfx('click');
  };
  hook.placeDecor = id => {
    const def = C.DECOR[id];
    if (!def) return;
    ui.closeSheet();
    placing = { kind: 'decor', id, def, cost: def.cost };
    tip('حرّك إصبعك وحدّد المكان، ثم لمس للتثبيت');
    sfx('click');
  };
  hook.buyAnimal = id => {
    const r = stock.buyAnimal(id);
    if (r.ok) { tip('وصلت ' + (C.ANIMALS[id] || {}).name + ' 🪙 -' + fmt(r.cost)); sfx('buy'); changed(); }
    else { tip(r.why || 'ما تكفي'); sfx('error'); }
  };
  hook.focusPlot = pid => {
    const P = geo.PLOTS[pid];
    if (!P) return;
    SC.CAM.follow = false;
    SC.focusOn(P.x, P.z);
  };
  hook.openPlot = pid => {
    if (String(pid).startsWith('br')) ui.showBridgeCard(pid);
    else ui.showPlotCard(pid);
  };
  hook.drink = id => {
    const n = (C.ENERGY.drinks || {})[id];
    if (!n) { tip('ما أعرف هذا'); return; }
    if (count(id) < 1) { tip('ما معك منه'); sfx('error'); return; }
    removeItem(id, 1);
    restoreEnergy(n);
    sfx('drink');
    tip('+' + n + ' طاقة ⚡');
    changed();
  };
  hook.walkTo = (x, z) => player.goTo(x, z, { run: true });
  hook.rebuild = () => { if (started) buildWorldFromState(); };
  hook.setQuality = q => { SC.setQuality(q); S.settings.quality = q; save(); };
  hook.feedAll = () => { const n = stock.feedAll(); tip(n ? 'علفت ' + n : 'ماكو علف كافٍ'); changed(); };
  hook.feedOne = uid => { const r = stock.feedOne(uid); if (!r.ok) tip(r.why || 'ما تكدر'); changed(); };
  hook.collectAll = () => { const r = stock.collectAll(); if (r.n) { tip('جمعت من ' + r.n + ' حيوان'); sfx('collect'); } else tip('لسه ما جهزت'); changed(); };
  hook.collectOne = uid => { const r = stock.collectOne(uid); if (r.ok) { tip(r.got); sfx('collect'); } else tip(r.why || 'ما جاهز'); changed(); };
  hook.closeSheet = () => ui.closeSheet();
  hook.openSheet = (k, t) => ui.openSheet(k, t);
}

/* ═══════════════════════════════ events ═══════════════════════════════ */
function wireEvents() {
  bus.on('cleared', pid => {
    const g = quest.onClear(pid, 'stump');
    if (g.lore) ui.showDialog([{ who: 'نور', mood: 'calm', text: '📜 ' + g.lore.title + ': ' + g.lore.text }]);
    if (g.gold) tip('🪙 +' + fmt(g.gold) + ' من تحت الجذر');
  });
  bus.on('plotBought', pid => {
    W.rebuildTerrain(S.plots);
    W.rebuildSoil(S.cells);
    ui.showPlotCard(pid);
  });
  bus.on('bridgeBuilt', id => { W.markBridgeBuilt(id); W.rebuildBridge(id); changed(); });
  bus.on('machineBuilt', () => { W.rebuildSoil(S.cells); changed(); });
  /* the soil sheet is one merged mesh, so a till or a watering can redraws it all —
     coalesced to one rebuild per beat instead of one per click */
  let soilQueued = 0;
  const queueSoil = () => {
    if (soilQueued) return;
    soilQueued = setTimeout(() => { soilQueued = 0; W.rebuildSoil(S.cells); }, 120);
  };
  bus.on('soil', queueSoil);
  bus.on('water', queueSoil);
  bus.on('waterAll', queueSoil);
  bus.on('harvest', queueSoil);
  bus.on('levelup', lv => {
    const lines = { 3: 'الغابة تحسب عليك السنين، لا الدلاء.', 5: '+1 سقف طاقة. التراب صار أخف بيدك.', 8: 'الأشجار تناديك بالاسم الآن.', 12: 'عمّ سرجون بدأ يجاوبك قبل تسأل.' };
    if (lines[lv]) ui.showDialog([{ who: 'عمّ سرجون', mood: 'eerie', text: lines[lv] }]);
  });
  bus.on('idle', (x, z) => { if (started) quest.maybeWhisper({ night: SC.state.night > 0.5, rain: SC.state.rain > 0, moving: false, t: now() }); });
  bus.on('footstep', () => { if (Math.random() > 0.55) sfx('step'); });
  bus.on('sell', (id, n, gold) => tip((C.ITEMS[id] || {}).icon + ' ' + n + ' × ' + fmt(gold / Math.max(1, n)) + ' = 🪙 ' + fmt(gold)));
  bus.on('sellAll', (items, gold) => tip('بعت ' + items + ' قطعة — 🪙 +' + fmt(gold)));
  bus.on('craftDone', uid => { const out = craft.collectDone(uid); if (out.length) { tip(out.map(o => o.got).join(' · ')); sfx('collect'); } });

  /* one sound layer for every state event — panels and game code stay silent */
  const VOICE = {
    gold: 'coin', levelup: 'levelup', plant: 'plant', water: 'water', soil: 'till', harvest: 'harvest',
    ripe: 'grow', pickTool: 'lift', tool: 'click', seed: 'pop', craftStart: 'craft', craftCancel: 'cancel',
    machineBuilt: 'build', upgrade: 'upgrade', cleared: 'chop', hitDebris: 'chop', bridgeBuilt: 'bridge',
    wantBridge: 'bell', plotBought: 'cloud', lore: 'talk', relic: 'sparkle', puzzleSolved: 'riddleOk',
    chapterDone: 'quest', whisper: 'whisper', heartTree: 'bell', ending: 'ending', animalBought: 'animal',
    animalCollected: 'collect', animalFed: 'feed', animalGone: 'error', petAnimal: 'pet', uiError: 'error',
    uiCollect: 'collect', uiHarvest: 'harvest', uiWater: 'water', uiOpen: 'open', uiEsc: 'close', home: 'campfire'
  };
  const QUIET = { hitDebris: 110, cleared: 110, gold: 140, ripe: 200, whisper: 400, footstep: 90 };
  for (const ev in VOICE) bus.on(ev, () => sfx(VOICE[ev], QUIET[ev] || 0));
  bus.on('worldChanged', () => sfx('reveal', 260));
  window.addEventListener('visibilitychange', () => { if (document.hidden && started) save(); });
  window.addEventListener('pagehide', () => { if (started) save(); });
  window.addEventListener('pointerdown', e => { if (placing) moveGhost(e.clientX, e.clientY); });
  window.addEventListener('pointermove', e => { if (placing) moveGhost(e.clientX, e.clientY); }, { passive: true });
  document.addEventListener('click', e => { if (placing) tryPlace(e.clientX, e.clientY); }, true);
  window.addEventListener('error', ev => fatal((ev.message || 'خطأ') + ''));
  window.addEventListener('unhandledrejection', ev => fatal('وعد ما كمل: ' + (ev.reason && ev.reason.message || ev.reason)));
}

/* ═══════════════════════ placement mode ═══════════════════════════════ */
let ghostPt = { x: 0, z: 0 };
function moveGhost(cx, cy) {
  const p = SC.screenToGround(cx, cy, 0.2);
  ghostPt = { x: p.x, z: p.z };
  const ok = placementOk(ghostPt.x, ghostPt.z);
  W.showGhost(ghostPt.x, ghostPt.z, ok);
  ghostOk = ok;
}
function placementOk(x, z) {
  const [cx, cz] = geo.worldToCell(x, z);
  const pid = geo.plotOfCell(cx, cz);
  if (!pid || !plotOwned(pid)) return false;
  if (geo.inWater(x, z, 0.4)) return false;
  if (Math.hypot(x, z) < 2.6) return false;
  for (const m of Object.values(S.machines)) if (Math.hypot(m.x - x, m.z - z) < 2.2) return false;
  for (const d of S.decor) if (Math.hypot(d.x - x, d.z - z) < 1.6) return false;
  for (const a of S.animals) if (Math.hypot(a.x - x, a.z - z) < 1.2) return false;
  for (const pid2 in S.plots) {
    const list = S.plots[pid2].debris || [];
    for (const d of list) if (Math.hypot(d.x - x, d.z - z) < 1.6) return false;
  }
  for (const key in S.cells) { const c = S.cells[key]; if (c && (c.c || (key === geo.cellKey(cx, cz) && c.tilled))) return false; }
  return true;
}
function tryPlace(cx, cy) {
  if (!placing) return;
  if (!ghostOk) {
    const t = $('#hint');
    if (t) { t.textContent = 'اختر مكانًا فاضي على أرضك'; t.classList.remove('hidden'); setTimeout(() => t.classList.add('hidden'), 1600); }
    sfx('error');
    return;
  }
  const p = SC.screenToGround(cx, cy, 0.2);
  const r = placing.kind === 'machine' ? craft.placeMachine(placing.id, p.x, p.z) : craft.placeDecor(placing.id, p.x, p.z);
  if (r.ok) {
    sfx('build');
    tip((placing.def.name || '') + ' — اتصنعت');
    player.goTo(p.x, p.z + 1.6, { run: true });
    SC.shake(0.22);
  } else {
    tip(r.why || 'ما تكدر تبني هنا');
    sfx('error');
  }
  W.hideGhost();
  placing = null;
  changed();
  save();
}

/* ═══════════════════════════════ loop ═══════════════════════════════ */
/* Phones that cannot hold the frame budget drop a tier on their own; a stuttering
   3D farm is worse than a slightly flatter one. */
let pAcc = 0, pFrames = 0, pStreak = 0, pTier = 1;
function watchPerf(dt) {
  if (dt > 0.034) pStreak++; else pStreak = Math.max(0, pStreak - 2);
  pAcc += dt; pFrames++;
  if (pAcc < 3) return;
  const fps = pFrames / pAcc;
  pAcc = 0; pFrames = 0;
  if ((fps < 26 || pStreak > 90) && pTier > 0 && SC.getQuality() !== 'low') {
    pTier--; pStreak = 0;
    SC.setQuality(SC.getQuality() === 'high' ? 'med' : 'low');
    tip('⚙️ خفّفنا الرسوم للحفاظ على السلاسة');
  }
}

function loop(t) {
  requestAnimationFrame(loop);
  if (!lastT) lastT = t;
  let dt = (t - lastT) / 1000;
  lastT = t;
  if (dt > 0.25) dt = 0.25;
  if (document.hidden) return;
  elapsed += dt;

  if (!started) { SC.update(dt, elapsed); return; }

  const dtMs = dt * 1000;
  advanceClock(dtMs);
  SC.setTimeOfDay(S.tod);

  // weather
  const w = S.weather;
  if (w.rain > 0) {
    w.rain = Math.max(0, w.rain - dtMs);
    SC.setRain(clamp(w.rain / 20000, 0, 1) * 0.9);
    if (w.rain === 0) { w.next = now() + 600000 + Math.random() * 900000; sfx('rainStop'); }
  } else if (now() > w.next) {
    w.rain = 45000 + Math.random() * 90000;
    sfx('rain');
    tip('🌧️ مطر — الغابة تسقي نيابة عنك');
  }

  farm.tickCrops(dtMs, w.rain > 0);
  craft.tickMachines();
  stock.tickLivestock(dtMs);
  quest.tickQuest(dtMs, { night: SC.state.night > 0.5, rain: w.rain > 0, moving: player.P.moving, idle: !player.P.moving && !player.P.acting, t: now() });

  const k = input.readKeys();
  if (k) { player.moveVec(k.x, k.z, k.run); SC.CAM.follow = true; } else if (!player.P.goal) player.moveVec(0, 0, false);
  input.pollGamepad(dt);
  player.update(dt);
  player.tickIdle(dt);
  W.tick(dt, elapsed, S);
  SC.update(dt, elapsed);
  watchPerf(dt);

  uiAcc += dt;
  if (uiAcc > 0.25) { uiAcc = 0; ui.tickUI(dt); softRefresh(); }
  saveAcc += dt;
  if (saveAcc > 22) { saveAcc = 0; player.savePos(); save(); }
}

let ripeMemo = -1;
function softRefresh() {
  window.dispatchEvent(new Event('ui:soft'));
  const r = farm.countRipe();
  if (r !== ripeMemo) { ripeMemo = r; if (r > 0 && r % 5 === 0) tip('🌾 ' + r + ' بقعة جاهزة للحصاد'); }
}

/* ═══════════════════════════════ sw ═══════════════════════════════ */
if ('serviceWorker' in navigator) {
  const regSW = () => navigator.serviceWorker.register('sw.js').catch(e => console.warn('[sw]', e && e.message || e));
  if (document.readyState === 'complete') regSW();
  else window.addEventListener('load', regSW, { once: true });
}

/* inspection handle — lets a human (or the smoke harness) drive the game from the console */
window.MH = {
  get S() { return S; }, C, SC, W, geo, player, farm, land, craft, stock, quest, input, Sound, ui, hook,
  panels,
  save, newGame, loadGame, hasSave, wipe, bus, started: () => started,
  give(gold = 5000, energy = 999) {
    addGold(gold, 'debug');
    S.player.energy = Math.min(energyMax(S.player.level), Math.max(energy, S.player.energy));
    S.player.energyAt = now();
    changed(); save();
  },
  openPlot(pid) { const p = C.PLOTS[pid]; if (!p) return 'no plot'; S.gold += p.cost; const r = land.buyPlot(pid); return r && r.ok ? 'bought ' + pid : 'failed ' + pid; }
};
boot();
