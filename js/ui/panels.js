/* ============================================================================
   مزرعة الهمسات — js/ui/panels.js
   كل اللوحات فوق الشاشة: المتجر، الحقيبة، الحظيرة، الخريطة، الإعدادات، والآلة.
   الملفات تستدعي: tabsFor / render / renderMachine / hasKind

   === عقد الحظيرة (livestock) ===
  علف وجمع منتجات الحيوانات يعيش في js/game/livestock.js (يُكتب الآن بواسطة غيري)،
   وهذا الملف **لا يستورده** أبداً. بدلاً من ذلك نستدعي خطّافات اللعبة بحذر:
     hook.feedAll()  hook.feedOne(uid)  hook.collectAll()  hook.collectOne(uid)
   كل استدعاء محروس بـ (hook.x && hook.x()). وإذا كان الخطّاف غير مركّب بعد
   نعرض tip('…') بدل الانهيار، فتبقى اللوحة قابلة للاستخدام وتُكمل بقية العمل.
   كل ما عدا ذلك (شراء حيوان، إبعاد حيوان، ذهب، حقيبة) يُنفّذ هنا مباشرة عبر
   مساعدات state.js و craft.js حتى يبقى عدّاد الواجهة صحيحاً.
   ملاحظة: خطّافات js/main.js (selectSeed, placeMachine, placeDecor, buyAnimal,
   drink, feedAll, feedOne, collectAll, collectOne) تُظهر تنبيهها وصوتها وتنادي
   changed() بنفسها، لهذا هذا الملف يسكت بعدها كي ما يكرّر الرسالة.
   وأزرار لوحة الآلة (#mach-up, #mach-collect, #mach-close) مربوطة عند ui.js.
============================================================================ */

import { $, el, clear, esc, tap, hook, changed, tip, confirmBox, itemIcon, itemName, price, nfmt, tfmt, sfx } from './dom.js';
import * as C from '../content/index.js';
import {
  S, spend, canAfford, addGold, addItem, count, marketPrice, invSlots, storageCap,
  plotsCount, plotOwned, unlockedCrops, cropUnlocked, animalUnlocked, feedSourceMachine,
  machineUnlocked, decorUnlocked, knownId, energyNow, energyMax, xpProgress, chapterProgress,
  save, loadGame, hasSave, wipe, timeLabel, plotUnlockGate
} from '../core/state.js';
import {
  recipesFor, startCraft, cancelCraft, collectDone, nextDone, machineLabel,
  machineSlots, machineUpgradeCost, machineCount, sellableItems, sellItem, sellAll, freeSlot, queueLen
} from '../game/craft.js';
import { plotInfo, buyPlot, gateReason, bridgeInfo, buildBridge, plotCost, zoneOf, nextSuggestedPlot } from '../game/land.js';
import { countRipe, countThirsty, harvestAll, waterAll, plotClearPct, debrisIn } from '../game/farm.js';
import * as geo from '../render/geo.js';
import { clamp, now } from '../core/util.js';
import { Sound } from '../core/audio.js';

/* ---------------------------------------------------------------- helpers */

const KINDS = ['shop', 'bag', 'farm', 'map', 'settings'];
export function hasKind(kind) { return KINDS.indexOf(kind) >= 0; }

const num = (v, d) => (Number.isFinite(+v) ? +v : (d || 0));
const pct = (a, b) => (b > 0 ? clamp((a / b) * 100, 0, 100) : 0);
const digit = (n) => nfmt(num(n, 0));

/* أسماء الصوت في نصّ العمل (craft/error/collect…) لا تمرّ كلها على Sound.names،
   ونداء sfx باسم مجهول يسكت بلا خطأ — فنحوّلها للأقرب حتى يسمع اللاعب ردّ فعل. */
const SND_ALIAS = {
  craft: 'machineStart', collect: 'machineDone', upgrade: 'levelup',
  open: 'openPanel', close: 'closePanel', error: 'deny', sell: 'coin'
};
function say(name) { sfx(SND_ALIAS[name] || name); }

/** عنصر بكلاس ثابتة ومحتوى HTML نظيف */
function mk(tag, cls, html) {
  const n = el(tag || 'div', cls || '');
  if (html !== undefined && html !== null) n.innerHTML = html;
  return n;
}
function put(parent, node) { if (parent && node) parent.appendChild(node); return node; }

/** رأس بطاقة موحّد: أيقونة + اسم + سطر وصفي + عدّاد أو شارة — يوفر تكرار 5 أسطر لكل بطاقة */
function cardHead(card, icon, name, tag, extra) {
  const o = extra || {};
  const head = put(card, mk('div', 'card-h'));
  put(head, mk('span', o.ics || 'card-ic', icon));
  const nm = put(head, mk('div', 'mid'));
  put(nm, mk('div', o.nmc || 'card-name', name));
  if (tag) put(nm, mk('div', o.tagCls || 'card-tag', tag));
  if (o.qty) put(head, mk('span', 'qty', o.qty));
  if (o.badge) put(head, mk('span', 'badge', o.badge));
  return nm;
}
function sec(body, title, sub) {
  return put(body, mk('div', 'section-title',
    esc(title) + (sub ? ' <span class="card-tag">' + esc(sub) + '</span>' : '')));
}
function kv(body, label, value) {
  return put(body, mk('div', 'kv', '<span>' + esc(label) + '</span><span>' + value + '</span>'));
}
function rowline(body, html) { return put(body, mk('div', 'rowline', html)); }
function gridOf(parent, cls) { return put(parent || null, mk('div', cls ? 'grid ' + cls : 'grid')); }

/** شريط تقدّم: .bar > i[style.width] */
function bar(parent, p, warn) {
  const b = put(parent, mk('div', 'bar'));
  const i = el('i');
  i.style.width = Math.round(clamp(p, 0, 100)) + '%';
  if (warn) i.style.background = '#e0a03c';
  b.appendChild(i);
  return b;
}

/** زر عام: cls = 'btn' / 'btn mini' / 'btn lock' / 'btn off' */
function button(parent, cls, html, fn) {
  const b = put(parent, mk('button', cls, html));
  b.type = 'button';
  if (fn) tap(b, (e) => { e && e.stopPropagation && e.stopPropagation(); fn(b); });
  return b;
}

/** مجموع مكافأة زينة موجودة (بدل الاعتماد على دوال داخلية) */
function bonusSum(kind) {
  let t = 0;
  const list = (S && S.decor) || [];
  for (const d of list) {
    const def = C.DECOR[d.id];
    if (def && def.bonus && def.bonus[kind]) t += def.bonus[kind];
  }
  return t;
}

/** مقياس سعر البذر حسب عدد القطع المفتوحة */
function seedScale() { return 1 + 0.06 * Math.max(0, plotsCount() - 1); }
function seedPrice(crop) { return Math.max(1, Math.round(num(crop.seedCost, 10) * seedScale())); }

/** هل مرّة امتلك بذر هذه المحصول؟ (يقرّر «من كيس الأرض») */
function seedKnown(crop) {
  const id = crop && crop.seedItem;
  if (!id) return false;
  return count(id) > 0 || !!(S.flags && S.flags['seedSeen:' + id]) || crop.seed === 'buy';
}

/** نص ودّي لزمن بالميلي ثانية */
function dur(ms) { const v = tfmt(Math.max(0, num(ms, 0))); return v; }

/** أيقونة محصول آمنة */
function cropIcon(crop) {
  if (!crop) return '🌱';
  if (crop.icon) return crop.icon;
  const it = C.ITEMS[crop.produceItem];
  if (it && it.icon) return it.icon;
  return itemIcon(crop.seedItem) || '🌱';
}

/** ترجمة شرط الفتح إلى عربية مفهومة */
function unlockText(u) {
  if (!u || u === 'start') return 'متاح من أول نهار';
  const s = String(u);
  if (s.indexOf('plot:') === 0) {
    const pid = s.slice(5);
    const meta = C.PLOTS[pid] || {};
    return 'أرض «' + (meta.name || pid) + '»';
  }
  if (s.indexOf('crop:') === 0) {
    const cid = s.slice(5);
    return 'زرع ' + (C.CROPS[cid] ? C.CROPS[cid].name : itemName(cid));
  }
  if (s.indexOf('machine:') === 0) return 'آلة ' + itemName(s.slice(8));
  if (s.indexOf('animal:') === 0) return 'حيوان ' + itemName(s.slice(7));
  if (s.indexOf('relic:') === 0) return 'أثر ' + (C.RELICS[s.slice(6)] ? C.RELICS[s.slice(6)].name : '');
  if (s.indexOf('puzzle:') === 0) return 'لغز «' + ((C.PUZZLES[s.slice(7)] || {}).title || '') + '»';
  if (s.indexOf('level:') === 0) return 'مستوى ' + s.slice(6);
  if (C.ITEMS[s]) return 'امتلاك ' + itemName(s);
  if (C.CROPS[s]) return 'زرع ' + C.CROPS[s].name;
  return s;
}

/** ترجمة مكافآة الزينة */
function bonusText(b) {
  if (!b) return '';
  const out = [];
  if (b.energyRegenMs) out.push('يسرّع استرجاع الطاقة ' + Math.round(Math.abs(b.energyRegenMs) / 1000) + 'ث');
  if (b.xpGain) out.push('+' + Math.round(b.xpGain * 100) + '% خبرة');
  if (b.sellBonus) out.push('+' + Math.round(b.sellBonus * 100) + '% سعر بيع');
  if (b.happy) out.push('يريّح الحيوانات +' + Math.round(b.happy * 100) + '%');
  if (b.light) out.push('يضيء الليل');
  return out.join(' · ');
}

/** صنف البند (للتجميع في الحقيبة) */
function catOf(id) { const it = C.ITEMS[id]; return (it && it.cat) || 'other'; }
const CAT_ORDER = ['produce', 'material', 'food', 'drink', 'feed', 'seed', 'tool', 'relic', 'other'];
const CAT_LABEL = {
  produce: 'محصول', material: 'مواد', food: 'أكل', drink: 'مشروب', feed: 'علف',
  seed: 'بذر', tool: 'أدوات', relic: 'آثار', goods: 'مصنّع', luxury: 'فاخر', misc: 'متفرق', other: 'متفرق'
};

/* --------------------------------------------------------------- الواجهة */

