/*
 * Service worker: offline support for the app shell and content.
 *  - Install: precache index.html and every built JS/CSS chunk (the list is
 *    injected at build time by the 'sw-precache' plugin in vite.config.js), so
 *    every activity works offline even if it was never opened online.
 *  - Navigations: network first, fall back to the cached index.html.
 *  - Other same-origin assets (fonts, icons, audio): stale-while-revalidate.
 *  - Big media (Kiddy Reads' storybooks, Kiddora's recorded Malay voice) are listed in MEDIA and
 *    saved in the background into a separate "<app>-media" cache that is kept between versions:
 *    only new or changed files are downloaded, and an interrupted save resumes next time.
 *  - Audio requests with a Range header get a 206 slice of the saved file (Safari needs this
 *    to play saved sounds offline).
 *  - Firebase / Google APIs are never cached here (Firestore has its own offline cache).
 * APP and VERSION are injected at build time; VERSION changes whenever any
 * built file changes, so each deploy gets a fresh cache and old chunks are dropped.
 * Both apps (and the staging copies) share one origin on GitHub Pages, so caches
 * are prefixed per app and stage, and cleanup only touches this prefix + a hash.
 */
const APP = 'dev';
const VERSION = 'dev';
const PRECACHE = [];
const MEDIA = [];
const PREFIX = `${APP}-`;
const CACHE = `${PREFIX}${VERSION}`;
const SHELL = ['./', './index.html'];
const MEDIA_CACHE = `${PREFIX}media`;
const MEDIA_META = './__media.json';
const MEDIA_URLS = new Set(MEDIA.map(([u]) => new URL(u, self.location).href));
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
      .then(() => self.clients.claim())
      .then(() => { fillMedia(); }),
  );
});

// ---- Background save of big media ------------------------------------------------------------
let filling = null;
const tell = async (msg) => { for (const c of await self.clients.matchAll({ includeUncontrolled: true })) c.postMessage(msg); };
async function mediaStatus() {
  if (!MEDIA.length) return { type: 'media', done: 0, total: 0 };
  const c = await caches.open(MEDIA_CACHE);
  let saved = new Map();
  try { saved = new Map(await (await c.match(MEDIA_META)).json()); } catch { /* nothing saved yet */ }
  const done = MEDIA.filter(([u, h]) => saved.get(u) === h).length;
  return { type: 'media', done, total: MEDIA.length };
}
function fillMedia() {
  if (!MEDIA.length) return Promise.resolve();
  if (filling) return filling;
  filling = (async () => {
    const c = await caches.open(MEDIA_CACHE);
    let saved = new Map();
    try { saved = new Map(await (await c.match(MEDIA_META)).json()); } catch { /* first time */ }
    // Drop files that are no longer part of the app.
    const want = new Map(MEDIA);
    for (const u of [...saved.keys()]) if (!want.has(u)) { saved.delete(u); await c.delete(u); }
    const queue = MEDIA.filter(([u, h]) => saved.get(u) !== h);
    let done = MEDIA.length - queue.length;
    const save = () => c.put(MEDIA_META, new Response(JSON.stringify([...saved]), { headers: { 'Content-Type': 'application/json' } }));
    let sinceSave = 0;
    const worker = async () => {
      for (let item = queue.shift(); item; item = queue.shift()) {
        const [u, h] = item;
        try {
          const res = await fetch(new Request(u, { cache: 'reload' }));
          if (!res.ok) continue;
          await c.put(u, res);
          saved.set(u, h); done++;
          if (++sinceSave >= 25) { sinceSave = 0; await save(); tell({ type: 'media', done, total: MEDIA.length }); }
        } catch {
          return; // offline or storage full: stop here, resume on the next visit
        }
      }
    };
    await Promise.all(Array.from({ length: PARALLEL }, worker));
    await save();
    tell({ type: 'media', done, total: MEDIA.length });
  })().finally(() => { filling = null; });
  return filling;
}
self.addEventListener('message', (event) => {
  if (event.data === 'media-status') event.waitUntil(mediaStatus().then((m) => event.source?.postMessage(m)));
  if (event.data === 'media-fill') event.waitUntil(fillMedia());
});

// A saved file, cut to the requested byte range when the browser asks for one (audio on Safari).
async function withRange(req, res) {
  const range = req.headers.get('range');
  if (!range || !res || res.status !== 200) return res;
  const m = /bytes=(\d*)-(\d*)/.exec(range);
  if (!m) return res;
  const buf = await res.arrayBuffer();
  const size = buf.byteLength;
  let start = m[1] === '' ? size - Number(m[2]) : Number(m[1]);
  let end = m[1] === '' || m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1);
  if (start < 0) start = 0;
  if (start > end || start >= size) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': res.headers.get('Content-Type') || 'application/octet-stream',
      'Content-Range': `bytes ${start}-${end}/${size}`,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}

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

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = (await cache.match(req, MATCH)) || (MEDIA.length ? await (await caches.open(MEDIA_CACHE)).match(req, MATCH) : undefined);
    if (cached) {
      // Saved media never change under the same name between saves; app files refresh in the background.
      if (!MEDIA_URLS.has(url.href)) {
        fetch(new Request(req.url)).then((res) => { if (res.ok && res.status === 200) cache.put(req.url, res); }).catch(() => {});
      }
      return withRange(req, cached);
    }
    try {
      const res = await fetch(req);
      // Only whole files can be saved (a 206 range answer can't be stored).
      if (res.ok && res.status === 200) cache.put(req, res.clone());
      return res;
    } catch {
      return Response.error();
    }
  })());
});
