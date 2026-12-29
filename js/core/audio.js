const NAMES = [
  'click', 'cancel', 'openPanel', 'closePanel', 'swipe',
  'stepGrass', 'stepDirt', 'stepWater',
  'till', 'plant', 'water', 'grow', 'harvest', 'pick', 'chop', 'haul', 'cleanWeed',
  'coin', 'buy', 'sell', 'deny', 'place', 'lift',
  'cloudClear', 'revealLight', 'bridgeBuild', 'unlock', 'levelup', 'quest',
  'puzzleReveal', 'puzzleWin', 'puzzleFail',
  'chicken', 'duck', 'cow', 'goat', 'sheep', 'rabbit', 'bee', 'bird', 'frog', 'cricket',
  'whisper', 'wind', 'rain', 'thunder', 'heartbeat', 'rustle',
  'machineStart', 'machineLoop', 'machineDone', 'waterWheel', 'sawmillLoop', 'millLoop',
  'chime', 'bell', 'doorCreak', 'fireCrackle', 'campfire', 'sparkle', 'whoosh', 'pop',
  'toast', 'cut', 'digDeep', 'splash', 'drip', 'logTick', 'magicShimmer', 'darkSting',
  'tensionRiser', 'endingSoft', 'endingDark'
];

const MAXV = 16, MAXS = 10, MAXM = 9, XFADE = 1.2, LOOK = 0.6;
const DEF = { vol: 1, rate: 1, pan: 0, det: 0 };
const MCUR = { vol: 1, rate: 1, pan: 0, det: 0 };

let ctx = null, master = null, sfxBus = null, musBus = null, musDuck = null;
let fxS = null, fxM = null, white = null, pink = null, canPan = false;
let CUR = DEF, gen = 0, loop = 0, inMus = 0;
const VC = { s: 0, m: 0 };
const keep = [];
let tracks = [];
const LV = { sfx: 0.85, music: 0.6, muted: false, want: null, on: false, loaded: false, dead: false };

let seed = 20261229;
function rnd() { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }
function cl(v, a, b, d) { return typeof v === 'number' && isFinite(v) ? (v < a ? a : v > b ? b : v) : d; }
function hz(f) { return f < 12 ? 12 : f > 19000 ? 19000 : f; }
function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }
function deg(sc, n) { const l = sc.length; return sc[((n % l) + l) % l] + 12 * Math.floor(n / l); }
function claim() {
  if (!ctx) return false;
  if (inMus) { if (VC.m >= MAXM || VC.s + VC.m >= MAXV) return false; VC.m++; }
  else { if (VC.s >= MAXS || VC.s + VC.m >= MAXV) return false; VC.s++; }
  return true;
}
function drop(L, endT) {
  const g = gen, m = inMus, ms = Math.max(24, (endT - ctx.currentTime) * 1000 + 140);
  setTimeout(function () {
    if (!ctx || g !== gen) return;
    if (m) VC.m--; else VC.s--;
    for (let i = 0; i < L.length; i++) { try { L[i].disconnect(); } catch (e) { } }
  }, ms);
}
function route(node, L, c) {
  let n = node;
  const fx = (c.dest && c.dest.mu) ? fxM : fxS;
  if (CUR.pan && canPan) { const p = ctx.createStereoPanner(); try { p.pan.value = cl(CUR.pan, -1, 1, 0); } catch (e) { } n.connect(p); L.push(p); n = p; }
  n.connect(c.dest || sfxBus);
  if (c.send && fx) { const g = ctx.createGain(); g.gain.value = c.send; n.connect(g); g.connect(fx.verb); L.push(g); }
  if (c.echo && fx) { const g = ctx.createGain(); g.gain.value = c.echo; n.connect(g); g.connect(fx.echo); L.push(g); }
}
function shape(p, t, dur, k, c) {
  const a = Math.max(0.0008, Math.min(c.a == null ? Math.min(0.012, dur * 0.3) : c.a, dur * 0.7));
  const rel = c.rel == null ? 0.72 : c.rel;
  const hold = t + a + Math.max(0.004, (dur - a) * (1 - rel));
  p.setValueAtTime(0.0002, t);
  p.linearRampToValueAtTime(k, t + a);
  p.setValueAtTime(k, hold);
  p.exponentialRampToValueAtTime(0.0002, t + dur);
}

function tone(t, dur, c) {
  const k = (c.k == null ? 0.3 : c.k) * CUR.vol;
  if (k < 0.0005 || !claim()) return;
  const L = [], env = ctx.createGain(); L.push(env);
  let sink = env;
  if (c.bp || c.lp || c.hp) {
    const b = ctx.createBiquadFilter();
    b.type = c.bp ? 'bandpass' : c.hp ? 'highpass' : 'lowpass';
    b.Q.value = c.q == null ? (c.bp ? 4 : 0.8) : c.q;
    b.frequency.setValueAtTime(hz(c.bp || c.lp || c.hp), t);
    if (c.f2f) b.frequency.exponentialRampToValueAtTime(hz(c.f2f), t + dur);
    b.connect(env); L.push(b); sink = b;
  }
  const u = c.u || 1, rt = c.r || CUR.rate, base = CUR.det, sp = c.sp || 8;
  for (let i = 0; i < u; i++) {
    const o = ctx.createOscillator();
    o.type = c.w || 'sine';
    o.frequency.setValueAtTime(hz((c.f || 220) * rt), t);
    if (c.f2) o.frequency.exponentialRampToValueAtTime(hz(c.f2 * rt), t + Math.max(0.014, c.fd || dur));
    o.detune.setValueAtTime(i === 0 ? base : base + (i % 2 ? -sp * i : sp * i), t);
    if (c.vib) {
      const l = ctx.createOscillator(), lg = ctx.createGain();
      l.type = 'sine'; l.frequency.value = c.vib; lg.gain.value = c.vdp || 14;
      l.connect(lg); lg.connect(o.detune); l.start(t); l.stop(t + dur + 0.03);
      L.push(l, lg);
    }
    o.connect(sink); o.start(t); o.stop(t + dur + 0.03); L.push(o);
  }
  shape(env.gain, t, dur, k, c);
  if (c.tr) {
    const l = ctx.createOscillator(), lg = ctx.createGain();
    l.type = 'sine'; l.frequency.value = c.tr; lg.gain.value = k * (c.trd || 0.35);
    l.connect(lg); lg.connect(env.gain); l.start(t); l.stop(t + dur + 0.03); L.push(l, lg);
  }
  route(env, L, c);
  drop(L, t + dur + 0.03);
}

