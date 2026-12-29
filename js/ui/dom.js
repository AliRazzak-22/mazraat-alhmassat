import { fmt, fmtTime } from '../core/util.js';
import * as C from '../content/index.js';
import { Sound } from '../core/audio.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

export function el(tag = 'div', cls = '', html = '') {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html !== '') n.innerHTML = html;
  return n;
}
export function clear(n) { if (n) while (n.firstChild) n.removeChild(n.firstChild); return n; }
export function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
export function on(n, ev, fn, opts) { if (n) n.addEventListener(ev, fn, opts); return () => n.removeEventListener(ev, fn, opts); }
export function tap(n, fn) {
  // unified activation: instant on touch, and still fired by keyboard / synthetic clicks
  let sx = 0, sy = 0, moved = false, viaPointer = false;
  on(n, 'pointerdown', e => { sx = e.clientX; sy = e.clientY; moved = false; }, { passive: true });
  on(n, 'pointermove', e => { if (Math.hypot(e.clientX - sx, e.clientY - sy) > 12) moved = true; }, { passive: true });
  on(n, 'pointerup', e => {
    if (moved) return;
    viaPointer = true;
    setTimeout(() => { viaPointer = false; }, 400);
    e.preventDefault();
    fn(e);
  });
  on(n, 'click', e => { if (viaPointer) return; fn(e); });
}
export function delegate(root, sel, ev, fn) {
  return on(root, ev, e => {
    const t = e.target.closest && e.target.closest(sel);
    if (t && root.contains(t)) fn(e, t);
  });
}

export const nfmt = fmt;
export const tfmt = fmtTime;

export function itemIcon(id) {
  const it = C.ITEMS[id];
  if (it && it.icon) return it.icon;
  const crop = Object.keys(C.CROPS).find(k => C.CROPS[k].produceItem === id || C.CROPS[k].seedItem === id);
  if (crop) return C.CROPS[crop].icon || '🌱';
  return '📦';
}
export function itemName(id) {
  if (C.ITEMS[id]) return C.ITEMS[id].name;
  for (const k in C.CROPS) if (C.CROPS[k].produceItem === id || C.CROPS[k].seedItem === id) return C.CROPS[k].name;
  for (const k in C.MACHINES) if (k === id) return C.MACHINES[k].name;
  for (const k in C.ANIMALS) if (k === id) return C.ANIMALS[k].name;
  return id;
}
export function price(n) { return '🪙 ' + fmt(n); }

/* UI code speaks friendly names; audio.js owns a fixed vocabulary. */
const ALIAS = {
  error: 'deny', deny: 'deny', cancel: 'cancel', no: 'deny',
  page: 'swipe', swipe: 'swipe', open: 'openPanel', close: 'closePanel',
  collect: 'coin', coin: 'coin', gold: 'coin', reward: 'coin',
  talk: 'chime', dialogue: 'chime', hint: 'toast', toast: 'toast',
  build: 'place', place: 'place', lift: 'lift', craft: 'machineStart',
  craftDone: 'machineDone', upgrade: 'sparkle', sparkle: 'sparkle',
  step: 'stepGrass', run: 'stepGrass', walkWater: 'stepWater',
  riddle: 'puzzleReveal', riddleOk: 'puzzleWin', riddleNo: 'puzzleFail',
  pet: 'rustle', animal: 'chicken', feed: 'pop',
  drink: 'drip', sip: 'drip', eat: 'pop',
  reveal: 'revealLight', cloud: 'cloudClear', bridge: 'bridgeBuild',
  rainStop: 'wind', night: 'darkSting', dread: 'tensionRiser', ending: 'endingSoft',
  till: 'till', plant: 'plant', water: 'water', harvest: 'harvest',
  chop: 'chop', weed: 'cleanWeed', grow: 'grow', sell: 'sell', buy: 'buy',
  unlock: 'unlock', levelup: 'levelup', quest: 'quest', whisper: 'whisper',
  click: 'click', tick: 'logTick', rain: 'rain', wind: 'wind', bell: 'bell'
};
const KNOWN = new Set(['click', 'cancel', 'openPanel', 'closePanel', 'swipe', 'stepGrass', 'stepDirt', 'stepWater',
  'till', 'plant', 'water', 'grow', 'harvest', 'pick', 'chop', 'haul', 'cleanWeed', 'coin', 'buy', 'sell', 'deny',
  'place', 'lift', 'cloudClear', 'revealLight', 'bridgeBuild', 'unlock', 'levelup', 'quest', 'puzzleReveal',
  'puzzleWin', 'puzzleFail', 'chicken', 'duck', 'cow', 'goat', 'sheep', 'rabbit', 'bee', 'bird', 'frog', 'cricket',
  'whisper', 'wind', 'rain', 'thunder', 'heartbeat', 'rustle', 'machineStart', 'machineLoop', 'machineDone',
  'waterWheel', 'sawmillLoop', 'millLoop', 'chime', 'bell', 'doorCreak', 'fireCrackle', 'campfire', 'sparkle',
  'whoosh', 'pop', 'toast', 'cut', 'digDeep', 'splash', 'drip', 'logTick', 'magicShimmer', 'darkSting',
  'tensionRiser', 'endingSoft', 'endingDark']);