/** رأس المتجر: ذهب معلن + ملاحظة السوق */
function shopHeader(body, extra) {
  const head = put(body, mk('div', 'rowline'));
  put(head, mk('span', 'price', '🪙 ' + digit(S.gold)));
  const lvl = (S.player && S.player.level) || 1;
  put(head, mk('span', 'badge', 'مستوى ' + lvl));
  const pr = xpProgress();
  if (pr && pr.need) bar(head, pct(pr.cur, pr.need));
  /* the flavour line gets its own row — squeezed into the flex it wrapped
     "🪙 360" onto two lines and looked like a broken counter */
  if (extra) put(body, mk('div', 'note-line', esc(extra)));
  return head;
}

/* ---- بذور ---- */

function shopSeeds(body) {
  shopHeader(body, 'البذر يُشترى بالغالب، وبعضه لا يُشترى بالفلوس');
  const open = unlockedCrops() || [];
  const locked = Object.keys(C.CROPS).filter(id => !cropUnlocked(id));
  sec(body, 'بذور متاحة', open.length + ' نوع');
  const g = gridOf(body);
  if (!open.length) put(body, mk('div', 'empty', 'الأرض لسه ما فتحت شي. افتح قطعة عشان تنفتح البذور.'));
  for (const id of open) put(g, seedCard(C.CROPS[id]));
  if (locked.length) {
    sec(body, 'بذور ما بعد معرفتها', locked.length + ' نوع');
    const lg = gridOf(body);
    for (const id of locked) put(lg, seedTeaser(C.CROPS[id]));
  }
}

function seedCard(crop) {
  if (!crop) return mk('div', 'empty');
  const own = count(crop.seedItem);
  const sp = seedPrice(crop);
  const total = num(crop.stages && crop.stages[3], 0);
  const card = mk('div', 'card');
  const kind = crop.kind === 'tree' ? 'شجر' : (crop.waterEvery ? 'زرع سقاوي' : 'زرع بلا ري');
  const nm = cardHead(card, esc(cropIcon(crop)), esc(crop.name || crop.id),
    esc(kind) + ' · طبقة ' + num(crop.tier, 1), { qty: own > 0 ? '×' + digit(own) : '' });
  const it = C.ITEMS[crop.produceItem] || {};
  put(card, mk('div', 'card-desc', esc(it.desc || 'محصول ينتظر يدك.')));
  kv(card, 'نمو كامل', esc(dur(total)));
  kv(card, 'ريّ', crop.waterEvery ? 'كل ' + esc(dur(crop.waterEvery)) : 'ما يحتاج ري');
  kv(card, 'قطفة', esc(num(crop.yields && crop.yields[0], 1) + '–' + num(crop.yields && crop.yields[1], 1)) + ' حبة');
  const sellOne = marketPrice(crop.produceItem, 1) || num(it.sell, 0);
  const min = num(crop.yields && crop.yields[0], 1);
  kv(card, 'سعر المحصول', '<span class="price">' + esc(price(sellOne)) + '</span> <span class="card-tag">قطفة ≈ 🪙 ' + digit(sellOne * min) + '</span>');
  kv(card, 'خبرة', esc('+' + num(crop.xp, 2)));
  const foot = put(card, mk('div', 'card-foot'));
  const fromBag = crop.seed === 'fromBag' && !seedKnown(crop);
  if (fromBag) {
    put(foot, mk('span', 'badge', 'من كيس الأرض'));
    const b = button(foot, 'btn lock', '🔒 محجوز', () => { tip('اجمع بذورها من الحقل أول شي، وبعدين تنبيع عند البذّار.'); say('error'); });
    b.title = 'اجمع بذورها من الحقل';
  } else {
    put(foot, mk('span', 'price', esc(price(sp))));
    for (const n of [1, 5, 20]) button(foot, 'btn mini', digit(n), () => buySeed(crop, n));
  }
  button(foot, 'btn mini', '🌱 ازرعها', () => {
    /* main.js يبلّغ ويغلّق اللوحة */
    hook.selectSeed && hook.selectSeed(crop.id);
  });
  return card;
}

function buySeed(crop, n) {
  const cost = seedPrice(crop) * n;
  if (!canAfford(cost)) { tip('ذهبك ما يكفي — تحتاج 🪙 ' + digit(cost) + '.'); say('error'); return; }
  if (!spend(cost)) { tip('ما قدرنا نخصم الفلوس.'); say('error'); return; }
  addItem(crop.seedItem, n);
  if (S.flags) S.flags['seedSeen:' + crop.seedItem] = 1;
  say('coin');
  tip('🌱 ' + digit(n) + ' × ' + esc(crop.name) + ' — 🪙 -' + digit(cost));
  changed();
}

function seedTeaser(crop) {
  if (!crop) return mk('div', 'empty');
  const card = mk('div', 'card off');
  cardHead(card, esc(cropIcon(crop)), esc(crop.name || crop.id), '🔒 ' + esc(unlockText(crop.unlock)));
  /* كل البطاقات كانت تحمل السطر نفسه. جدول الأغراض فيه جملة لون لكل محصول،
     فتنعرض هناك وتصير السلّة قابلة للقراءة بدل اثنتين وعشرين نسخة من سطر واحد. */
  const rum = (C.ITEMS[crop.produceItem] || {}).desc;
  put(card, mk('div', 'card-desc', esc(rum ? '«' + rum + '»' : 'ريحة هالزرع ما وصلت لك لحد الآن.')));
  const foot = put(card, mk('div', 'card-foot'));
  put(foot, mk('span', 'badge', 'تفتح بـ ' + esc(unlockText(crop.unlock))));
  button(foot, 'btn mini', '🗺️ وين الأرض؟', () => {
    const pid = String(crop.unlock || '').replace('plot:', '');
    if (pid && pid !== 'start' && hook.focusPlot) { hook.focusPlot(pid); hook.openPlot && hook.openPlot(pid); hook.closeSheet && hook.closeSheet(); say('open'); }
    else tip('هذا الزرع يفتح بشغلة ثانية، مو بأرض.');
  });
  return card;
}

/* ---- حيوانات ---- */

function shopAnimals(body) {
  shopHeader(body, 'كل حيوان يحتاج علفه من آلة قبل ما يخدم');
  const ids = Object.keys(C.ANIMALS);
  const g = gridOf(body);
  for (const id of ids) put(g, animalCard(C.ANIMALS[id]));
}

function animalCard(def) {
  if (!def) return mk('div', 'empty');
  const owned = (S.animals || []).filter(a => a.id === def.id).length;
  const ok = animalUnlocked(def.id);
  const card = mk('div', ok ? 'card' : 'card off');
  const nm = cardHead(card, esc(animalEmoji(def)), esc(def.name || def.id), esc(def.model || 'حظيرة') + ' · حجم ' + num(def.size, 1), { qty: owned > 0 ? 'عندك ×' + digit(owned) : '' });
  const prod = def.produceItem;
  put(card, mk('div', 'card-desc', esc('يعطي ' + itemName(prod) + ' كل ' + dur(def.cycle) + '.')));
  kv(card, 'الثمن', '<span class="price">' + esc(price(num(def.cost, 0))) + '</span>');
  if (def.feedItem) {
    const have = count(def.feedItem);
    const need = num(def.feedPerCycle, 1);
    kv(card, 'علفة', esc(itemIcon(def.feedItem) + ' ' + itemName(def.feedItem)) +
      ' <span class="card-tag">' + digit(need) + ' لكل دورة · عندك ' + digit(have) + '</span>');
  } else {
    kv(card, 'علفة', 'ما يحتاج علف 🌿');
  }
  kv(card, 'كل دورة', esc(dur(def.cycle)));
  kv(card, 'قطفة', esc(itemIcon(prod) + ' ×1') + (def.extraProduce ? ' + <span class="badge">' + esc(itemIcon(def.extraProduce.item)) + ' ' + digit(num(def.extraProduce.chance * 100)) + '%</span>' : ''));
  kv(card, 'خبرة', esc('+' + num(def.xp, 3)));
  const foot = put(card, mk('div', 'card-foot'));
  if (!ok) {
    put(foot, mk('span', 'badge', esc('🔒 ' + animalLockReason(def))));
    button(foot, 'btn lock', '🔒 مقفول', () => { tip(animalLockReason(def)); say('error'); });
  } else {
    put(foot, mk('span', 'price', esc(price(num(def.cost, 0)))));
    button(foot, 'btn', canAfford(num(def.cost, 0)) ? 'اشترِ' : 'ذهب ما يكفي', () => buyAnimal(def));
  }
  return card;
}

function animalEmoji(def) {
  const map = { chicken: '🐔', duck: '🦆', rabbit: '🐇', goat: '🐐', sheep: '🐑', cow: '🐄', beehive: '🐝', silkworm: '🐛', butterfly: '🦋' };
  return map[def.id] || (def.model && map[def.model]) || '🐾';
}

function animalLockReason(def) {
  const have = plotsCount();
  const needPlots = num(def.unlock && def.unlock.plots, 1);
  if (have < needPlots) return 'افتح ' + digit(needPlots - have) + ' قطعة أخرى';
  const needs = (def.unlock && def.unlock.needs) || [];
  const miss = needs.filter(n => !knownId(n));
  if (miss.length) {
    return 'تحتاج: ' + miss.map(n => {
      if (C.CROPS[n]) return 'زرع ' + C.CROPS[n].name;
      if (String(n).indexOf('crop:') === 0) return 'زرع ' + (C.CROPS[String(n).slice(5)] || {}).name;
      return itemName(String(n).replace(/^(item|animal|machine|plot|relic):/, ''));
    }).join(' + ');
  }
  if (def.feedItem) {
    const mid = feedSourceMachine(def.feedItem);
    if (!mid) return 'ما فيه آلة تصنع علفه بعد';
    if (!machineUnlocked(mid)) return 'تفتح آلة ' + itemName(mid) + ' أولاً';
    if (!machineCount(mid)) return 'ابني ' + itemName(mid) + ' من تبويب بناء';
  }
  return 'شروط الفتح ما اكتملت';
}

