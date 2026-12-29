/* مزرعة الهمسات — service worker (offline first) */
const VER = 'mh-v1.3.3';
const CACHE = 'mh-' + VER;
const ROOT = self.location.pathname.replace(/[^/]*$/, '');

const CORE = [
  './', 'index.html', 'css/style.css', 'manifest.webmanifest',
  'vendor/three.module.js',
  'js/main.js', 'js/input.js',
  'js/core/util.js', 'js/core/state.js', 'js/core/audio.js',
  'js/content/index.js', 'js/content/base.js', 'js/content/data.js', 'js/content/story.js',
  'js/render/geo.js', 'js/render/meshes.js', 'js/render/bake.js', 'js/render/scene.js', 'js/render/world.js',
  'js/game/player.js', 'js/game/farm.js', 'js/game/craft.js', 'js/game/land.js', 'js/game/livestock.js', 'js/game/quest.js',
  'js/ui/dom.js', 'js/ui/panels.js', 'js/ui/ui.js',
  'icons/icon.svg', 'icons/maskable.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-512-mask.png',
  'icons/splash.svg', 'icons/apple-touch-icon.png', 'icons/og.png'
];

const abs = list => list.map(p => ROOT + p.replace(/^\.\//, ''));

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    const urls = abs(CORE);
    const bad = [];
    for (let i = 0; i < urls.length; i += 8) {
      const grp = urls.slice(i, i + 8);
      await Promise.all(grp.map(async u => {
        try {
          const r = await fetch(new Request(u, { cache: 'reload' }));
          if (r && r.ok) c.put(u, r); else bad.push(u);
        } catch (err) { bad.push(u); }
      }));
    }
    self.__bad = bad;
    await self.skipWaiting();
  })().catch(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.indexOf('mh-') === 0 && k !== CACHE).map(k => caches.delete(k)));
    if (self.registration) {
      try { self.registration.navigationPreload && await self.registration.navigationPreload.enable(); } catch (err) { }
    }
    await self.clients.claim();
  })().catch(() => { }));
});

self.addEventListener('message', e => {
  const d = e.data || {};
  if (d === 'ping' || (d && d.type === 'ping')) {
    const cs = e.ports && e.ports[0];
    if (cs) cs.postMessage({ ok: true, ver: VER, bad: (self.__bad || []).length });
  }
  if (d && d.type === 'skip') self.skipWaiting();
});

const wantCache = url => {
  if (url.origin !== self.location.origin) return false;
  const p = url.pathname;
  if (p.indexOf(ROOT) !== 0) return false;
  if (/\/\.well-known\//.test(p)) return false;
  return true;
};

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (!wantCache(url)) return;

  const nav = req.mode === 'navigate';
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (nav) {
      try {
        const fresh = await fetch(new Request(url.href, { cache: 'no-store' }));
        if (fresh && fresh.ok) { cache.put(url.href, fresh.clone()); return fresh; }
      } catch (err) {
        const hit = (await cache.match(url.href)) || (await cache.match(ROOT + 'index.html')) || (await cache.match('./'));
        if (hit) return hit;
      }
    }
    const hit = await cache.match(url.href, { ignoreSearch: true });
    if (hit) {
      // keep code fresh in the background
      fetch(new Request(url.href, { cache: 'reload' })).then(r => {
        if (r && r.ok && r.status === 200) cache.put(url.href, r);
      }).catch(() => { });
      return hit;
    }
    try {
      const net = await fetch(req);
      if (net && net.ok && (net.status === 200 || net.status === 0)) cache.put(url.href, net.clone());
      return net;
    } catch (err) {
      if (nav) {
        const fb = await cache.match(ROOT + 'index.html', { ignoreSearch: true });
        if (fb) return fb;
      }
      return new Response('offline', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }
  })().catch(() => caches.match(ROOT + 'index.html')));
});