function noise(t, dur, c) {
  const k = (c.k == null ? 0.22 : c.k) * CUR.vol;
  if (k < 0.0005 || !claim()) return;
  const L = [], env = ctx.createGain(); L.push(env);
  const s = ctx.createBufferSource();
  s.buffer = c.pk ? pink : white;
  s.loop = true;
  s.playbackRate.value = cl((c.pr || 1) * CUR.rate, 0.15, 6, 1);
  let head = s;
  if (c.ft !== 'none') {
    const b = ctx.createBiquadFilter();
    b.type = c.ft || 'bandpass';
    b.Q.value = c.q == null ? 1 : c.q;
    b.frequency.setValueAtTime(hz(c.f || 1200), t);
    if (c.f2) b.frequency.exponentialRampToValueAtTime(hz(c.f2), t + Math.max(0.02, c.fd || dur));
    s.connect(b); L.push(b); head = b;
    if (c.f3) {
      const b2 = ctx.createBiquadFilter();
      b2.type = c.ft2 || 'lowpass'; b2.frequency.setValueAtTime(hz(c.f3), t); b2.Q.value = c.q2 || 0.7;
      head.connect(b2); b2.connect(env); L.push(b2); head = null;
    }
  }
  if (head) head.connect(env);
  s.start(t, rnd() * 1.4); s.stop(t + dur + 0.03); L.push(s);
  shape(env.gain, t, dur, k, c);
  if (c.tr) {
    const l = ctx.createOscillator(), lg = ctx.createGain();
    l.type = 'sine'; l.frequency.value = c.tr; lg.gain.value = k * (c.trd || 0.5);
    l.connect(lg); lg.connect(env.gain); l.start(t); l.stop(t + dur + 0.03); L.push(l, lg);
  }
  route(env, L, c);
  drop(L, t + dur + 0.03);
}

function seq(t, n, gap, mk) { for (let i = 0; i < n; i++) mk(t + i * gap, i); }
function chord(t, fs, dur, c) { for (let i = 0; i < fs.length; i++) tone(t, dur, Object.assign({}, c, { f: fs[i], k: (c.k || 0.18) * (1 - i * 0.12) })); }
function metal(t, f, dur, k, dest) {
  seq(t, 3, 0.0006, function (tt, i) { tone(tt, dur * (1 - i * 0.22), { w: 'sine', f: f * [1, 2.76, 5.4][i], k: k * [1, 0.5, 0.28][i], a: 0.002, dest: dest, send: 0.4, echo: 0.2, rel: 0.85 }); });
}

const PH = [0, 1, 3, 5, 7, 8, 10];
const DR = [0, 2, 3, 5, 7, 9, 10];
const PM = [0, 2, 4, 7, 9];
const MN = [0, 3, 5, 7, 10];