function buyAnimal(def) {
  const cost = num(def.cost, 0);
  if (!canAfford(cost)) { tip('تحتاج 🪙 ' + digit(cost) + ' — رصيدك ' + digit(S.gold) + '.'); say('error'); return; }
  if (def.feedItem && !machineUnlocked(feedSourceMachine(def.feedItem) || '')) {
    tip('علف هذا الحيوان ما ينصنع لحد الآن.'); say('error'); return;
  }
  /* الشراء نفسه وتبليغه عند main.js — نحن نتحقق فقط إن تكفي الفلوس */
  hook.buyAnimal && hook.buyAnimal(def.id);
}

/* ---- أدوات ---- */

function shopTools(body) {
  shopHeader(body, 'الأداة تُشترى مرة، وبعدين تبدّلها من شريط اليد');
  const ids = Object.keys(C.TOOLS);
  const g = gridOf(body);
  for (const id of ids) put(g, toolCard(C.TOOLS[id]));
}

function toolCard(def) {
  if (!def) return mk('div', 'empty');
  const owned = !!(S.flags && S.flags['tool:' + def.id]) || num(def.cost, 0) <= 0;
  const cost = num(def.cost, 0);
  const active = S.tool === def.id || (S.tool && C.TOOLS[S.tool] && C.TOOLS[S.tool].action === def.action);
  const card = mk('div', 'card');
  const nm = cardHead(card, esc(toolEmoji(def)), esc(def.name || def.id), esc(def.action || def.id) + ' · ⚡' + num(def.energy, 1), { badge: active ? 'بيدك' : (owned ? 'مملوكة' : '') });
  put(card, mk('div', 'card-desc', esc(def.desc || 'عدة شغل للحقل.')));
  const foot = put(card, mk('div', 'card-foot'));
  if (cost > 0) put(foot, mk('span', 'price', esc(price(cost))));
  else put(foot, mk('span', 'card-tag', 'عدة أساس — بلا ثمن'));
  if (!owned) {
    button(foot, 'btn', canAfford(cost) ? 'اشترِ' : 'غالية', () => {
      if (!canAfford(cost)) { tip('نقصك 🪙 ' + digit(cost - S.gold) + '.'); say('error'); return; }
      if (!spend(cost)) { say('error'); return; }
      S.flags['tool:' + def.id] = 1;
      if (C.ITEMS[def.id]) addItem(def.id, 1);
      say('coin');
      tip('✔ ' + esc(def.name) + ' صارت عندك');
      changed();
    });
  }
  button(foot, 'btn mini' + (owned ? '' : ' off'), 'استعمل', () => {
    if (!owned) { tip('اشترِها أول شي.'); say('error'); return; }
    hook.setTool && hook.setTool(def.id);
    say('click');
    tip(esc(def.name) + ' بيدك الآن');
    changed();
  });
  return card;
}

function toolEmoji(def) {
  const a = def.action || def.id;
  return { till: '⛏️', water: '🪣', harvest: '🌾', axe: '🪓', clean: '🧹' }[a] || '🧰';
}

/* ---- زينة ---- */

function shopDecor(body) {
  shopHeader(body, 'الزينة تنفع فعلًا: طاقة، خبرة، سعر بيع، راحة حيوانات');
  const all = Object.keys(C.DECOR);
  const open = all.filter(decorUnlocked);
  const locked = all.filter(id => !decorUnlocked(id));
  sec(body, 'زينة متاحة', open.length + ' قطعة');
  const g = gridOf(body);
  for (const id of open) put(g, decorCard(C.DECOR[id]));
  if (locked.length) {
    sec(body, 'زينة لم تُفتح');
    const lg = gridOf(body);
    for (const id of locked) {
      const d = C.DECOR[id];
      const card = mk('div', 'card off');
      const nm = cardHead(card, esc(decorEmoji(d)), esc(d.name || id), '🔒 ' + esc(unlockText(d.unlock)));
      put(card, mk('div', 'card-desc', esc(d.desc || '')));
      put(lg, card);
    }
  }
}

function decorEmoji(def) {
  return { fence: '🚧', lamp: '🏮', flowerbed: '🌷', well: '⛲', bench: '🪑', statue: '🗿', arc: '🌈', mushroomring: '🍄', birdhouse: '🐦', windchime: '🎐', sign: '🪧', lanternpost: '🔦', pond: '💧', altar: '🕯️' }[(def && def.kind) || ''] || '🪴';
}

function decorCard(def) {
  if (!def) return mk('div', 'empty');
  const placed = ((S.decor || []).filter(d => d.id === def.id)).length;
  const cost = num(def.cost, 0);
  const card = mk('div', 'card');
  const nm = cardHead(card, esc(decorEmoji(def)), esc(def.name || def.id), esc(def.kind || 'زينة'), { qty: placed ? 'راكبة ×' + digit(placed) : '' });
  put(card, mk('div', 'card-desc', esc(def.desc || 'شي يحلّي مدخل مزرعتك.')));
  const bt = bonusText(def.bonus);
  kv(card, 'فايدتها', bt ? esc(bt) : 'شكل بس — وما لها فايدة رقمية');
  const foot = put(card, mk('div', 'card-foot'));
  put(foot, mk('span', 'price', esc(price(cost))));
  button(foot, 'btn', canAfford(cost) ? 'ركّبها' : 'غالية', () => {
    if (!canAfford(cost)) { tip('نقصك 🪙 ' + digit(cost - S.gold) + ' بهالزينة.'); say('error'); return; }
    /* الوضع عند main.js: يقفل اللوحة ويبلّغ ويطلق صوت click */
    hook.placeDecor && hook.placeDecor(def.id);
  });
  return card;
}

/* ---- بناء (آلات + جسور + قطع أرض) ---- */

function shopBuild(body) {
  shopHeader(body, 'الجسر يفتح ما وراه، والأرض المجاورة شرط قبل الشراء');
  sec(body, 'آلات', 'تشتغل بطابور وتطوّر');
  const mg = gridOf(body);
  const mids = Object.keys(C.MACHINES);
  const mOpen = mids.filter(machineUnlocked);
  if (!mOpen.length) put(mg, mk('div', 'empty', 'ما انفتحت آلة لحد الآن — ازرع وافتح أرض.'));
  for (const id of mOpen) put(mg, machineCard(C.MACHINES[id]));
  sec(body, 'جسور');
  const bg = gridOf(body);
  for (const bid of ['br1', 'br2']) put(bg, bridgeCard(bid));
  sec(body, 'قطع أرض متاحة');
  const pg = gridOf(body);
  let free = 0;
  for (const pid of (geo.PLOT_IDS || [])) {
    if (pid === 'br1' || pid === 'br2') continue;
    const info = plotInfo(pid);
    if (info.owned || info.gate) continue;
    free++;
    put(pg, plotCard(info));
  }
  if (!free) put(pg, mk('div', 'empty', 'كل أرض مفتوحة لك، أو ما عندك جار يوصلها.'));
  const gated = (geo.PLOT_IDS || []).filter(pid => {
    if (pid === 'br1' || pid === 'br2') return false;
    const info = plotInfo(pid);
    return !info.owned && !!info.gate;
  });
  if (gated.length) {
    sec(body, 'أرض مقفولة', gated.length + ' قطعة');
    const gg = gridOf(body);
    for (const pid of gated) {
      const info = plotInfo(pid);
      const card = mk('div', 'card off');
      const nm = cardHead(card, '🔒', esc(info.name), esc(info.tag) + ' · ' + esc(zoneOf(pid)));
      /* سبب القفل كان يحتل سطر الحكاية، فأثنتا عشرة قطعة صارت تقرأ السطر نفسه.
         حكاية القطعة موجودة في PLOTS، والسبب ينزل سطر معلومة مثل بقية البطاقات. */
      put(card, mk('div', 'card-desc', esc(info.blurb || 'قطعة تنتظر.')));
      kv(card, 'يفتحها', esc(gateReason(info.gate)));
      const foot = put(card, mk('div', 'card-foot'));
      put(foot, mk('span', 'badge', esc(price(plotCost(pid)))));
      button(foot, 'btn mini', 'وريني المكان', () => { hook.focusPlot && hook.focusPlot(pid); say('open'); });
      put(gg, card);
    }
  }
}

function machineCard(def) {
  if (!def) return mk('div', 'empty');
  const built = machineCount(def.id);
  const cost = num(def.cost, 0);
  const recips = Object.keys(def.recipes || {});
  const card = mk('div', 'card');
  const nm = cardHead(card, machineEmoji(def), esc(def.name || def.id), 'طبقة ' + num(def.tier, 1) + ' · ' + num(def.slots, 2) + ' خانة', { qty: built ? 'عندك ×' + digit(built) : '' });
  put(card, mk('div', 'card-desc', 'تصنع ' + recips.map(rk => itemName(Object.keys((def.recipes[rk] || {}).out || {})[0])).slice(0, 4).join('، ') + '.'));
  kv(card, 'وصفات', esc(String(recips.length)));
  kv(card, 'خانات بالطابور', esc(num(def.slots, 2) + ' خانة، +1 لكل مستوى'));
  const foot = put(card, mk('div', 'card-foot'));
  put(foot, mk('span', 'price', esc(price(cost))));
  button(foot, 'btn', canAfford(cost) ? 'ابنيها' : 'غالية', () => {
    if (!canAfford(cost)) { tip('آلة ' + esc(def.name) + ' تحتاج 🪙 ' + digit(cost) + '.'); say('error'); return; }
    /* الوضع عند main.js: يقفل اللوحة ويبلّغ ويطلق صوت click */
    hook.placeMachine && hook.placeMachine(def.id);
  });
  return card;
}

function machineEmoji(def) {
  return { mill: '🌾', oven: '🔥', feeder: '🥣', press: '🧃', dryer: '☀️', field: '🌿', sawmill: '🪵', carpenter: '🔨', spindle: '🧵', loom: '🧶', sewing: '🪡', refinery: '⚗️', brewer: '⚗️', apiary: '🐝', kiln: '🧱', brewery: '🍺', still: '💧', pot: '🍲' }[(def && def.model) || ''] || '⚙️';
}

