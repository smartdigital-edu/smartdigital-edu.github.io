/*
 * Service worker: offline support for the app shell and content.
 *  - Install: precache index.html and every built JS/CSS chunk (the list is
 *    injected at build time by the 'sw-precache' plugin in vite.config.js), so
 *    every activity works offline even if it was never opened online.
 *  - Navigations: network first, fall back to the cached index.html.
 *  - Other same-origin assets (fonts, icons, audio): stale-while-revalidate.
 *  - Firebase / Google APIs are never cached here (Firestore has its own offline cache).
 * APP and VERSION are injected at build time; VERSION changes whenever any
 * built file changes, so each deploy gets a fresh cache and old chunks are dropped.
 * Both apps (and the staging copies) share one origin on GitHub Pages, so caches
 * are prefixed per app and stage, and cleanup only touches this prefix + a hash.
 */
const APP = 'dev';
const VERSION = 'dev';
const PRECACHE = [];
const PREFIX = `${APP}-`;
const CACHE = `${PREFIX}${VERSION}`;
const SHELL = ['./', './index.html'];
// Hosts such as `vite preview` send "Vary: Origin"; crossorigin module requests
// carry an Origin header that precache requests don't, so ignore Vary on lookup.
const MATCH = { ignoreVary: true };

// List of [url, content hash] for this version, kept in the cache so the next version can
// tell which files are unchanged.
const META = './__precache.json';
// Downloads at once: enough to be quick, few enough to leave the network free for the app itself.
const PARALLEL = 4;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // The previous version's copies of this app (newest last), with the hash each file had.
    const old = [];
    for (const key of await caches.keys()) {
      if (key === CACHE || !key.startsWith(PREFIX) || !/^[0-9a-f]{10}$/.test(key.slice(PREFIX.length))) continue;
      const c = await caches.open(key);
      const meta = await c.match(META);
      if (meta) { try { old.push({ c, hashes: new Map(await meta.json()) }); } catch { /* broken list: ignore */ } }
    }
    // cache: 'reload' skips the browser's HTTP cache, so a new version never stores an old file.
    const fetchInto = async (url) => {
      const res = await fetch(new Request(url, { cache: 'reload' }));
      if (!res.ok) throw new Error(`precache ${url}: ${res.status}`);
      await cache.put(url, res);
    };
    // The start page and app code first, so the app itself is ready as early as possible.
    await Promise.all(SHELL.map(fetchInto));
    const queue = PRECACHE.filter(([url]) => !SHELL.includes(url));
    const worker = async () => {
      for (let item = queue.shift(); item; item = queue.shift()) {
        const [url, h] = item;
        // Unchanged since the last version: copy it over instead of downloading it again.
        let copied = false;
        for (const o of old) {
          if (h && o.hashes.get(url) === h) {
            const res = await o.c.match(url, MATCH);
            if (res) { await cache.put(url, res); copied = true; break; }
          }
        }
        if (!copied) await fetchInto(url);
      }
    };
    await Promise.all(Array.from({ length: PARALLEL }, worker));
    await cache.put(META, new Response(JSON.stringify(PRECACHE), { headers: { 'Content-Type': 'application/json' } }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      // Only this app's own old versions: "kiddora-<hash>" must not match "kiddora-staging-<hash>".
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k.startsWith(PREFIX) && /^[0-9a-f]{10}$/.test(k.slice(PREFIX.length))).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Firebase, fonts CDN etc.

  // Pages and the web-app manifest (app name/icon used when installing): network first, so a renamed
  // app is never installed under its old name; the cached copy is only the offline fallback.
  const isManifest = url.pathname.endsWith('.webmanifest');
  if (isManifest) {
    event.respondWith(caches.open(CACHE).then((cache) => fetch(req, { cache: 'no-cache' }).then((res) => {
      if (res.ok) cache.put(req, res.clone());
      return res;
    }).catch(async () => (await cache.match(req, MATCH)) || Response.error())));
    return;
  }

  // Pages: network first so updates show up, but on a slow connection (opening the app on mobile
  // data) don't keep the child waiting: after 2.5 s use the saved copy instead.
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      const network = fetch(req).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put('./index.html', copy));
        }
        return res;
      });
      const saved = () => caches.match('./index.html', MATCH);
      const slow = new Promise((resolve) => setTimeout(resolve, 2500)).then(saved);
      try {
        return (await Promise.race([network, slow.then((r) => r || network)])) || Response.error();
      } catch {
        return (await saved()) || Response.error();
      }
    })());
    return;
  }

  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(req, MATCH);
      const network = fetch(req).then((res) => {
        if (res.ok) cache.put(req, res.clone());
        return res;
      }).catch(() => cached || Response.error());
      return cached || network;
    }),
  );
});