const SFX = {
  click(t) { tone(t, 0.055, { w: 'square', f: 1320, f2: 880, k: 0.14, a: 0.002, lp: 4200 }); noise(t, 0.028, { ft: 'highpass', f: 3400, k: 0.06, q: 0.7 }); },
  cancel(t) { tone(t, 0.07, { w: 'triangle', f: 760, f2: 520, k: 0.14 }); tone(t + 0.075, 0.11, { w: 'triangle', f: 500, f2: 330, k: 0.12 }); },
  openPanel(t) { noise(t, 0.2, { ft: 'bandpass', f: 700, f2: 2600, q: 1.4, k: 0.1, a: 0.05 }); tone(t, 0.22, { w: 'sine', f: 320, f2: 720, k: 0.09, a: 0.03, send: 0.15 }); },
  closePanel(t) { noise(t, 0.2, { ft: 'bandpass', f: 2400, f2: 620, q: 1.4, k: 0.09, a: 0.03 }); tone(t, 0.24, { w: 'sine', f: 700, f2: 260, k: 0.09, a: 0.02 }); },
  swipe(t) { noise(t, 0.17, { pk: 1, ft: 'bandpass', f: 900, f2: 3000, q: 0.9, k: 0.13, a: 0.04, tr: 22, trd: 0.5 }); },

  stepGrass(t) { noise(t, 0.1, { ft: 'bandpass', f: 1900, f2: 900, q: 1.1, k: 0.12, a: 0.004 }); tone(t, 0.07, { w: 'sine', f: 150, f2: 96, k: 0.07 }); },
  stepDirt(t) { noise(t, 0.13, { ft: 'lowpass', f: 900, f2: 320, q: 0.9, k: 0.16, a: 0.004 }); tone(t, 0.1, { w: 'sine', f: 118, f2: 62, k: 0.1 }); },
  stepWater(t) { noise(t, 0.19, { ft: 'bandpass', f: 1100, f2: 2700, q: 1.6, k: 0.12, a: 0.006, send: 0.2 }); tone(t, 0.12, { w: 'sine', f: 520, f2: 900, k: 0.07 }); },

  till(t) { noise(t, 0.2, { ft: 'lowpass', f: 1400, f2: 380, q: 1.1, k: 0.2, a: 0.004 }); tone(t, 0.16, { w: 'triangle', f: 175, f2: 58, k: 0.16, a: 0.003 }); noise(t + 0.03, 0.1, { ft: 'highpass', f: 2600, k: 0.05 }); },
  plant(t) { tone(t, 0.09, { w: 'sine', f: 620, f2: 300, k: 0.12, a: 0.003 }); noise(t, 0.14, { ft: 'highpass', f: 2200, k: 0.06, a: 0.01, tr: 30, trd: 0.7 }); },
  water(t) { noise(t, 0.55, { pk: 1, ft: 'bandpass', f: 1500, f2: 900, q: 1.3, k: 0.11, a: 0.05, tr: 14, trd: 0.6, send: 0.2 }); seq(t + 0.1, 3, 0.13, function (tt) { tone(tt, 0.1, { w: 'sine', f: 900 + rnd() * 400, f2: 420, k: 0.05, echo: 0.3 }); }); },
  grow(t) { seq(t, 4, 0.075, function (tt, i) { tone(tt, 0.3, { w: 'sine', f: 520 * Math.pow(2, [0, 4, 7, 12][i] / 12), k: 0.09, a: 0.006, send: 0.3, echo: 0.3 }); }); noise(t, 0.4, { ft: 'highpass', f: 4200, k: 0.03, a: 0.1 }); },
  harvest(t) { noise(t, 0.22, { ft: 'bandpass', f: 2400, f2: 1200, q: 1, k: 0.12, a: 0.01, tr: 26, trd: 0.6 }); tone(t + 0.04, 0.24, { w: 'triangle', f: 700, f2: 1050, k: 0.1, send: 0.2 }); noise(t + 0.1, 0.18, { ft: 'highpass', f: 3800, k: 0.05, echo: 0.25 }); },
  pick(t) { tone(t, 0.09, { w: 'sine', f: 940, f2: 1480, k: 0.13, a: 0.002 }); noise(t, 0.05, { ft: 'highpass', f: 3000, k: 0.07 }); },
  chop(t) { noise(t, 0.09, { ft: 'highpass', f: 2000, f2: 5200, q: 0.7, k: 0.2, a: 0.001 }); tone(t, 0.2, { w: 'triangle', f: 240, f2: 88, k: 0.18, a: 0.002, lp: 1400 }); noise(t + 0.012, 0.16, { ft: 'bandpass', f: 620, f2: 240, q: 1.5, k: 0.1 }); },
  haul(t) { noise(t, 0.42, { ft: 'bandpass', f: 480, f2: 1100, q: 6, k: 0.13, a: 0.08, tr: 9, trd: 0.5 }); tone(t, 0.4, { w: 'triangle', f: 140, f2: 108, k: 0.09, a: 0.06, lp: 800 }); },
  cleanWeed(t) { noise(t, 0.24, { ft: 'bandpass', f: 1300, f2: 3400, q: 1.8, k: 0.12, a: 0.02 }); tone(t + 0.16, 0.1, { w: 'sine', f: 480, f2: 760, k: 0.07 }); },

  coin(t) { metal(t, 1568, 0.42, 0.1); tone(t, 0.05, { w: 'square', f: 2400, k: 0.05, a: 0.001 }); },
  buy(t) { metal(t, 1320, 0.4, 0.09); tone(t + 0.06, 0.16, { w: 'triangle', f: 660, f2: 990, k: 0.1, a: 0.004 }); },
  sell(t) { metal(t, 1050, 0.36, 0.09); seq(t + 0.03, 2, 0.09, function (tt, i) { tone(tt, 0.14, { w: 'square', f: i ? 700 : 940, k: 0.07, a: 0.003, lp: 3000 }); }); },
  deny(t) { seq(t, 2, 0.11, function (tt) { tone(tt, 0.09, { w: 'square', f: 168, f2: 148, k: 0.11, a: 0.004, lp: 900 }); }); },
  place(t) { tone(t, 0.16, { w: 'triangle', f: 220, f2: 120, k: 0.14, a: 0.003, lp: 1600 }); noise(t, 0.09, { ft: 'lowpass', f: 1100, k: 0.09 }); },
  lift(t) { noise(t, 0.3, { pk: 1, ft: 'bandpass', f: 420, f2: 2100, q: 1.1, k: 0.11, a: 0.06 }); tone(t, 0.26, { w: 'sine', f: 300, f2: 620, k: 0.07, send: 0.2 }); },

  cloudClear(t) { noise(t, 1.1, { pk: 1, ft: 'bandpass', f: 300, f2: 3600, q: 0.8, k: 0.1, a: 0.35, rel: 0.8, send: 0.5 }); chord(t + 0.15, [523, 659, 784, 1046], 1.5, { w: 'triangle', k: 0.08, a: 0.2, lp: 3400, send: 0.55, rel: 0.85 }); },
  revealLight(t) { metal(t, 1046, 1.1, 0.1); seq(t, 4, 0.055, function (tt, i) { tone(tt, 0.5, { w: 'sine', f: 1200 + i * 700, k: 0.05, a: 0.004, echo: 0.4, send: 0.4 }); }); },
  bridgeBuild(t) { seq(t, 3, 0.13, function (tt, i) { tone(tt, 0.16, { w: 'triangle', f: 190 + i * 22, f2: 96, k: 0.16, a: 0.003, lp: 1500 }); noise(tt, 0.08, { ft: 'lowpass', f: 1400, k: 0.09 }); }); noise(t + 0.4, 0.5, { ft: 'bandpass', f: 800, f2: 2200, q: 1.2, k: 0.08, a: 0.1, send: 0.3 }); },
  unlock(t) { seq(t, 3, 0.07, function (tt, i) { noise(tt, 0.05, { ft: 'bandpass', f: 1600 + i * 900, q: 6, k: 0.11 }); }); metal(t + 0.2, 1320, 0.7, 0.11); },
  levelup(t) { seq(t, 5, 0.085, function (tt, i) { tone(tt, 0.5, { w: 'triangle', f: mtof(62 + deg(PM, i)), k: 0.11, a: 0.005, lp: 5200, send: 0.3, echo: 0.25 }); }); noise(t + 0.2, 0.7, { ft: 'highpass', f: 4000, k: 0.05, a: 0.1, echo: 0.4 }); },
  quest(t) { seq(t, 3, 0.14, function (tt, i) { tone(tt, i === 2 ? 0.7 : 0.3, { w: 'sawtooth', f: mtof(55 + deg(PM, [0, 2, 4][i])), k: 0.09, a: 0.04, lp: 1900, send: 0.35, rel: 0.7 }); }); },
  puzzleReveal(t) { chord(t, [330, 349, 494], 1.2, { w: 'triangle', k: 0.08, a: 0.12, lp: 2200, send: 0.6, echo: 0.5, rel: 0.85 }); noise(t, 0.9, { ft: 'bandpass', f: 600, f2: 2600, q: 1.4, k: 0.06, a: 0.3, send: 0.5 }); },
  puzzleWin(t) { seq(t, 4, 0.1, function (tt, i) { tone(tt, 0.6, { w: 'triangle', f: mtof(62 + deg(PM, i + 1)), k: 0.11, a: 0.005, lp: 5600, send: 0.35, echo: 0.3 }); }); metal(t + 0.42, 1568, 0.9, 0.09); },
  puzzleFail(t) { seq(t, 3, 0.13, function (tt, i) { tone(tt, 0.45, { w: 'sawtooth', f: mtof(60 - i * 2), k: 0.09, a: 0.01, lp: 900, send: 0.35, rel: 0.8 }); }); tone(t, 0.7, { w: 'square', f: 84, f2: 62, k: 0.07, a: 0.02, lp: 400 }); },

  chicken(t) { seq(t, 3, 0.11, function (tt, i) { tone(tt, 0.09, { w: 'square', f: i === 1 ? 1080 : 800 + i * 60, f2: 620, k: 0.1, a: 0.004, bp: 1500, q: 2.2, tr: 34, trd: 0.6 }); }); noise(t + 0.2, 0.1, { ft: 'bandpass', f: 2600, q: 2, k: 0.05 }); },
  duck(t) { seq(t, 3, 0.14, function (tt, i) { tone(tt, 0.12, { w: 'sawtooth', f: 420 - i * 20, f2: 300, k: 0.12, a: 0.006, bp: 950, q: 5.5, tr: 42, trd: 0.7 }); }); },
  cow(t) { tone(t, 1.1, { w: 'sawtooth', f: 132, f2: 108, k: 0.12, a: 0.14, lp: 620, q: 2.4, vib: 4.5, vdp: 22, send: 0.25, rel: 0.6 }); noise(t + 0.1, 0.9, { ft: 'bandpass', f: 300, f2: 200, q: 3, k: 0.04, a: 0.2, tr: 5, trd: 0.6 }); },
  goat(t) { tone(t, 0.62, { w: 'sawtooth', f: 320, f2: 220, k: 0.12, a: 0.03, lp: 1500, q: 3.4, vib: 13, vdp: 40, send: 0.15, tr: 9, trd: 0.35 }); },
  sheep(t) { tone(t, 0.85, { w: 'sawtooth', f: 300, f2: 262, k: 0.11, a: 0.09, lp: 1050, q: 3, vib: 6.5, vdp: 26, send: 0.2, tr: 11, trd: 0.3 }); },
  rabbit(t) { tone(t, 0.075, { w: 'sine', f: 1500, f2: 1950, k: 0.09, a: 0.003 }); tone(t + 0.1, 0.06, { w: 'sine', f: 1700, f2: 1500, k: 0.06, a: 0.003 }); },
  bee(t) { tone(t, 0.9, { w: 'sawtooth', f: 186, k: 0.07, a: 0.05, bp: 900, q: 4.5, vib: 24, vdp: 55, tr: 30, trd: 0.6, rel: 0.5 }); noise(t, 0.9, { ft: 'bandpass', f: 3200, q: 3, k: 0.05, a: 0.08, tr: 27, trd: 0.7, rel: 0.5 }); },
  bird(t) { seq(t, 3, 0.07, function (tt, i) { tone(tt, 0.055, { w: 'sine', f: 2700 + i * 260, f2: 4100 + i * 200, k: 0.08, a: 0.004, echo: 0.35 }); }); },
  frog(t) { seq(t, 2, 0.19, function (tt) { tone(tt, 0.14, { w: 'square', f: 300, f2: 190, k: 0.13, a: 0.006, bp: 700, q: 5, tr: 46, trd: 0.75 }); noise(tt, 0.12, { ft: 'bandpass', f: 900, q: 3, k: 0.05, tr: 44, trd: 0.8 }); }); },
  cricket(t) { seq(t, 9, 0.075, function (tt) { noise(tt, 0.035, { ft: 'bandpass', f: 4200, q: 13, k: 0.11, a: 0.003 }); }); },
  whisper(t) { noise(t, 0.9, { pk: 1, ft: 'bandpass', f: 1250, f2: 2400, q: 2.4, k: 0.1, a: 0.18, tr: 6.5, trd: 0.75, send: 0.55, rel: 0.7 }); },
  wind(t) { noise(t, 1.9, { pk: 1, ft: 'bandpass', f: 380, f2: 900, q: 0.7, k: 0.12, a: 0.5, tr: 0.7, trd: 0.6, rel: 0.75, send: 0.3 }); },
  rain(t) { noise(t, 1.7, { ft: 'highpass', f: 900, q: 0.6, k: 0.1, a: 0.25, rel: 0.7, send: 0.25 }); seq(t + 0.2, 6, 0.16, function (tt) { noise(tt, 0.05, { ft: 'bandpass', f: 2000 + rnd() * 2600, q: 5, k: 0.06 }); }); },
  thunder(t) { noise(t, 2.4, { pk: 1, ft: 'lowpass', f: 420, f2: 90, q: 1, k: 0.2, a: 0.16, rel: 0.78, send: 0.45 }); tone(t + 0.02, 1.9, { w: 'sine', f: 54, f2: 33, k: 0.16, a: 0.08, rel: 0.8 }); noise(t, 0.14, { ft: 'highpass', f: 2600, k: 0.14, a: 0.002 }); },
  heartbeat(t) { seq(t, 2, 0.22, function (tt, i) { tone(tt, 0.26, { w: 'sine', f: i ? 58 : 72, f2: 40, k: i ? 0.13 : 0.18, a: 0.006, lp: 240, send: 0.2 }); noise(tt, 0.1, { ft: 'lowpass', f: 260, k: 0.06 }); }); },
  rustle(t) { seq(t, 6, 0.035 + rnd() * 0.03, function (tt) { noise(tt, 0.05, { ft: 'highpass', f: 2400 + rnd() * 2200, k: 0.07, a: 0.004 }); }); },

  machineStart(t) { tone(t, 0.75, { w: 'sawtooth', f: 42, f2: 165, k: 0.11, a: 0.1, lp: 900, q: 2.2, rel: 0.35 }); seq(t, 7, 0.07, function (tt, i) { noise(tt, 0.03, { ft: 'bandpass', f: 1200 + i * 260, q: 6, k: 0.07 }); }); },
  machineLoop(t) { tone(t, 0.6, { w: 'sawtooth', f: 112, k: 0.09, a: 0.02, lp: 620, q: 2.5, tr: 14, trd: 0.4, rel: 0.25 }); noise(t, 0.6, { ft: 'bandpass', f: 1600, q: 2.5, k: 0.05, a: 0.03, tr: 18, trd: 0.6, rel: 0.25 }); },
  machineDone(t) { tone(t, 0.9, { w: 'sawtooth', f: 170, f2: 40, k: 0.1, a: 0.02, lp: 800, q: 2, rel: 0.6 }); metal(t + 0.5, 880, 0.5, 0.07); },
  waterWheel(t) { seq(t, 4, 0.19, function (tt, i) { tone(tt, 0.14, { w: 'triangle', f: 200 - i * 12, f2: 120, k: 0.1, a: 0.004, lp: 1300 }); noise(tt + 0.02, 0.16, { pk: 1, ft: 'bandpass', f: 700 + i * 300, f2: 1800, q: 1.4, k: 0.08, send: 0.25 }); }); },
  sawmillLoop(t) { noise(t, 0.65, { ft: 'bandpass', f: 1500, f2: 2400, q: 2.2, k: 0.11, a: 0.02, tr: 26, trd: 0.5, rel: 0.3 }); tone(t, 0.65, { w: 'square', f: 128, k: 0.06, a: 0.03, lp: 500, tr: 8, trd: 0.4, rel: 0.3 }); },
  millLoop(t) { noise(t, 0.7, { pk: 1, ft: 'lowpass', f: 700, q: 1.1, k: 0.11, a: 0.05, tr: 7, trd: 0.5, rel: 0.3 }); tone(t, 0.7, { w: 'triangle', f: 84, k: 0.08, a: 0.04, lp: 400, rel: 0.3 }); },
  chime(t) { seq(t, 3, 0.16, function (tt, i) { metal(tt, mtof(72 + deg(PM, i + 2)), 1.3, 0.08); }); },
  bell(t) { metal(t, 523, 2.2, 0.14); noise(t, 0.06, { ft: 'bandpass', f: 3000, q: 2, k: 0.1 }); },
  doorCreak(t) { noise(t, 0.7, { ft: 'bandpass', f: 620, f2: 1500, q: 9, k: 0.16, a: 0.06, tr: 5.5, trd: 0.8, send: 0.3, rel: 0.5 }); },
  fireCrackle(t) { seq(t, 9, 0.045 + rnd() * 0.05, function (tt) { noise(tt, 0.04, { ft: 'highpass', f: 1600 + rnd() * 2600, k: 0.1, a: 0.002 }); }); },
  campfire(t) { noise(t, 1.6, { pk: 1, ft: 'lowpass', f: 1200, q: 0.9, k: 0.09, a: 0.3, tr: 4.5, trd: 0.4, rel: 0.6, send: 0.25 }); seq(t + 0.1, 7, 0.18 + rnd() * 0.12, function (tt) { noise(tt, 0.04, { ft: 'highpass', f: 2200, k: 0.07 }); }); },
  sparkle(t) { seq(t, 7, 0.055, function (tt, i) { tone(tt, 0.28, { w: 'sine', f: 1800 + rnd() * 2600 + i * 120, k: 0.06, a: 0.002, echo: 0.45, send: 0.35 }); }); },
  whoosh(t) { noise(t, 0.4, { pk: 1, ft: 'bandpass', f: 260, f2: 2900, q: 0.9, k: 0.14, a: 0.08, fd: 0.5, rel: 0.6, send: 0.25 }); },
  pop(t) { tone(t, 0.075, { w: 'sine', f: 380, f2: 980, k: 0.16, a: 0.002 }); noise(t, 0.03, { ft: 'bandpass', f: 1800, q: 1.5, k: 0.07 }); },
  toast(t) { tone(t, 0.16, { w: 'triangle', f: 210, f2: 420, k: 0.13, a: 0.004, lp: 1600 }); noise(t + 0.05, 0.14, { ft: 'bandpass', f: 1500, f2: 2600, q: 1.6, k: 0.07 }); },
  cut(t) { noise(t, 0.11, { ft: 'highpass', f: 2600, f2: 6200, q: 0.7, k: 0.17, a: 0.001 }); tone(t, 0.13, { w: 'sawtooth', f: 900, f2: 280, k: 0.09, a: 0.002, lp: 3200 }); },
  digDeep(t) { noise(t, 0.34, { ft: 'lowpass', f: 1100, f2: 240, q: 1.2, k: 0.2, a: 0.01 }); tone(t, 0.3, { w: 'sine', f: 140, f2: 46, k: 0.18, a: 0.004, rel: 0.7 }); },
  splash(t) { noise(t, 0.3, { ft: 'bandpass', f: 700, f2: 2400, q: 1.2, k: 0.16, a: 0.004, send: 0.3 }); tone(t, 0.16, { w: 'sine', f: 720, f2: 240, k: 0.1, a: 0.003, echo: 0.3 }); },
  drip(t) { tone(t, 0.13, { w: 'sine', f: 1100 + rnd() * 300, f2: 380, k: 0.11, a: 0.002, echo: 0.5, send: 0.3 }); },
  logTick(t) { tone(t, 0.07, { w: 'triangle', f: 340, f2: 220, k: 0.12, a: 0.002, lp: 2400 }); noise(t, 0.035, { ft: 'bandpass', f: 2400, q: 3, k: 0.08 }); },
  magicShimmer(t) { tone(t, 1.2, { w: 'sine', f: 900, f2: 2400, k: 0.07, a: 0.15, u: 3, sp: 16, send: 0.6, echo: 0.5, rel: 0.8 }); noise(t, 1.1, { ft: 'highpass', f: 3000, f2: 7000, k: 0.05, a: 0.2, echo: 0.5, rel: 0.75 }); },
  darkSting(t) { chord(t, [110, 116.5, 155.6], 1.1, { w: 'sawtooth', k: 0.12, a: 0.01, lp: 700, f2f: 180, send: 0.4, rel: 0.7 }); noise(t, 0.5, { ft: 'lowpass', f: 900, f2: 160, k: 0.13, a: 0.005 }); },
  tensionRiser(t) { noise(t, 1.6, { ft: 'bandpass', f: 300, f2: 5200, q: 1.4, k: 0.12, a: 0.9, rel: 0.12, send: 0.4 }); tone(t, 1.6, { w: 'sawtooth', f: 88, f2: 350, k: 0.09, a: 0.9, lp: 1800, rel: 0.1 }); },
  endingSoft(t) { chord(t, [220, 277.2, 329.6, 440], 3.4, { w: 'triangle', k: 0.09, a: 0.5, lp: 1700, u: 2, sp: 6, send: 0.7, rel: 0.8 }); tone(t + 0.6, 2.6, { w: 'sine', f: 1108, k: 0.05, a: 0.6, echo: 0.5, send: 0.7, rel: 0.85 }); },
  endingDark(t) { chord(t, [98, 116.5, 138.6], 3.2, { w: 'sawtooth', k: 0.09, a: 0.4, lp: 620, f2f: 240, u: 2, sp: 12, send: 0.65, rel: 0.85 }); noise(t, 2.4, { pk: 1, ft: 'lowpass', f: 500, f2: 120, q: 1.2, k: 0.09, a: 0.7, send: 0.5, rel: 0.85 }); }
};

