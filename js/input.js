import * as SC from './render/scene.js';
import * as player from './game/player.js';
import { S, bus } from './core/state.js';

let canvas = null;
const keys = new Set();
const ptrs = new Map();
let pinchD = 0, pinchView = 0;
let drag = null;
let gpLast = 0;
let enabled = true;

export function setEnabled(v) { enabled = !!v; }
export function isEnabled() { return enabled; }

export function init(cv) {
  canvas = cv;

  canvas.addEventListener('pointerdown', down, { passive: false });
  window.addEventListener('pointermove', move, { passive: false });
  window.addEventListener('pointerup', up, { passive: false });
  window.addEventListener('pointercancel', up, { passive: false });
  canvas.addEventListener('wheel', wheel, { passive: false });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('dblclick', e => { if (enabled) player.command(...ground(e.clientX, e.clientY)); });

  window.addEventListener('keydown', keydown);
  window.addEventListener('keyup', keyup);
  window.addEventListener('blur', () => { keys.clear(); player.moveVec(0, 0, false); });

  window.addEventListener('gamepadconnected', () => bus.emit('pad', true));
  window.addEventListener('gamepaddisconnected', () => bus.emit('pad', false));
  return { keys };
}

function ground(cx, cy) {
  const p = SC.screenToGround(cx, cy, 0);
  return [p.x, p.z];
}

function down(e) {
  if (!enabled) return;
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: false });
  if (ptrs.size === 2) {
    const [a, b] = [...ptrs.values()];
    pinchD = Math.hypot(a.x - b.x, a.y - b.y);
    pinchView = SC.getView();
    drag = null;
    return;
  }
  drag = { x: e.clientX, y: e.clientY, tx: SC.CAM.tx, tz: SC.CAM.tz, t: performance.now(), moved: 0 };
}

function move(e) {
  const p = ptrs.get(e.pointerId);
  if (!p || !enabled) return;
  if (Math.hypot(e.clientX - p.sx, e.clientY - p.sy) > 10) p.moved = true;
  if (ptrs.size === 2) {
    p.x = e.clientX; p.y = e.clientY;
    const [a, b] = [...ptrs.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinchD > 4) SC.setView(pinchView * clamp(pinchD / Math.max(12, d), 0.45, 2.2));
    return;
  }
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
  if (drag.moved > 14) {
    const k = SC.getView() / Math.max(320, window.innerHeight);
    SC.CAM.tx = clamp(drag.tx - dx * k, -72, 72);
    SC.CAM.tz = clamp(drag.tz - dy * k * 1.15, -62, 214);
    SC.CAM.follow = false;
    player.stop();
  }
}

function up(e) {
  const p = ptrs.get(e.pointerId);
  ptrs.delete(e.pointerId);
  if (!p || !enabled) return;
  const quick = performance.now() - p.t < 500;
  if (!p.moved && quick && ptrs.size === 0 && drag) {
    const [gx, gz] = ground(e.clientX, e.clientY);
    player.command(gx, gz);
    SC.CAM.follow = true;
  }
  drag = null;
  if (ptrs.size < 2) pinchD = 0;
}

function wheel(e) {
  if (!enabled) return;
  e.preventDefault();
  SC.zoomBy(e.deltaY > 0 ? 0.11 : -0.11);
}

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

/* ───────────────────────────── keyboard ───────────────────────────── */
const TOOL_KEYS = { '1': 'till', '2': 'water', '3': 'harvest', '4': 'weed', '5': 'axe', '6': 'plant' };
function keydown(e) {
  if (!enabled) return;
  const k = String(e.key || '').toLowerCase();
  if (k) keys.add(k);
  if (e.repeat) return;
  if (TOOL_KEYS[e.key]) { bus.emit('pickTool', TOOL_KEYS[e.key]); return; }
  if (k === 'escape') { bus.emit('uiEsc'); return; }
  if (k === 'e' || k === 'ح') { bus.emit('uiOpen', 'bag'); return; }
  if (k === 'q') { bus.emit('uiOpen', 'shop'); return; }
  if (k === 'm') { bus.emit('uiOpen', 'map'); return; }
  if (k === 'j') { bus.emit('uiOpen', 'quest'); return; }
  if (k === 'r') { bus.emit('uiCollect'); return; }
  if (k === 'f') { bus.emit('uiWater'); return; }
  if (k === 'h') { bus.emit('uiHarvest'); return; }
  if (k === ' ') { player.harvestAround(); e.preventDefault(); }
  if (k === '+' || k === '=') SC.zoomBy(-0.12);
  if (k === '-' || k === '_') SC.zoomBy(0.12);
  if (k === 'c') { SC.CAM.follow = true; SC.focusOn(player.P.x, player.P.z); }
}
/* مفتاح يسقط releasesه يبقى مضغوطاً للأبد: الفلاح ينزلق وحده والنقر يتعطّل.
   المتصفح يفقد رفع المفتاح عند تغيير التركيز أو مع بعض لوحات المفاتيح،
   فنحرّر بالاسم وباسم الرمز معاً، ونفرغ الكل عند أدلّة على حدث ناقص. */