function bridgeCard(bid) {
  const info = bridgeInfo(bid);
  if (!info) return mk('div', 'empty', '');
  const card = mk('div', 'card' + (info.built ? ' off' : ''));
  const nm = cardHead(card, info.built ? '🌉' : '🪵', esc(info.name), info.built ? 'قائم' : esc(info.tag || 'يعبر الماء'));
  /* الجسران مختلفان — قصب فوق النهر وحجر فوق وادٍ مغبّر. السطر الموحّد كان
     يمحو الفرق، وحكاية القطعة في PLOTS موجودة أصلاً ومكتوبة لكل جسر. */
  put(card, mk('div', 'card-desc', esc(info.blurb || (info.built ? 'عبرت عليه الأيدي، والوحش صار قريب.' : 'بدونه القطع اللي ورا الماء بعيدة عن يدك.'))));
  kv(card, 'الثمن', '<span class="price">' + esc(price(num(info.cost, 0))) + '</span>');
  const foot = put(card, mk('div', 'card-foot'));
  if (info.built) put(foot, mk('span', 'badge', '✔ مبني'));
  else if (info.gate) put(foot, mk('span', 'badge', esc(gateReason(info.gate))));
  else put(foot, mk('span', 'price', esc(price(num(info.cost, 0)))));
  button(foot, info.built || info.gate ? 'btn lock' : 'btn', info.built ? 'تم' : 'ابنِ الجسر', () => {
    if (info.built) { hook.focusPlot && hook.focusPlot(bid); return; }
    if (info.gate) { tip(gateReason(info.gate)); say('error'); return; }
    const r = buildBridge(bid);
    if (!r || !r.ok) { tip((r && r.why) || 'ما كفى الشرط للبناء'); say('error'); return; }
    say('upgrade');
    tip('🌉 ' + esc(info.name) + ' اكتمل — 🪙 -' + digit(info.cost));
    changed();
  });
  return card;
}

function plotCard(info) {
  const card = mk('div', 'card');
  const nm = cardHead(card, '🟩', esc(info.name), esc(info.tag) + ' · ' + esc(info.pid.toUpperCase()));
  put(card, mk('div', 'card-desc', esc(info.blurb || 'قطعة تنتظر.')));
  kv(card, 'الثمن', '<span class="price">' + esc(price(info.cost)) + '</span>' + (info.afford ? ' <span class="badge">تقدر عليها</span>' : ' <span class="card-tag">نقصك 🪙 ' + digit(info.cost - S.gold) + '</span>'));
  if (info.seed) kv(card, 'معها', esc('بذر ' + (C.CROPS[info.seed] ? C.CROPS[info.seed].name : info.seed)));
  if (info.relic) kv(card, 'معها', esc('أثر: ' + ((C.RELICS[info.relic] || {}).name || info.relic)));
  const foot = put(card, mk('div', 'card-foot'));
  button(foot, 'btn', info.afford ? 'افتحها' : 'ما تكفي', () => {
    const r = buyPlot(info.pid);
    if (!r || !r.ok) { tip((r && r.why) || 'ما قدرنا نشتري'); say('error'); return; }
    say('coin');
    tip('🟩 ' + esc(info.name) + ' صارت أرضك');
    changed();
  });
  button(foot, 'btn mini', '🔍', () => { hook.focusPlot && hook.focusPlot(info.pid); hook.openPlot && hook.openPlot(info.pid); hook.closeSheet && hook.closeSheet(); say('open'); });
  return card;
}

/* ---- مشروبات / وصفات ---- */

function shopDrinks(body) {
  shopHeader(body, 'مشروب الطاقة يردّ لك النَفَس، بس لا تشرب وشغل الطابور ناقص');
  const drinks = (C.ENERGY && C.ENERGY.drinks) || {};
  const ids = Object.keys(drinks);
  if (!ids.length) { put(body, mk('div', 'empty', 'ما وصفات شراب لهذا الموسم.')); return; }
  const g = gridOf(body);
  for (const id of ids) put(g, drinkCard(id, num(drinks[id], 5)));
  put(body, mk('div', 'rowline', '<span class="card-tag">⚡ طاقتك الآن ' + digit(Math.floor(energyNow())) + ' من ' + digit(energyMax((S.player || {}).level || 1)) + '</span>'));
}

function drinkCard(id, restore) {
  const own = count(id);
  const src = drinkSource(id);
  const card = mk('div', 'card');
  const nm = cardHead(card, esc(itemIcon(id)), esc(itemName(id)), 'مشروب يبلع مرة وحدة', { qty: own ? '×' + digit(own) : '' });
  const it = C.ITEMS[id];
  put(card, mk('div', 'card-desc', esc((it && it.desc) || 'يردّ الطاقة ويكمّل النهار.')));
  kv(card, 'يردّ طاقة', '<b>⚡ +' + digit(restore) + '</b>');
  kv(card, 'عندك', digit(own) + ' حبة');
  kv(card, 'يُصنع بـ', src ? (machineUnlocked(src) ? esc(machineEmoji(C.MACHINES[src])) + ' ' + esc(itemName(src)) : '🔒 ' + esc(itemName(src))) : 'وصفة ما انعرفت');
  const foot = put(card, mk('div', 'card-foot'));
  button(foot, own > 0 ? 'btn' : 'btn off', 'اشرب ⚡', () => {
    if (own <= 0) { tip('ما عندك من ' + esc(itemName(id)) + ' — اصنعه بالآلة أول.'); say('error'); return; }
    /* main.js يخصم المشروب ويردّ الطاقة ويبلّغ */
    hook.drink && hook.drink(id);
  });
  if (src && machineUnlocked(src) && !machineCount(src)) {
    button(foot, 'btn mini', 'ابنِ الآلة', () => { hook.openSheet && hook.openSheet('shop', 'build'); });
  }
  return card;
}

/** آلة تصنع هذا البند (بحث بالوصفات) */
function drinkSource(id) {
  for (const mid in C.MACHINES) {
    const rec = C.MACHINES[mid].recipes || {};
    for (const rk in rec) if (rec[rk] && rec[rk].out && rec[rk].out[id]) return mid;
  }
  return null;
}

/* ------------------------------------------------------------ الحقيبة */

function renderBag(body) {
  const inv = (S && S.inv) || {};
  const ids = Object.keys(inv).filter(k => num(inv[k], 0) > 0);
  shopHeader(body, 'الأسعار تتغيّر كل 12 دقيقة — بع وقتها');
  const byCat = {};
  for (const id of ids) {
    const c = catOf(id);
    const key = CAT_ORDER.indexOf(c) >= 0 ? c : 'other';
    (byCat[key] = byCat[key] || []).push(id);
  }
  const order = CAT_ORDER.filter(c => byCat[c] && byCat[c].length);
  const slots = invSlots();
  const cap = storageCap();
  const full = pct(slots, cap);
  const box = put(body, mk('div', 'rowline'));
  put(box, mk('span', 'badge', '🎒 ' + digit(slots) + ' / ' + digit(cap)));
  put(box, mk('span', 'card-tag', 'قيمة الغرض 🪙 ' + digit(invValueSafe())));
  bar(box, full, full > 80);
  if (full > 80) put(box, mk('span', 'badge', 'الحقيبة ثقيلة — بع شوي'));
  if (!ids.length) {
    put(body, mk('div', 'empty', 'حقيبتك فاضية، والأرض ما تنبض بفارغ اليدين. ارجع من الحقل بشي 🌾'));
  }
  for (const cat of order) {
    const list = byCat[cat].sort((a, b) => marketPrice(b, 1) - marketPrice(a, 1));
    sec(body, CAT_LABEL[cat] || cat, list.length + ' نوع');
    const wrap = put(body, mk('div', 'grid wide'));
    for (const id of list) put(wrap, bagRow(id));
    if (cat !== 'seed' && cat !== 'feed' && cat !== 'relic') {
      const r = put(body, mk('div', 'rowline'));
      button(r, 'btn mini', 'بع كل ' + esc(CAT_LABEL[cat] || cat), () => sellCategory(cat));
    }
  }
  /* التذييل: بيع الإنتاج كله */
  const prod = sellableItems().filter(x => {
    const c = catOf(x.id);
    return c !== 'seed' && c !== 'feed';
  });
  const sum = prod.reduce((a, x) => a + num(x.price, 0) * num(x.n, 0), 0);
  const foot = put(body, mk('div', 'bag-sum'));
  kv(foot, 'الخانات', digit(slots) + ' / ' + digit(cap));
  bar(foot, full, full > 80);
  kv(foot, 'قابلة للبيع', digit(prod.length) + ' نوع · 🪙 ' + digit(sum));
  if (sum > 0) {
    button(foot, 'cta', 'بع كل الإنتاج 🪙 +' + digit(sum), () => {
      confirmBox('تبي تبيع كل الإنتاج (غير البذر والعلف) بـ 🪙 ' + digit(sum) + '؟', () => {
        const r = sellAll();
        const got = num(r && r.gold, 0);
        if (!got) { tip('ما فيه شي قابل للبيع.'); say('error'); return; }
        say('coin');
        tip('🪙 +' + digit(got) + ' من ' + digit(num(r.items, 0)) + ' غرض');
        changed();
      }, () => say('click'));
    });
  } else {
    put(foot, mk('div', 'empty', 'ما فيه محصول جاهز للبيع — ازرع واسق وقطف أول.'));
  }
}

function invValueSafe() {
  let v = 0;
  const inv = (S && S.inv) || {};
  for (const k in inv) v += marketPrice(k, 1) * num(inv[k], 0);
  return v;
}

function bagRow(id) {
  const n = num((S.inv || {})[id], 0);
  const it = C.ITEMS[id] || {};
  const unit = marketPrice(id, 1);
  const row = mk('div', 'bag-row');
  put(row, mk('span', 'bag-ic', esc(it.icon || '📦')));
  const nm = put(row, mk('div', 'mid'));
  put(nm, mk('span', 'bag-name', esc(it.name || id)));
  put(nm, mk('span', 'bag-n', ' ×' + digit(n)));
  const isSeed = catOf(id) === 'seed' || catOf(id) === 'feed';
  if (isSeed) put(nm, mk('span', 'badge', 'ما يُباع'));
  else if (!unit) put(nm, mk('span', 'card-tag', 'ثمنه معنوي'));
  put(row, mk('span', 'bag-price', unit ? esc(price(unit)) + '/حبة' : '—'));
  if (unit) {
    button(row, 'btn mini', 'بع 1', () => doSell(id, 1));
    button(row, 'btn mini', 'بع الكل ' + digit(unit * n), () => doSell(id, n));
  }
  if (C.SEED_TO_CROP[id]) {
    button(row, 'btn mini', '🌱', () => {
      const cid = C.SEED_TO_CROP[id];
      hook.selectSeed && hook.selectSeed(cid);
    });
  }
  return row;
}

