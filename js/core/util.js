export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, l, dt) => lerp(a, b, 1 - Math.exp(-l * dt));
export const TAU = Math.PI * 2;

export function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
export function easeInOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
export function easeBack(t) { const c = 1.70158 + 1; return 1 + c * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2); }

export function mulberry(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

export function hash2(x, y, s = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function pick(rng, arr) { return arr[Math.floor(rng() * arr.length) % arr.length]; }
export function rndInt(rng, a, b) { return a + Math.floor(rng() * (b - a + 1)); }

export const now = () => Date.now();

export function fmt(n) {
  n = Math.floor(n);
  if (n >= 1e9) return (n / 1e9).toFixed(n >= 1e10 ? 0 : 1) + 'B';
  if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + 'M';
  if (n >= 10000) return (n / 1000).toFixed(n >= 100000 ? 0 : 1) + 'K';
  return n.toLocaleString('en-US');
}

export function fmtTime(ms) {
  if (ms < 0) ms = 0;
  const s = Math.round(ms / 1000);
  if (s < 60) return s + 'ث';
  const m = Math.floor(s / 60);
  if (m < 60) return m + 'د' + (s % 60 ? ' ' + (s % 60) + 'ث' : '');
  const h = Math.floor(m / 60);
  return h + 'س' + (m % 60 ? ' ' + (m % 60) + 'د' : '');
}

export const bus = {
  map: new Map(),
  on(ev, fn) {
    if (!this.map.has(ev)) this.map.set(ev, new Set());
    this.map.get(ev).add(fn);
    return () => this.map.get(ev).delete(fn);
  },
  emit(ev, a, b) {
    const s = this.map.get(ev);
    if (s) for (const fn of s) { try { fn(a, b); } catch (e) { console.warn('[bus]', ev, e); } }
  }
};

export function debounce(fn, ms = 400) {
  let t = 0;
  return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
}

export function deepMerge(target, src) {
  for (const k in src) {
    const v = src[k];
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      if (!target[k] || typeof target[k] !== 'object') target[k] = {};
      deepMerge(target[k], v);
    } else target[k] = v;
  }
  return target;
}

export function safeLs(key, val) {
  try {
    if (val === undefined) { const r = localStorage.getItem(key); return r === null ? null : JSON.parse(r); }
    localStorage.setItem(key, JSON.stringify(val));
    return true;
  } catch (e) { return null; }
}