function mkNoise(p) {
  const n = Math.floor(ctx.sampleRate * 2), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  let last = 0;
  for (let i = 0; i < n; i++) {
    const w = Math.random() * 2 - 1;
    if (p) { last = (last + 0.028 * w) / 1.014; d[i] = Math.max(-1, Math.min(1, last * 3.2)); } else d[i] = w * 0.85;
  }
  return b;
}
function gn(v, dest) { const g = ctx.createGain(); g.gain.value = v; if (dest) g.connect(dest); return g; }
function bq(type, f, q, dest) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; if (dest) b.connect(dest); return b; }
function dly(time, fb, cutoff) {
  const d0 = ctx.createDelay(1.2); d0.delayTime.value = time;
  const lp = bq('lowpass', cutoff, 0.6);
  const fbg = gn(fb, lp);
  d0.connect(lp); lp.connect(fbg); fbg.connect(d0);
  return { in: d0, out: lp, nodes: [d0, lp, fbg] };
}
function mkFx(dest) {
  const verbIn = gn(1), hp = bq('highpass', 210, 0.7);
  const a = dly(0.079, 0.62, 2500), b = dly(0.173, 0.5, 1750);
  verbIn.connect(hp); hp.connect(a.in); verbIn.connect(b.in);
  const wet = gn(0.55, dest);
  a.out.connect(wet); b.out.connect(wet);
  const echoIn = gn(1), e = dly(0.27, 0.44, 2700), eg = gn(0.7, wet);
  echoIn.connect(e.in); e.out.connect(eg);
  return { verb: verbIn, echo: echoIn, nodes: [verbIn, hp, wet, echoIn, eg].concat(a.nodes, b.nodes, e.nodes) };
}