function doSell(id, n) {
  const r = sellItem(id, n);
  if (!r || !r.ok) { tip((r && r.why) || 'هذا الغرض ما ينبيع'); say('error'); return; }
  say('coin');
  tip('🪙 +' + digit(r.gold) + ' (بيع ' + digit(num(r.n, 1)) + ' × ' + esc(itemName(id)) + ')');
  changed();
}

function sellCategory(cat) {
  const list = sellableItems().filter(x => catOf(x.id) === cat);
  const sum = list.reduce((a, x) => a + num(x.price, 0) * num(x.n, 0), 0);
  if (!sum) { tip('هذا الصنف ما ينبيع.'); say('error'); return; }
  const go = () => {
    let gold = 0, items = 0;
    for (const x of list) { const r = sellItem(x.id, x.n); if (r && r.ok) { gold += r.gold; items += r.n; } }
    if (!gold) { say('error'); return; }
    say('coin');
    tip('🪙 +' + digit(gold) + ' من ' + digit(items) + ' غرض (' + esc(CAT_LABEL[cat] || cat) + ')');
    changed();
  };
  if (list.length > 2) confirmBox('تبيع ' + list.length + ' نوع من «' + (CAT_LABEL[cat] || cat) + '» بـ 🪙 ' + digit(sum) + '؟', go, () => say('click'));
  else go();
}

/* ------------------------------------------------------------ الحظيرة */

function renderFarm(body) {
  const list = (S && S.animals) || [];
  const t = now();
  /* رأس الحظيرة: عدد لكل صنف + الحاجة للعلف */
  const pen = put(body, mk('div', 'pen'));
  const head = put(pen, mk('div', 'card-h'));
  put(head, mk('span', 'card-ic', '🐄'));
  const hn = put(head, mk('div', 'mid'));
  put(hn, mk('div', 'card-name', 'حظيرة ' + esc((S.player && S.player.name) || 'الغابة')));
  put(hn, mk('div', 'card-tag', digit(list.length) + ' حيوان · جاهز ' + digit(list.filter(a => a.ready || num(a.produceAt, 1e18) <= t).length)));
  const counts = {};
  for (const a of list) counts[a.id] = (counts[a.id] || 0) + 1;
  const pills = put(pen, mk('div', 'rowline'));
  if (!list.length) put(pills, mk('span', 'empty', 'الحظيرة فاضية. اشترِ دجاجة من تبويب حيوانات 🐔'));
  for (const id in counts) {
    const def = C.ANIMALS[id] || {};
    put(pills, mk('span', 'pill', esc(animalEmoji(def)) + ' ' + esc(def.name || id) + ' ×' + digit(counts[id])));
  }
  const need = feedNeed();
  if (need.length) {
    const line = put(pen, mk('div', 'rowline'));
    put(line, mk('span', 'card-tag', 'علف الدورة الكاملة:'));
    for (const f of need) {
      put(line, mk('span', 'badge', esc(itemIcon(f.id) + ' ' + itemName(f.id) + ' ' + digit(f.have) + '/' + digit(f.need)) + (f.short > 0 ? ' (ناقص ' + digit(f.short) + ')' : '')));
    }
  }
  const act = put(pen, mk('div', 'card-foot'));
  button(act, 'btn', '🥣 علّف الكل', () => {
    if (hook.feedAll) { hook.feedAll(); say('plant'); }
    else tip('تعليف الحظيرة ما هيّئ بعد — انتظر تحديث اللعبة.');
  });
  button(act, 'btn', '🧺 اجمع الكل', () => {
    if (hook.collectAll) hook.collectAll();
    else tip('جمع الحظيرة ما هيّئ بعد — انتظر تحديث اللعبة.');
  });
  /* حقل */
  const ripe = countRipe(), thirsty = countThirsty();
  sec(body, 'الحقل الآن', 'جاهز ' + digit(ripe) + ' · عطشان ' + digit(thirsty));
  const field = put(body, mk('div', 'rowline'));
  put(field, mk('span', 'pill', '🌾 جاهز للقطف: ' + digit(ripe)));
  put(field, mk('span', 'pill', '💧 يحتاج ري: ' + digit(thirsty)));
  button(field, 'btn mini', 'اقطف الكل', () => {
    const r = harvestAll();
    const n = (r || []).length;
    if (!n) { tip('ما فيه شي ناضج.'); say('error'); return; }
    say('harvest'); tip('🌾 قطفنا ' + digit(n) + ' بقعة'); changed();
  });
  button(field, 'btn mini', 'اروِ الكل', () => {
    const n = waterAll();
    if (!n) { tip('ما فيه بقعة تستاهل الماي الآن، أو طاقتك خلصت.'); say('error'); return; }
    say('water'); tip('💧 روينا ' + digit(n) + ' بقعة'); changed();
  });
  /* البطاقات */
  sec(body, 'الحيوانات', digit(list.length));
  const g = gridOf(body, 'wide');
  for (const a of list) put(g, animalPenCard(a, t));
  /* جاهز الآن */
  const ready = list.filter(a => a.ready || num(a.produceAt, 1e18) <= t);
  sec(body, 'جاهز الآن', digit(ready.length) + ' حيوان');
  if (!ready.length) put(body, mk('div', 'empty', 'ما شي ناضج — الحظيرة تشتغل تحت عينك.'));
  else {
    const rg = gridOf(body, 'wide');
    for (const a of ready) put(rg, readyLine(a));
  }
  /* راحة الحيوانات */
  const happy = bonusSum('happy');
  const info = put(body, mk('div', 'rowline'));
  put(info, mk('span', 'card-tag', '🌷 راحة القطيع من الزينة: ' + (happy > 0 ? '+' + Math.round(happy * 100) + '%' : 'لا شي')));
  put(info, mk('span', 'card-desc', esc(happy > 0
    ? 'كل حوض زهور أو بيت عصافير يرفع الإنتاج ويقلّل العصبية.'
    : 'ما ركّبت شي يريّح الحيوانات — جرب حوض زهور أو بيت عصافير من تبويب زينة.')));
  const hb = put(body, mk('div', 'bar'));
  const hi = el('i'); hi.style.width = Math.round(clamp(happy * 400, 4, 100)) + '%'; hb.appendChild(hi);
}

function feedNeed() {
  const out = [];
  const map = {};
  for (const a of ((S && S.animals) || [])) {
    const def = C.ANIMALS[a.id];
    if (!def || !def.feedItem) continue;
    map[def.feedItem] = num(map[def.feedItem], 0) + num(def.feedPerCycle, 1);
  }
  for (const id in map) {
    const need = map[id], have = count(id);
    out.push({ id, need, have, short: Math.max(0, need - have) });
  }
  return out;
}

function animalPenCard(a, t) {
  const def = C.ANIMALS[a.id] || {};
  const cycle = num(def.cycle, 300000);
  const ready = !!a.ready || num(a.produceAt, 1e18) <= t;
  const left = Math.max(0, num(a.produceAt, t) - t);
  const p = ready ? 100 : pct(cycle - left, cycle);
  const feed = def.feedItem;
  const haveFeed = feed ? count(feed) : 1;
  const perCycle = num(def.feedPerCycle, feed ? 1 : 0);
  const card = mk('div', 'an-card' + (ready ? ' an-ready' : ''));
  const top = put(card, mk('div', 'card-h'));
  const dot = mk('span', 'dot');
  dot.style.background = ready ? '#7bd88f' : '#e0a03c';
  top.appendChild(dot);
  put(top, mk('span', 'an-ic', esc(animalEmoji(def))));
  const nm = put(top, mk('div', 'mid'));
  put(nm, mk('div', 'an-name', esc(def.name || a.id)));
  put(nm, mk('div', 'card-tag', ready ? 'جاهز 🧺' : 'بعد ' + esc(dur(left))));
  const barWrap = put(card, mk('div', 'slot-bar'));
  const bi = el('i'); bi.style.width = Math.round(p) + '%'; barWrap.appendChild(bi);
  kv(card, 'منتجه', esc(itemIcon(def.produceItem || '') + ' ' + itemName(def.produceItem || '')));
  if (feed) {
    put(card, mk('div', 'an-stat', haveFeed >= perCycle
      ? esc(itemIcon(feed) + ' العلف موجود (' + digit(haveFeed) + ')')
      : '⚠️ ناقص علف: ' + esc(itemName(feed)) + ' — عندك ' + digit(haveFeed) + ' من ' + digit(perCycle)));
  } else {
    put(card, mk('div', 'an-stat', 'ترعى وحدها 🌿'));
  }
  if (a.happy) kv(card, 'مزاجها', esc(String(Math.round(num(a.happy, 0) * 100)) + '%'));
  const foot = put(card, mk('div', 'card-foot'));
  button(foot, 'btn mini' + (feed && haveFeed < perCycle ? ' off' : ''), 'علف 🥣', () => {
    if (hook.feedOne) { hook.feedOne(a.uid); say('plant'); }
    else tip('تعليف حيوان واحد ما هيّئ بعد.');
  });
  button(foot, 'btn mini', 'اجمع 🧺', () => {
    if (!ready) { tip('لسه ما اكتملت دورتها — تستاهل بعد ' + dur(left) + '.'); say('error'); return; }
    if (hook.collectOne) hook.collectOne(a.uid);
    else tip('جمع حيوان واحد ما هيّئ بعد.');
  });
  button(foot, 'btn mini', 'ابعدها', () => {
    const back = Math.round(num(def.cost, 0) / 2);
    confirmBox('تبي بعد ' + (def.name || a.id) + ' من الحظيرة؟ يرجع لك 🪙 ' + back + ' نصف الثمن.', () => {
      const i = S.animals.findIndex(x => x.uid === a.uid);
      if (i >= 0) S.animals.splice(i, 1);
      if (back > 0) addGold(back, 'refund');
      say('coin');
      tip('بعدناها — 🪙 +' + digit(back));
      changed();
    }, () => say('click'));
  });
  return card;
}