const CODE_KEY = { KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd', ArrowUp: 'arrowup', ArrowDown: 'arrowdown', ArrowLeft: 'arrowleft', ArrowRight: 'arrowright', ShiftLeft: 'shift', ShiftRight: 'shift' };
function keyup(e) {
  const k = String(e.key || '').toLowerCase();
  if (k) keys.delete(k);
  const alt = CODE_KEY[e.code];
  if (alt) keys.delete(alt);
  if (!k && !alt) keys.clear();
}

let gpBase = null;   // وضع المحاور لحظة رؤية المِدخل — السكون ليس رقماً صفرياً
export function pollGamepad(dt) {
  if (!enabled) return;
  if (performance.now() - gpLast < 16) return;
  gpLast = performance.now();
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  let pad = null;
  for (const p of pads) if (p && p.connected) { pad = p; break; }
  if (!pad) { gpBase = null; return; }
  const ax = pad.axes || [], bt = pad.buttons || [];
  /* بعض المداخل (ومحاكاة المتصفح) تبلّغ محوراً ثابتاً على -1 وهو ساكن.
     لو سمعنا الرقم الخام يمشي الفلاح بلا يد أحد، وكل نقرة تُلغى من
     حركة وهمية. نقيس النزوح عن وضع السكون الذي وجده المِدخل بنفسه. */
  if (!gpBase || gpBase.length !== ax.length) gpBase = ax.map(v => Number(v) || 0);
  const rel = i => { const raw = Number(ax[i]) || 0; const off = raw - (gpBase[i] || 0); return Math.abs(off) < 0.22 ? 0 : off; };
  let dx = rel(0), dz2 = rel(1);
  if (!dx && !dz2 && ax.length > 2) { dx = rel(2); dz2 = rel(3); }
  const run = (bt[7] && bt[7].pressed) || (bt[0] && bt[0].pressed);
  if (dx || dz2) { player.moveVec(dx, dz2, run); SC.CAM.follow = true; }
  else if (keys.size === 0) player.moveVec(0, 0, false);
  if (bt[0] && bt[0].pressed && !pollGamepad._a) { pollGamepad._a = 1; bus.emit('padA'); }
  if (!bt[0] || !bt[0].pressed) pollGamepad._a = 0;
  if (bt[2] && bt[2].pressed && !pollGamepad._x) { pollGamepad._x = 1; player.harvestAround(); }
  if (!bt[2] || !bt[2].pressed) pollGamepad._x = 0;
  if (bt[1] && bt[1].pressed && !pollGamepad._b) { pollGamepad._b = 1; bus.emit('uiEsc'); }
  if (!bt[1] || !bt[1].pressed) pollGamepad._b = 0;
  if (bt[3] && bt[3].pressed && !pollGamepad._y) { pollGamepad._y = 1; bus.emit('uiOpen', 'shop'); }
  if (!bt[3] || !bt[3].pressed) pollGamepad._y = 0;
  if (ax.length > 5 && (rel(4) > 0.4 || rel(5) > 0.4)) SC.zoomBy((rel(4) > 0.4 ? 0.9 : -0.9) * dt);
}

/** keyboard movement is applied every frame by main */
export function readKeys() {
  if (!enabled) return null;
  let dx = 0, dz = 0;
  if (keys.has('a') || keys.has('arrowleft')) dx -= 1;
  if (keys.has('d') || keys.has('arrowright')) dx += 1;
  if (keys.has('w') || keys.has('arrowup')) dz -= 1;
  if (keys.has('s') || keys.has('arrowdown')) dz += 1;
  if (!dx && !dz) return null;
  // screen-space: camera looks down -z tilt, so map to world axes
  return { x: dx, z: dz, run: keys.has('shift') };
}