function readStore() {
  if (LV.loaded) return;
  LV.loaded = true;
  try {
    const a = localStorage.getItem('mh.vol.sfx'), b = localStorage.getItem('mh.vol.music'), c = localStorage.getItem('mh.muted');
    if (a !== null) LV.sfx = cl(parseFloat(a), 0, 1, LV.sfx);
    if (b !== null) LV.music = cl(parseFloat(b), 0, 1, LV.music);
    if (c !== null) LV.muted = (c === '1' || c === 'true');
  } catch (e) { }
}
function writeStore(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) { } }

function build() {
  master = gn(1, ctx.destination);
  sfxBus = gn(LV.muted ? 0 : LV.sfx, master);
  musDuck = gn(1, master);
  musBus = gn(LV.muted ? 0 : LV.music, musDuck);
  canPan = typeof ctx.createStereoPanner === 'function';
  fxS = mkFx(sfxBus); fxM = mkFx(musBus);
  white = mkNoise(false); pink = mkNoise(true);
  keep.push(master, sfxBus, musDuck, musBus);
  for (let i = 0; i < fxS.nodes.length; i++) keep.push(fxS.nodes[i]);
  for (let i = 0; i < fxM.nodes.length; i++) keep.push(fxM.nodes[i]);
}

function ready() { return !!(ctx && LV.on && !LV.muted && ctx.state === 'running'); }