function readyLine(a) {
  const def = C.ANIMALS[a.id] || {};
  const r = mk('div', 'rowline');
  put(r, mk('span', 'bag-ic', esc(animalEmoji(def))));
  put(r, mk('span', 'bag-name', esc(def.name || a.id)));
  put(r, mk('span', 'badge', esc(itemIcon(def.produceItem || '')) + ' ' + esc(itemName(def.produceItem || ''))));
  button(r, 'btn mini', 'اجمع', () => {
    if (hook.collectOne) hook.collectOne(a.uid);
    else tip('جمع الحظيرة ما هيّئ بعد.');
  });
  return r;
}

/* ------------------------------------------------------------ الخريطة */

function renderMap(body) {
  const ids = (geo.PLOT_IDS || []).filter(x => x !== 'br1' && x !== 'br2');
  const W = geo.WORLD || { minX: -64, maxX: 64, minZ: -56, maxZ: 200 };
  const spanX = Math.max(1, W.maxX - W.minX), spanZ = Math.max(1, W.maxZ - W.minZ);
  /* رأس التقدم */
  const owned = ids.filter(plotOwned);
  let clearTotal = 0;
  for (const pid of owned) clearTotal += clamp(num(plotClearPct(pid), 1), 0, 1);
  const cleared = owned.length ? clearTotal / owned.length : 0;
  const head = put(body, mk('div', 'rowline'));
  put(head, mk('span', 'price', '🪙 ' + digit(S.gold)));
  put(head, mk('span', 'badge', 'أرضك ' + digit(owned.length) + ' / ' + digit(ids.length)));
  put(head, mk('span', 'card-tag', 'تنظيف ' + Math.round(cleared * 100) + '%'));
  bar(head, cleared * 100, cleared < 0.5);
  const suggestion = nextSuggestedPlot();
  if (suggestion) {
    const s = plotInfo(suggestion);
    const line = put(body, mk('div', 'kv'));
    put(line, mk('span', null, 'أقرب خطوة'));
    put(line, mk('span', null, esc(s.name) + ' · ' + esc(price(s.cost)) + ' <button class="btn mini" data-go>روح</button>'));
    const b = $('[data-go]', line);
    if (b) tap(b, () => { hook.focusPlot && hook.focusPlot(suggestion); hook.openPlot && hook.openPlot(suggestion); hook.closeSheet && hook.closeSheet(); say('open'); });
  }
  /* الخريطة */
  const wrap = put(body, mk('div', 'map-wrap'));
  for (const pid of ids) {
    const P = geo.PLOTS[pid];
    if (!P) continue;
    const info = plotInfo(pid);
    const size = clamp(9 + num(P.r, 6) * 2.4, 15, 36);
    const d = mk('button', 'map-plot' + (info.owned ? ' owned' : (!info.gate ? ' next' : (info.gate.type === 'bridge' || info.gate.type === 'relic' ? ' gated' : ' locked'))));
    d.type = 'button';
    d.style.left = (((num(P.x, 0) - W.minX) / spanX) * 100).toFixed(2) + '%';
    d.style.top = (((num(P.z, 0) - W.minZ) / spanZ) * 100).toFixed(2) + '%';
    d.style.width = Math.round(size) + 'px';
    d.style.height = Math.round(size) + 'px';
    d.title = info.name + (info.owned ? ' — أرضك' : ' — ' + price(info.cost));
    d.innerHTML = '<span class="qty">' + esc(String(info.pid).slice(1)) + '</span>';
    tap(d, () => {
      hook.focusPlot && hook.focusPlot(pid);
      hook.openPlot && hook.openPlot(pid);
      say('open');
    });
    wrap.appendChild(d);
  }
  for (const bid in (geo.BRIDGES || {})) {
    const B = geo.BRIDGES[bid];
    if (!B) continue;
    const info = bridgeInfo(bid);
    const d = mk('button', 'map-plot bridge' + (info && info.built ? ' owned' : ' gated'));
    d.type = 'button';
    d.style.left = (((num(B.x, 0) - W.minX) / spanX) * 100).toFixed(2) + '%';
    d.style.top = (((num(B.z, 0) - W.minZ) / spanZ) * 100).toFixed(2) + '%';
    d.style.width = '22px';
    d.style.height = '14px';
    d.title = (info && info.name) || bid;
    d.innerHTML = (info && info.built) ? '🌉' : '🪵';
    tap(d, () => { hook.focusPlot && hook.focusPlot(bid); hook.openPlot && hook.openPlot(bid); say('open'); });
    wrap.appendChild(d);
  }
  /* المفتاح */
  const lg = put(body, mk('div', 'map-legend'));
  const legend = [
    ['#7bd88f', 'أرضك'],
    ['#e5c46a', 'تقدر تشتريها'],
    ['#b78cff', 'مقفولة بشرط'],
    ['#6b7f8d', 'بعيدة ما انفتحت'],
    ['#c9a27a', 'جسر']
  ];
  for (const [col, txt] of legend) {
    const i = mk('span', 'legend-i');
    const sw = el('b'); sw.style.background = col;
    i.appendChild(sw);
    i.appendChild(document.createTextNode(' ' + txt));
    lg.appendChild(i);
  }
  /* تفاصيل القطع المملوكة */
  sec(body, 'أرضك', digit(owned.length) + ' قطعة');
  const g = gridOf(body);
  for (const pid of owned) {
    const info = plotInfo(pid);
    const P = geo.PLOTS[pid] || {};
    const card = mk('div', 'card');
    const head2 = put(card, mk('div', 'card-h'));
    put(head2, mk('span', 'card-ic', '🟩'));
    const nm = put(head2, mk('div', 'mid'));
    put(nm, mk('div', 'card-name', esc(info.name)));
    put(nm, mk('div', 'card-tag', esc(info.tag) + ' · ' + esc(zoneOf(pid))));
    const cp = clamp(num(plotClearPct(pid), 1), 0, 1) * 100;
    kv(card, 'تنظيف', Math.round(cp) + '%');
    bar(card, cp, cp < 60);
    kv(card, 'عوائق', digit(debrisIn(pid).length) + ' شي · مساحتها ' + Math.round(num(P.r, 6)) + ' خطوة');
    const foot = put(card, mk('div', 'card-foot'));
    button(foot, 'btn mini', 'روح هناك', () => { hook.focusPlot && hook.focusPlot(pid); hook.walkTo && hook.walkTo(num(P.x, 0), num(P.z, 0)); hook.closeSheet && hook.closeSheet(); say('open'); });
    button(foot, 'btn mini', 'افتح اللوحة', () => { hook.openPlot && hook.openPlot(pid); hook.closeSheet && hook.closeSheet(); say('click'); });
    put(g, card);
  }
  /* آثار وقصص */
  const relicIds = Object.keys(C.RELICS || {});
  const gotRelics = relicIds.filter(r => S.relics && S.relics[r]);
  sec(body, 'آثار الغابة', digit(gotRelics.length) + ' / ' + digit(relicIds.length));
  const rl = put(body, mk('div', 'rowline'));
  if (!relicIds.length) put(rl, mk('span', 'empty', 'لا آثار لهذا الموسم.'));
  for (const r of relicIds) {
    const def = C.RELICS[r] || {};
    put(rl, mk('span', gotRelics.indexOf(r) >= 0 ? 'pill' : 'badge', esc((gotRelics.indexOf(r) >= 0 ? '✦ ' : '🔒 ') + (def.name || r))));
  }
  const loreN = Object.keys(S.lore || {}).length, pzN = Object.keys(C.PUZZLES || {}).length, pzd = Object.keys(S.puzzles || {}).length;
  const tail = put(body, mk('div', 'rowline'));
  put(tail, mk('span', 'card-tag', '📜 أوراق ' + digit(loreN) + ' · 🧩 ألغاز ' + digit(pzd) + '/' + digit(pzN)));
  put(tail, mk('span', 'card-tag', '⏳ ' + esc(timeLabel()) + ' · اليوم ' + digit(S.day)));
}

/* ------------------------------------------------------------ الإعدادات */

let tipsPick = null, tipsAt = 0;