const lastAt = Object.create(null);

export function sfx(n, throttleMs) {
  const real = KNOWN.has(n) ? n : (ALIAS[n] || 'click');
  if (throttleMs) {
    const t = Date.now();
    if (lastAt[real] && t - lastAt[real] < throttleMs) return;
    lastAt[real] = t;
  }
  try { Sound.sfx(real); } catch (e) { }
}
export function soundName(n) { return KNOWN.has(n) ? n : (ALIAS[n] || 'click'); }

/** any panel that mutates game state calls this; hud + open sheet refresh on it */
export function changed() { window.dispatchEvent(new CustomEvent('ui:changed')); }

/**
 * Actions only the game runtime can perform. main.js assigns every one of these
 * during boot. Panel code must always call them as `hook.name && hook.name(...)`
 * so a missing implementation never throws.
 */
export const hook = {
  selectSeed(cropId) { },       // make this crop the active "plant" tool
  setTool(toolId) { },         // switch active hand tool
  placeMachine(machineId) { }, // close sheet + enter build mode for that machine
  placeDecor(decorId) { },     // close sheet + enter decor placement mode
  buyAnimal(animalId) { },     // purchase + spawn in pen
  focusPlot(plotId) { },       // move camera to a plot
  openPlot(plotId) { },        // show the buy/inspect card for a plot
  drink(itemId) { },           // consume a restoring item
  walkTo(x, z) { },            // send the character somewhere
  rebuild() { },               // full scene rebuild after a load/reset
  closeSheet() { },
  openSheet(kind, tab) { }
};

export function tip(text, ms = 2200) {
  const host = $('#toasts');
  if (!host) return;
  const t = el('div', 'toast');
  t.innerHTML = text;
  host.appendChild(t);
  requestAnimationFrame(() => t.classList.add('on'));
  setTimeout(() => {
    t.classList.remove('on');
    setTimeout(() => t.remove(), 420);
  }, ms);
  while (host.children.length > 5) host.firstChild.remove();
}

export function confirmBox(question, onYes, onNo) {
  const host = $('#popups');
  if (!host) { onYes && onYes(); return; }
  const wrap = el('div', 'cfm');
  wrap.innerHTML = `<div class="cfm-box"><p>${esc(question)}</p><div class="cfm-btns">
    <button class="cta sm" data-y>نعم</button><button class="ghost sm" data-n>لا</button></div></div>`;
  host.appendChild(wrap);
  const kill = () => wrap.remove();
  tap($('[data-y]', wrap), () => { kill(); onYes && onYes(); });
  tap($('[data-n]', wrap), () => { kill(); onNo && onNo(); });
}