function init() {
  if (LV.on || LV.dead) { readStore(); return; }
  readStore();
  const AC = (typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)) ||
    (typeof globalThis !== 'undefined' && globalThis.AudioContext);
  if (!AC) { LV.dead = true; return; }
  try {
    try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { ctx = new AC(); }
    build();
    LV.on = true;
    if (!loop) loop = setInterval(sched, 120);
  } catch (e) {
    ctx = null; LV.on = false; LV.dead = true;
  }
}

function resume() {
  try {
    if (!LV.on) init();
    if (!ctx || typeof ctx.resume !== 'function') return Promise.resolve();
    if (ctx.state === 'running') { pump(); return Promise.resolve(); }
    const p = ctx.resume();
    if (p && typeof p.then === 'function') return p.then(pump, function () { return null; });
    pump();
    return Promise.resolve();
  } catch (e) { return Promise.resolve(); }
}
function pump() {
  if (ready() && LV.want && !alive()) startTrack(LV.want);
}

function sfx(name, opts) {
  try {
    if (!ready()) return;
    const fn = SFX[name];
    if (!fn) return;
    const o = opts || DEF;
    CUR = {
      vol: cl(o.vol, 0, 4, 1), rate: cl(o.rate, 0.25, 4, 1),
      pan: cl(o.pan, -1, 1, 0), det: cl(o.detune, -2400, 2400, 0)
    };
    if (CUR.vol > 0) fn(ctx.currentTime + 0.006);
  } catch (e) { }
  CUR = DEF;
}