function renderSettings(body) {
  const st = (S && S.settings) || (S.settings = {});
  const pl = S.player || {};
  sec(body, 'الراعي');
  const prof = put(body, mk('div', 'grid'));
  const pc = mk('div', 'card');
  const head = put(pc, mk('div', 'card-h'));
  put(head, mk('span', 'card-ic', pl.gender === 'girl' ? '👧' : '👦'));
  const hn = put(head, mk('div', 'mid'));
  put(hn, mk('div', 'card-name', esc(pl.name || 'راعي الغابة')));
  put(hn, mk('div', 'card-tag', 'مستوى ' + digit(pl.level || 1)));
  const xp = xpProgress();
  kv(pc, 'خبرة', digit(xp.cur) + ' / ' + digit(xp.need));
  bar(pc, pct(xp.cur, xp.need));
  kv(pc, 'طاقة', digit(Math.floor(energyNow())) + ' / ' + digit(energyMax(pl.level || 1)));
  bar(pc, pct(energyNow(), energyMax(pl.level || 1)));
  kv(pc, 'طقس', esc(weatherText()));
  kv(pc, 'وقت', esc(timeLabel()) + ' — يوم ' + digit(S.day));
  put(prof, pc);
  const ch = (C.CHAPTERS || []).find(x => x.id === S.chapter) || null;
  const cc = mk('div', 'card');
  const chead = put(cc, mk('div', 'card-h'));
  put(chead, mk('span', 'card-ic', '📜'));
  const cn = put(chead, mk('div', 'mid'));
  put(cn, mk('div', 'card-name', esc((ch && ch.title) || 'الفصل الحالي')));
  put(cn, mk('div', 'card-tag', esc((ch && ch.subtitle) || '')));
  put(cc, mk('div', 'card-desc', esc((ch && ch.goal) || 'الغابة ما كتبت لك هدف بعد.')));
  const cp = (ch && chapterProg(ch.id)) || { done: 0, total: 0 };
  if (cp.total) { kv(cc, 'تقدّم', digit(cp.done) + ' / ' + digit(cp.total)); bar(cc, pct(cp.done, cp.total)); }
  put(prof, cc);
  /* صوت */
  sec(body, 'الصوت');
  const sr = put(body, mk('div', 'set-row'));
  put(sr, mk('span', 'set-lab', 'مؤثرات 🎧'));
  const sc = put(sr, mk('div', 'set-ctl'));
  const sRange = el('input'); sRange.type = 'range'; sRange.min = '0'; sRange.max = '1'; sRange.step = '0.05';
  sRange.value = String(clamp(num(st.sfx, 0.75), 0, 1));
  sc.appendChild(sRange);
  const sVal = mk('span', 'card-tag', Math.round(num(st.sfx, 0.75) * 100) + '%');
  sc.appendChild(sVal);
  on2(sRange, 'input', () => {
    const v = clamp(num(sRange.value, 0.7), 0, 1);
    st.sfx = v;
    sVal.textContent = Math.round(v * 100) + '%';
    try { Sound.setSfxVolume && Sound.setSfxVolume(v); } catch (e) { }
    save();
  });
  on2(sRange, 'change', () => { say('click'); changed(); });
  const mr = put(body, mk('div', 'set-row'));
  put(mr, mk('span', 'set-lab', 'موسيقى 🎼'));
  const mc = put(mr, mk('div', 'set-ctl'));
  const mRange = el('input'); mRange.type = 'range'; mRange.min = '0'; mRange.max = '1'; mRange.step = '0.05';
  mRange.value = String(clamp(num(st.music, 0.5), 0, 1));
  mc.appendChild(mRange);
  const mVal = mk('span', 'card-tag', Math.round(num(st.music, 0.5) * 100) + '%');
  mc.appendChild(mVal);
  on2(mRange, 'input', () => {
    const v = clamp(num(mRange.value, 0.5), 0, 1);
    st.music = v;
    mVal.textContent = Math.round(v * 100) + '%';
    try { Sound.setMusicVolume && Sound.setMusicVolume(v); } catch (e) { }
    save();
  });
  on2(mRange, 'change', () => { say('click'); changed(); });
  const muteCur = mutedNow();
  const muteRow = put(body, mk('div', 'set-row'));
  put(muteRow, mk('span', 'set-lab', 'كتم 🔕'));
  const muteSeg = put(muteRow, mk('div', 'seg'));
  button(muteSeg, 'seg-b' + (!muteCur ? ' on' : ''), 'صوت', () => setMuted(false));
  button(muteSeg, 'seg-b' + (muteCur ? ' on' : ''), 'صامت', () => setMuted(true));
  /* صورة */
  sec(body, 'الرسم');
  const qRow = put(body, mk('div', 'set-row'));
  put(qRow, mk('span', 'set-lab', 'الجودة 🖼️'));
  const qSeg = put(qRow, mk('div', 'seg'));
  const cur = st.quality || 'auto';
  for (const q of [['auto', 'تلقائي'], ['low', 'خفيف'], ['med', 'متوسط'], ['high', 'عالٍ']]) {
    button(qSeg, 'seg-b' + (cur === q[0] ? ' on' : ''), q[1], () => {
      st.quality = q[0];
      if (hook.setQuality) hook.setQuality(q[0]);
      else tip('ضبط الجودة راح يشتغل بأول تحريك للكاميرا.');
      save(); say('click'); changed();
    });
  }
  const hRow = put(body, mk('div', 'set-row'));
  put(hRow, mk('span', 'set-lab', 'التلميحات 💬'));
  const hSeg = put(hRow, mk('div', 'seg'));
  button(hSeg, 'seg-b' + (st.hints !== false ? ' on' : ''), 'مفتوحة', () => { st.hints = true; save(); say('click'); changed(); });
  button(hSeg, 'seg-b' + (st.hints === false ? ' on' : ''), 'مغلقة', () => { st.hints = false; save(); say('click'); changed(); });
  /* حفظ */
  sec(body, 'الحفظ');
  const saveRow = put(body, mk('div', 'set-row'));
  put(saveRow, mk('span', 'set-lab', hasSave() ? 'فيه موسم محفوظ ✔' : 'لا شي محفوظ بعد'));
  const saveCtl = put(saveRow, mk('div', 'set-ctl'));
  button(saveCtl, 'btn mini', '💾 احفظ الآن', () => { save(); tip('💾 حفظنا موسمك'); say('click'); });
  button(saveCtl, 'btn mini', '↻ رجّع آخر حفظ', () => {
    const g = loadGameSafe();
    if (!g) { tip('ما لقينا حفظ نرجع له.'); say('error'); return; }
    tip('الحفظ موجود — يغلق ويطلع عند فتح اللعبة من جديد.');
  });
  const danger = put(body, mk('div', 'set-row'));
  put(danger, mk('span', 'set-lab', 'موسم جديد 🌱'));
  const dc = put(danger, mk('div', 'set-ctl'));
  button(dc, 'btn lock', 'ابدأ موسماً جديداً', () => {
    confirmBox('هذا يمسح كل شي: أرضك وحقيبتك وحيواناتك. متأكد؟', () => {
      wipe();
      tip('🍃 نبدأ من الصفر');
      try { location.reload(); } catch (e) { }
    }, () => tip('طلعت بسلام ✔'));
  });
  /* إحصاء */
  sec(body, 'دفتر الحساب');
  const sb = put(body, mk('div', 'grid'));
  const stat = mk('div', 'card');
  const stt = S.stats || {};
  const metres = Math.round(num(stt.distance, 0) * num(geo.CELL, 2.2));
  kv(stat, 'محصول مقصوص', digit(stt.harvested));
  kv(stat, 'صناعة الآلات', digit(stt.crafted));
  kv(stat, 'أغراض مباعة', digit(stt.sold));
  kv(stat, 'دخل', '<span class="price">🪙 +' + digit(stt.earned) + '</span>');
  kv(stat, 'صرف', '<span class="price">🪙 -' + digit(stt.spent) + '</span>');
  kv(stat, 'أرض نظّفتها', digit(stt.cleared) + ' غرض');
  kv(stat, 'ألغاز حُلّت', digit(stt.puzzles));
  kv(stat, 'مشيت', digit(metres) + ' متر (' + digit(Math.round(metres / 1000 * 10) / 10) + ' كم)');
  kv(stat, 'حقيبة', digit(invSlots()) + ' / ' + digit(storageCap()) + ' خانة');
  kv(stat, 'آلات', digit(Object.keys(S.machines || {}).length) + ' · حيوانات ' + digit((S.animals || []).length) + ' · زينة ' + digit((S.decor || []).length));
  put(sb, stat);
  /* كيف ألعب */
  sec(body, 'كيف ألعب');
  const tips = pickTips();
  const tl = put(body, mk('div', 'grid'));
  for (const line of tips) {
    const c = mk('div', 'card');
    put(c, mk('span', 'card-ic', '🜃'));
    put(c, mk('div', 'card-desc', esc(line)));
    put(tl, c);
  }
  const keys = put(body, mk('div', 'rowline'));
  for (const k of ['لمس/سحب للتحريك', 'عجلة الفأرة للتقريب', 'A D W S', 'ذراع تحكم', 'مسافة = الأداة الحالية']) {
    put(keys, mk('span', 'pill', esc(k)));
  }
}

function on2(n, ev, fn) { if (n) n.addEventListener(ev, fn); }

function mutedNow() {
  try {
    if (Sound.getLevels) { const l = Sound.getLevels(); if (l && typeof l.muted === 'boolean') return l.muted; }
  } catch (e) { }
  return !!(S.settings && S.settings.muted);
}
function setMuted(want) {
  const cur = mutedNow();
  if (cur !== want) { try { Sound.toggleMute && Sound.toggleMute(); } catch (e) { } }
  if (S.settings) S.settings.muted = want;
  save();
  say(want ? 'click' : 'unlock');
  tip(want ? '🔕 كتمنا الصوت' : '🔊 رجع الصوت');
  changed();
}
function weatherText() {
  const w = S.weather || {};
  if (num(w.rain, 0) > 0.5) return '🌧️ ماي نازل';
  const t = num(S.tod, 0.25);
  if (t < 0.1 || t > 0.92) return '🌙 ليل';
  if (t < 0.25) return '🌅 صبح';
  if (t < 0.7) return '☀️ نهار';
  return '🌇 غروب';
}
function chapterProg(id) {
  try { return chapterProgress(id); } catch (e) { return { done: 0, total: 0 }; }
}
function loadGameSafe() { try { return loadGame(); } catch (e) { return null; } }

function pickTips() {
  const all = (C.TIPS || []).slice();
  if (!all.length) return ['اسقِ زرعك قبل ما تشدّ الشمس.'];
  if (tipsPick && tipsPick.length && now() - tipsAt < 90000) return tipsPick;
  tipsAt = now();
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = all[i]; all[i] = all[j]; all[j] = tmp;
  }
  tipsPick = all.slice(0, Math.min(6, all.length));
  return tipsPick;
}

/* ------------------------------------------------------------ اللوحات */

export function render(kind, tab, body) {
  if (!body || !S) return;
  clear(body);
  try {
    if (kind === 'shop') renderShop(body, tab);
    else if (kind === 'bag') renderBag(body);
    else if (kind === 'farm') renderFarm(body);
    else if (kind === 'map') renderMap(body);
    else if (kind === 'settings') renderSettings(body);
    else put(body, mk('div', 'empty', 'لا لوحة بهذا الاسم.'));
  } catch (err) {
    console.warn('[panels]', kind, err);
    clear(body);
    put(body, mk('div', 'empty', 'اللوحة تعثّرت، بس لعبتك سليمة. جرّب تفتحها ثاني 🌿'));
  }
}

function renderShop(body, tab) {
  const id = tab || 'seeds';
  if (id === 'seeds') shopSeeds(body);
  else if (id === 'animals') shopAnimals(body);
  else if (id === 'tools') shopTools(body);
  else if (id === 'decor') shopDecor(body);
  else if (id === 'build') shopBuild(body);
  else if (id === 'drinks') shopDrinks(body);
  else {
    put(body, mk('div', 'empty', 'تبويب ما عرفناه.'));
    shopSeeds(body);
  }
}

export function tabsFor(kind) {
  if (!S || kind !== 'shop') return null;
  const tabs = (C.SHOP && C.SHOP.tabs) || [];
  const out = [];
  for (const t of tabs) {
    const o = { id: t.id, name: t.name };
    const b = shopBadge(t.id);
    if (b > 0) o.badge = b;
    out.push(o);
  }
  return out.length ? out : null;
}