const TRACKS = {
  title: {
    bpm: 70, div: 2, len: 32, wet: 0.55, ech: 0.15,
    step(i, t, tr) {
      const sp = tr.spb, MEL = [0, -1, 2, -1, 3, -1, 4, 3, -1, 3, -1, 2, 1, -1, 0, -1];
      if (i % 16 === 0) {
        const d = rnd() < 0.45 ? 0 : (rnd() < 0.5 ? 3 : 5);
        tone(t, sp * 20, { w: 'triangle', f: mtof(38 + deg(PH, d)), k: 0.12, a: 1.4, lp: 760, u: 2, sp: 7, vib: 0.25, vdp: 4, dest: tr.g, rel: 0.7 });
      }
      if (i % 2 === 0) {
        const d = MEL[i >> 1];
        if (d >= 0 && rnd() < 0.86) tone(t, sp * 2.2, { w: 'triangle', f: mtof(62 + deg(PH, d)), k: 0.12, a: 0.005, lp: 4200, dest: tr.g, send: 0.35, echo: 0.28 });
      }
      if (i === 12) tone(t, sp * 3, { w: 'sine', f: mtof(50 + deg(PH, 7)), k: 0.06, a: 0.01, dest: tr.g, echo: 0.4, send: 0.4 });
      if (i === 30) noise(t, sp * 7, { pk: 1, ft: 'bandpass', f: 340, f2: 1200, q: 0.8, k: 0.07, a: 1.1, rel: 0.75, dest: tr.g, send: 0.5 });
    }
  },
  day: {
    bpm: 100, div: 2, len: 32, wet: 0.3, ech: 0.12,
    step(i, t, tr) {
      const sp = tr.spb, MEL = [0, 2, 4, 2, 5, 4, 2, 0, 3, 4, 5, 7, 4, 2, 0, -1];
      if (i % 8 === 0) tone(t, sp * 2.2, { w: 'sine', f: 96, f2: 58, k: 0.16, a: 0.004, lp: 400, dest: tr.g });
      if (i % 4 === 2) noise(t + rnd() * 0.02, 0.05, { ft: 'highpass', f: 5200, k: 0.035, a: 0.002, dest: tr.g });
      if (i % 8 === 4) tone(t, sp * 2.4, { w: 'triangle', f: mtof(43 + deg(PM, 4)), k: 0.07, a: 0.02, lp: 1500, dest: tr.g });
      if (i % 2 === 0) {
        const d = MEL[i >> 1];
        if (d >= 0 && rnd() < 0.72) tone(t, sp * 1.7, { w: 'triangle', f: mtof(67 + deg(PM, d)), k: 0.09, a: 0.004, lp: 5200, dest: tr.g, send: 0.22, echo: 0.16 });
      }
      if (i % 16 === 8 && rnd() < 0.5) {
        const b = 79 + Math.floor(rnd() * 5);
        seq(t, 3, 0.07, function (tt, n) { tone(tt, 0.06, { w: 'sine', f: mtof(b + n), f2: mtof(b + n + 4), k: 0.06, a: 0.004, dest: tr.g, echo: 0.4, send: 0.4 }); });
      }
      if (i === 0) tone(t, sp * 17, { w: 'sine', f: mtof(55), k: 0.05, a: 1.6, lp: 2200, u: 2, sp: 5, dest: tr.g, rel: 0.8, send: 0.3 });
    }
  },
  mystery: {
    bpm: 54, div: 1, len: 16, wet: 0.7, ech: 0.4,
    step(i, t, tr) {
      const sp = tr.spb;
      if (i === 0) tone(t, sp * 7, { w: 'sine', f: mtof(33), k: 0.14, a: 1.2, lp: 520, u: 2, sp: 9, dest: tr.g, rel: 0.75, send: 0.35 });
      if (i === 8) tone(t, sp * 5.5, { w: 'triangle', f: mtof(40), k: 0.08, a: 1, lp: 700, dest: tr.g, rel: 0.8, send: 0.4 });
      if (i % 4 === 2 && rnd() < 0.4) metal(t, mtof(74 + deg(MN, Math.floor(rnd() * 5))), 1.6, 0.05, tr.g);
      if (i === 12 && rnd() < 0.7) noise(t, sp * 3.4, { pk: 1, ft: 'bandpass', f: 260, f2: 2200, q: 1.6, k: 0.06, a: 1.2, rel: 0.7, dest: tr.g, send: 0.7, echo: 0.5, tr: 3.2, trd: 0.6 });
      if (i === 6 && rnd() < 0.35) tone(t, sp * 2, { w: 'sine', f: mtof(81 + deg(PH, 3)), k: 0.045, a: 0.4, dest: tr.g, echo: 0.6, send: 0.6 });
    }
  },
  night: {
    bpm: 46, div: 1, len: 16, wet: 0.6, ech: 0.28,
    step(i, t, tr) {
      const sp = tr.spb, BAS = [0, 0, 5, 3];
      if (i % 4 === 0 && rnd() < 0.8) tone(t, sp * 2.6, { w: 'triangle', f: mtof(38 + deg(DR, BAS[(i >> 2) % 4])), k: 0.11, a: 0.09, lp: 720, dest: tr.g, rel: 0.65, send: 0.3 });
      if (i === 2 && rnd() < 0.5) tone(t, sp * 3.5, { w: 'sine', f: mtof(86 + deg(DR, Math.floor(rnd() * 4))), k: 0.05, a: 0.005, dest: tr.g, echo: 0.55, send: 0.6 });
      if (i === 9) noise(t, sp * 3, { pk: 1, ft: 'bandpass', f: 1500, f2: 2600, q: 2.6, k: 0.045, a: 0.9, tr: 5, trd: 0.7, rel: 0.7, dest: tr.g, send: 0.65 });
      if (i === 0) tone(t, sp * 9, { w: 'sine', f: mtof(26), k: 0.1, a: 2.4, lp: 380, dest: tr.g, rel: 0.75 });
    }
  },
  tense: {
    bpm: 132, div: 2, len: 16, wet: 0.32, ech: 0.14,
    step(i, t, tr) {
      const sp = tr.spb, ACC = [1, 0.6, 0.8, 0.55, 0.95, 0.6, 0.8, 0.5];
      tone(t, sp * 0.55, { w: 'sawtooth', f: mtof(i % 8 === 6 ? 50 : 38), k: 0.11 * ACC[i % 8], a: 0.004, lp: 320, q: 3, dest: tr.g, rel: 0.4 });
      if (i % 4 === 0) noise(t, 0.07, { ft: 'lowpass', f: 300, k: 0.09, a: 0.002, dest: tr.g });
      if (i === 0) tone(t, sp * 8, { w: 'sine', f: mtof(26), k: 0.09, a: 0.6, lp: 300, u: 2, sp: 14, dest: tr.g, rel: 0.7 });
      if (i === 8) {
        noise(t, sp * 7, { ft: 'bandpass', f: 320, f2: 5400, q: 1.5, k: 0.08, a: sp * 4.6, rel: 0.1, dest: tr.g, send: 0.5 });
        tone(t, sp * 7, { w: 'sawtooth', f: mtof(50), f2: mtof(74), k: 0.06, a: sp * 4.6, lp: 1700, rel: 0.1, dest: tr.g });
      }
    }
  },
  heart: {
    bpm: 66, div: 2, len: 32, wet: 0.6, ech: 0.25,
    step(i, t, tr) {
      const sp = tr.spb, CH = [0, 3, 1, 4], ARP = [0, 2, 4, 2, 6, 4, 2, 0];
      const bar = (i >> 3) % 4, root = CH[bar];
      if (i % 8 === 0) {
        for (let n = 0; n < 3; n++) tone(t, sp * 7.6, { w: 'sawtooth', f: mtof(57 + deg(PM, root + n * 2)), k: 0.05, a: 1.1, lp: 1150, u: 2, sp: 11, dest: tr.g, rel: 0.7, send: 0.55 });
      }
      if (i % 2 === 0) tone(t, sp * 1.9, { w: 'triangle', f: mtof(69 + deg(PM, ARP[(i >> 1) % 8] + (bar === 3 ? 1 : 0))), k: 0.08, a: 0.005, lp: 5000, dest: tr.g, send: 0.35, echo: 0.3 });
      if (i % 8 === 0) {
        tone(t, 0.28, { w: 'sine', f: 76, f2: 44, k: 0.24, a: 0.005, lp: 220, dest: tr.g });
        tone(t + 0.34, 0.24, { w: 'sine', f: 62, f2: 38, k: 0.16, a: 0.005, lp: 220, dest: tr.g });
      }
      if (i === 30) tone(t, sp * 4, { w: 'sine', f: mtof(81 + (bar === 3 ? 3 : 0)), k: 0.05, a: 0.5, dest: tr.g, echo: 0.5, send: 0.6, rel: 0.8 });
    }
  }
};

function alive() { for (let i = 0; i < tracks.length; i++) if (!tracks[i].dying) return true; return false; }

function startTrack(name) {
  const spec = TRACKS[name];
  if (!spec) return;
  for (let i = 0; i < tracks.length; i++) if (tracks[i].name === name && !tracks[i].dying) return;
  const now = ctx.currentTime;
  const g = gn(0.0001, musBus);
  g.mu = 1;
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(1, now + XFADE);
  const tr = { name: name, g: g, nodes: [g], spb: 60 / spec.bpm / (spec.div || 1), next: now + 0.14, i: 0, len: spec.len || 16, step: spec.step, dying: false, deadAt: 0 };
  if (fxM) {
    if (spec.wet) { const s = gn(spec.wet, fxM.verb); g.connect(s); tr.nodes.push(s); }
    if (spec.ech) { const s = gn(spec.ech, fxM.echo); g.connect(s); tr.nodes.push(s); }
  }
  tracks.push(tr);
}
function fadeOut(tr) {
  if (tr.dying) return;
  const now = ctx.currentTime;
  let v = 0.5;
  try { v = Math.max(0.0002, tr.g.gain.value); tr.g.gain.cancelScheduledValues(now); tr.g.gain.setValueAtTime(v, now); tr.g.gain.linearRampToValueAtTime(0.0002, now + XFADE); } catch (e) { }
  tr.dying = true;
  tr.deadAt = now + XFADE + 0.1;
}
function retire(tr) {
  for (let i = 0; i < tr.nodes.length; i++) { try { tr.nodes[i].disconnect(); } catch (e) { } }
  tr.nodes.length = 0;
}
function music(track) {
  try {
    LV.want = track || null;
    if (!LV.on) init();
    if (!ctx || ctx.state !== 'running') return;
    if (LV.want === null || LV.want === undefined) { for (let i = 0; i < tracks.length; i++) fadeOut(tracks[i]); return; }
    if (!TRACKS[LV.want]) { LV.want = null; return; }
    for (let i = 0; i < tracks.length; i++) if (tracks[i].name !== LV.want) fadeOut(tracks[i]);
    startTrack(LV.want);
  } catch (e) { }
}
function sched() {
  if (!ctx || ctx.state !== 'running') return;
  const now = ctx.currentTime;
  for (let k = tracks.length - 1; k >= 0; k--) {
    const tr = tracks[k];
    inMus = 1;
    if (tr.dying) {
      if (now > tr.deadAt) { retire(tr); tracks.splice(k, 1); }
      continue;
    }
    if (tr.next < now) tr.next = now + 0.05;
    let guard = 0;
    while (tr.next < now + LOOK && guard++ < 48) {
      if (!LV.muted) { try { CUR = MCUR; tr.step(tr.i, tr.next, tr); } catch (e) { } }
      tr.i = (tr.i + 1) % tr.len;
      tr.next += tr.spb;
    }
  }
  inMus = 0;
}

function duck(ms) {
  try {
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime, d = Math.max(0.3, (ms || 1600) / 1000);
    musDuck.gain.cancelScheduledValues(now);
    musDuck.gain.setValueAtTime(Math.max(0.0002, musDuck.gain.value), now);
    musDuck.gain.linearRampToValueAtTime(0.3, now + 0.14);
    musDuck.gain.setValueAtTime(0.3, now + d);
    musDuck.gain.linearRampToValueAtTime(1, now + d + 0.6);
  } catch (e) { }
}
function applyLevels() {
  if (!ctx) return;
  const now = ctx.currentTime, m = LV.muted ? 0 : 1;
  try {
    sfxBus.gain.cancelScheduledValues(now);
    sfxBus.gain.setValueAtTime(Math.max(0.0002, sfxBus.gain.value), now);
    sfxBus.gain.linearRampToValueAtTime(Math.max(0.0002, LV.sfx * m), now + 0.12);
    musBus.gain.cancelScheduledValues(now);
    musBus.gain.setValueAtTime(Math.max(0.0002, musBus.gain.value), now);
    musBus.gain.linearRampToValueAtTime(Math.max(0.0002, LV.music * m), now + 0.12);
  } catch (e) { }
}
function getLevels() { readStore(); return { sfx: LV.sfx, music: LV.music, muted: LV.muted }; }
function toggleMute() {
  readStore();
  LV.muted = !LV.muted;
  writeStore('mh.muted', LV.muted ? 1 : 0);
  applyLevels();
  return LV.muted;
}
function dispose() {
  if (loop) { clearInterval(loop); loop = 0; }
  gen++;
  for (let i = 0; i < tracks.length; i++) retire(tracks[i]);
  tracks.length = 0;
  LV.want = null; VC.s = 0; VC.m = 0; inMus = 0;
  for (let i = 0; i < keep.length; i++) { try { keep[i].disconnect(); } catch (e) { } }
  keep.length = 0;
  const old = ctx;
  ctx = null; master = null; sfxBus = null; musBus = null; musDuck = null;
  fxS = null; fxM = null; white = null; pink = null;
  LV.on = false;
  try { if (old && typeof old.close === 'function') old.close(); } catch (e) { }
}

export const Sound = {
  names: NAMES,
  init: init,
  resume: resume,
  sfx: sfx,
  music: music,
  duck: duck,
  setSfxVolume(v) { readStore(); LV.sfx = cl(v, 0, 1, LV.sfx); writeStore('mh.vol.sfx', LV.sfx); applyLevels(); },
  setMusicVolume(v) { readStore(); LV.music = cl(v, 0, 1, LV.music); writeStore('mh.vol.music', LV.music); applyLevels(); },
  toggleMute: toggleMute,
  getLevels: getLevels,
  dispose: dispose
};