function shopBadge(tab) {
  try {
    if (tab === 'seeds') {
      return (unlockedCrops() || []).filter(id => {
        const c = C.CROPS[id];
        return c && seedKnown(c) && canAfford(seedPrice(c)) && count(c.seedItem) === 0;
      }).length;
    }
    if (tab === 'animals') {
      return Object.keys(C.ANIMALS).filter(id => animalUnlocked(id) && canAfford(num(C.ANIMALS[id].cost, 0)) &&
        !(S.animals || []).some(a => a.id === id)).length;
    }
    if (tab === 'tools') {
      return Object.keys(C.TOOLS).filter(id => {
        const t = C.TOOLS[id];
        return num(t.cost, 0) > 0 && !S.flags['tool:' + id] && canAfford(num(t.cost, 0));
      }).length;
    }
    if (tab === 'decor') {
      return Object.keys(C.DECOR).filter(id => decorUnlocked(id) && canAfford(num(C.DECOR[id].cost, 0)) &&
        !(S.decor || []).some(d => d.id === id)).length;
    }
    if (tab === 'build') {
      let n = Object.keys(C.MACHINES).filter(id => machineUnlocked(id) && canAfford(num(C.MACHINES[id].cost, 0))).length;
      for (const pid of (geo.PLOT_IDS || [])) {
        if (pid === 'br1' || pid === 'br2') continue;
        if (!plotOwned(pid) && !plotUnlockGate(pid) && canAfford(plotCost(pid))) n++;
      }
      for (const b of ['br1', 'br2']) {
        const info = bridgeInfo(b);
        if (info && !info.built && !info.gate && canAfford(info.cost)) n++;
      }
      return n;
    }
    if (tab === 'drinks') {
      const d = (C.ENERGY && C.ENERGY.drinks) || {};
      return Object.keys(d).filter(id => count(id) > 0).length;
    }
  } catch (e) { }
  return 0;
}

/* --------------------------------------------------------- لوحة الآلة
   أزرار اللوحة العلوية (#mach-up / #mach-collect / #mach-close) مربوطة عند
   js/ui/ui.js — نحن نرسم المحتوى وخانات الطابور فقط. */

export function renderMachine(uid, root) {
  if (!root || !S) return;
  const m = (S.machines || {})[uid];
  const def = m && C.MACHINES[m.id];
  const name = $('#mach-name', root) || $('#mach-name');
  const lvl = $('#mach-lvl', root) || $('#mach-lvl');
  const q = $('#mach-queue', root) || $('#mach-queue');
  const rec = $('#mach-recipes', root) || $('#mach-recipes');
  const up = $('#mach-up', root) || $('#mach-up');
  const col = $('#mach-collect', root) || $('#mach-collect');
  if (!m || !def) {
    if (name) name.textContent = 'آلة';
    if (lvl) lvl.textContent = 'ما لقينا هالآلة';
    if (q) { clear(q); put(q, mk('div', 'slot idle', 'خانة فارغة')); }
    if (rec) { clear(rec); put(rec, mk('div', 'empty', 'غلاق الآلة انكسر — ارجع لها من الحقل.')); }
    if (up) up.classList.add('off');
    if (col) col.classList.add('off');
    return;
  }
  const level = num(m.level, 1);
  const slots = machineSlots(def, level);
  const t = now();
  if (name) name.textContent = def.name || m.id;
  if (lvl) lvl.textContent = 'مستوى ' + level + ' · طبقة ' + num(def.tier, 1) + ' · ' + slots + ' خانة · صنعت ' + digit(m.made || 0);
  /* الطابور */
  if (q) {
    clear(q);
    const queue = m.queue || [];
    for (let i = 0; i < slots; i++) {
      const it = queue[i];
      if (!it) {
        put(q, mk('div', 'slot idle', '<span class="slot-name">خانة فارغة</span><span class="slot-time">اختار وصفة تحت</span>'));
        continue;
      }
      const r = (def.recipes || {})[it.rk] || {};
      const outName = Object.keys(r.out || {}).map(k => itemName(k)).join(' + ') || 'شي';
      const outIcon = Object.keys(r.out || {})[0];
      const done = t >= num(it.end, t);
      const isHead = i === 0;
      const remain = Math.max(0, num(it.end, t) - t);
      const span = Math.max(1, num(it.end, t) - num(it.start, t));
      const s = mk('div', 'slot ' + (done && isHead ? 'done' : 'busy'));
      put(s, mk('div', 'slot-name', esc((itemIcon(outIcon) || '⚙️') + ' ' + outName)));
      const sb = put(s, mk('div', 'slot-bar'));
      const bi = el('i');
      bi.style.width = Math.round(done ? 100 : clamp((span - remain) / span * 100, 2, 100)) + '%';
      sb.appendChild(bi);
      if (done && isHead) {
        put(s, mk('div', 'slot-time', '✔ جاهز — اجمعه ▸'));
        button(s, 'btn mini', '🧺 اجمع', () => collectMachine(uid));
      } else if (done) {
        put(s, mk('div', 'slot-time', 'خلص، ينتظر دوره'));
      } else {
        put(s, mk('div', 'slot-time', esc(tfmt(remain)) + (isHead ? '' : ' · بالانتظار')));
        if (isHead) button(s, 'btn mini', 'إلغاء ↩', () => {
          const r2 = cancelCraft(uid, 0);
          if (r2 && r2.ok) { tip('↩ رجعت المواد للطابور'); say('click'); changed(); }
        });
      }
      q.appendChild(s);
    }
  }
  /* الوصفات */
  if (rec) {
    clear(rec);
    const list = recipesFor(uid) || [];
    if (!list.length) {
      put(rec, mk('div', 'empty', 'ما فيه وصفات بهالآلة بعد.'));
    }
    for (const r of list) put(rec, recipeRow(uid, def, m, r));
    const made = mk('div', 'kv');
    put(made, mk('span', null, 'هالآلة صنعت'));
    put(made, mk('span', null, digit(m.made || 0) + ' · الطابور ' + digit(queueLen(uid)) + '/' + digit(slots) +
      ' · كل مستوى −10% زمن و+1 خانة'));
    rec.appendChild(made);
  }
  /* تطوير */
  if (up) {
    const maxed = level >= 4;
    const cost = machineUpgradeCost(def, level);
    up.classList.toggle('off', maxed || !canAfford(cost));
    up.textContent = maxed ? '✔ أعلى مستوى' : 'طوّر 🪙 ' + digit(cost);
    up.title = maxed ? 'صارت بمستواها الأخير' : '−10% زمن و+1 خانة';
  }
  /* جمع */
  if (col) {
    const readyN = (m.queue || []).filter(it => t >= num(it.end, t)).length;
    col.classList.toggle('off', readyN === 0);
    col.textContent = readyN ? 'اجمع الجاهز 🧺 (' + readyN + ')' : 'ما شي جاهز';
  }
}

function recipeRow(uid, def, m, r) {
  const rk = r.rk;
  const rd = r.def || {};
  const row = mk('div', 'rec');
  const outs = Object.keys(rd.out || {});
  const ins = Object.keys(rd.in || {});
  put(row, mk('span', 'rec-ic', esc(itemIcon(outs[0]) || '⚙️')));
  put(row, mk('div', 'rec-name', esc(outs.map(k => itemName(k)).join(' + ') || 'وصفة')));
  const inWrap = mk('div', 'rec-in');
  for (const k of ins) {
    const have = count(k), want = num(rd.in[k], 1);
    const p = mk('span', 'pill', esc(itemIcon(k)) + ' ' + digit(want) + (have < want ? ' ⚠️' : ''));
    p.title = itemName(k) + ' — عندك ' + have;
    inWrap.appendChild(p);
  }
  row.appendChild(inWrap);
  put(row, mk('div', 'rec-out', esc(outs.map(k => itemIcon(k) + '×' + num(rd.out[k], 1)).join(' '))));
  put(row, mk('div', 'rec-time', esc(tfmt(num(r.time, num(rd.ms, 120000)))) + ' · ⚡+' + digit(num(rd.xp, 4))));
  if (r.locked) {
    put(row, mk('span', 'badge', '🔒 مستوى ' + digit(num(rd.needsPlayerLevel, 1))));
    button(row, 'btn lock rec-go', '🔒', () => { tip('تحتاج مستوى ' + num(rd.needsPlayerLevel, 1) + ' لهاي الوصفة.'); say('error'); });
    return row;
  }
  button(row, 'btn rec-go' + (r.can ? '' : ' off'), 'اصنع', () => runCraft(uid, def, rk, 1, r));
  if (freeSlot(uid)) {
    const n3 = Math.min(3, Math.max(1, machineSlots(def, num(m.level, 1)) - queueLen(uid)));
    button(row, 'btn mini', '×' + digit(n3), () => runCraft(uid, def, rk, n3, r));
  }
  if (!r.can) put(row, mk('span', 'badge', 'مكونات ناقصة'));
  return row;
}

function runCraft(uid, def, rk, times, r) {
  if (!r.can) {
    const miss = Object.keys((r.def && r.def.in) || {}).filter(k => count(k) < num(r.def.in[k], 1));
    tip('ناقصك: ' + (miss.map(k => itemName(k) + ' ×' + (num(r.def.in[k], 1) - count(k))).join('، ') || 'شي'));
    say('error');
    return;
  }
  if (!freeSlot(uid)) { tip('الطابور ممتلئ — اجمع أو طوّر الآلة.'); say('error'); return; }
  const res = startCraft(uid, rk, times);
  if (!res || !res.ok) { tip((res && res.why) || 'ما قدرنا نبدأ'); say('error'); return; }
  say('craft');
  tip('⚙️ بدأنا ' + digit(res.n) + ' دورة — ' + esc(machineLabel(uid) || itemName(Object.keys((r.def.out || {})[0] || ''))));
  changed();
}

/** يفرّغ طابور الآلة (collectDone) — غير جمع الحظيرة hook.collectAll */
function collectMachine(uid) {
  const got = collectDone(uid) || [];
  if (!got.length) { tip('لسه ما اكتملت الدورة — بعد ' + tfmt(nextDone(uid))); say('error'); return; }
  const line = got.map(x => x.got || '').filter(Boolean).join('  ·  ');
  say('collect');
  tip('🧺 وصلك: ' + esc(line || got.length + ' دفعة'));
  changed();
}
