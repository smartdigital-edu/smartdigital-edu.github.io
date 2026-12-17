import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync, rmSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, loadEnv } from 'vite';
import { APPS } from './src/apps/meta.js';

/**
 * One codebase, three build targets. Pick the app with the APP env variable:
 *   APP=kiddora vite build      -> dist/kiddora
 *   APP=grammarhub vite build   -> dist/grammarhub
 *   APP=kiddyreads vite build   -> dist/kiddyreads
 *   APP=bijakmath vite build    -> dist/mindamath (+ dist/bijakmath, a page that forwards there)
 * `base: './'` keeps every URL relative so the output works under any
 * GitHub Pages sub-path (e.g. /KIDDORA/ or /Grammarhub./).
 */
export default defineConfig(({ mode }) => {
  const app = process.env.APP || 'kiddora';
  const stage = loadEnv(mode, process.cwd(), 'VITE_').VITE_STAGE || '';
  const meta = APPS[app];
  if (!meta) throw new Error(`Unknown APP "${app}". Use one of: ${Object.keys(APPS).join(', ')}`);
  const folder = meta.path || app; // the address it is served at, e.g. /mindamath/
  return {
    base: './',
    define: { __APP__: JSON.stringify(app) },
    build: { outDir: `dist/${folder}`, emptyOutDir: true, target: 'es2020', chunkSizeWarningLimit: 900 },
    plugins: [
      {
        name: 'app-html',
        // Replace %APP_XXX% placeholders in index.html with app metadata.
        transformIndexHtml(html) {
          return html.replace(/%APP_([A-Z]+)%/g, (_, k) => meta[k.toLowerCase()] ?? '');
        },
      },
      {
        name: 'sw-precache',
        apply: 'build',
        // Inject the app id, a content-based version and the list of built files
        // into the copied public/sw.js so every chunk is cached on install.
        writeBundle({ dir }, bundle) {
          const files = Object.keys(bundle)
            .filter((f) => f !== 'index.html')
            // Fonts ship many unicode subsets; precache only basic Latin, the rest load on demand.
            .filter((f) => !/\.woff2?$/.test(f) || (/-latin-\d+-normal/.test(f) && f.endsWith('.woff2')))
            .sort();
          files.push(`manifest-${app}.webmanifest`, `icons/${app}-180.png`, `icons/${app}-192.png`, `icons/${app}-512.png`);
          // This app's images and audio (public/images|audio/<app>/, e.g. home tiles, Cici's greeting) so it works fully offline.
          const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
          for (const kind of ['images', 'audio']) {
            try { files.push(...walk(join(dir, kind, app)).map((f) => f.slice(dir.length + 1).split('\\').join('/'))); } catch { /* none for this app */ }
          }
          // Big media are not part of the install (which must finish quickly): Kiddy Reads' 50 storybooks
          // (pages, EN + BM narration, word sounds) and Kiddora's recorded Malay voice. They go in a
          // separate "media" list that the service worker saves in the background after the app is
          // installed, resuming where it stopped, so everything ends up working offline.
          for (let i = files.length - 1; i >= 0; i--) if (/^(images|audio)\/kiddora\/(kd\/)?reads\//.test(files[i])) files.splice(i, 1);
          const media = [];
          const rel = (f) => f.slice(dir.length + 1).split('\\').join('/');
          if (app === 'kiddyreads') {
            for (const d of [['images', 'kiddora', 'kd', 'reads'], ['audio', 'kiddora', 'reads']]) {
              try { media.push(...walk(join(dir, ...d)).map(rel).filter((f) => /\.(mp3|webp|png|jpe?g)$/.test(f))); } catch { /* none */ }
            }
          }
          if (app === 'kiddora') {
            files.push('audio/kiddora-voice/index.json');
            try { media.push(...walk(join(dir, 'audio', 'kiddora-voice')).map(rel).filter((f) => f.endsWith('.mp3'))); } catch { /* no voice */ }
          }
          // Kiddy Reads' own logo (its storybook files live under images|audio/kiddora/.../reads/).
          if (app === 'kiddyreads') files.push('images/kiddora/activities/kiddy-reads.webp');
          // Version from file names AND contents: a picture or the manifest replaced under the same
          // name (e.g. a new logo, the app renamed) still gets a fresh cache on the next visit.
          // Each file also gets its own short content hash, so after an update the app re-downloads
          // only the files that changed and copies the rest from its previous offline copy.
          const hash = createHash('sha256');
          const entries = files.map((f) => {
            let h = '';
            try { h = createHash('sha256').update(readFileSync(join(dir, f))).digest('hex').slice(0, 10); } catch { /* listed but not on disk */ }
            hash.update(`${f}\n${h}\n`);
            return [`./${f}`, h];
          });
          const version = hash.digest('hex').slice(0, 10);
          const mediaEntries = media.sort().map((f) => [`./${f}`, createHash('sha256').update(readFileSync(join(dir, f))).digest('hex').slice(0, 10)]);
          const swPath = join(dir, 'sw.js');
          const sw = readFileSync(swPath, 'utf8')
            .replace("const APP = 'dev';", `const APP = ${JSON.stringify(stage ? `${folder}-${stage}` : folder)};`)
            .replace("const VERSION = 'dev';", `const VERSION = ${JSON.stringify(version)};`)
            .replace('const PRECACHE = [];', `const PRECACHE = ${JSON.stringify(entries)};`)
            .replace('const MEDIA = [];', `const MEDIA = ${JSON.stringify(mediaEntries)};`);
          if (!sw.includes(`const VERSION = "${version}"`)) throw new Error('sw-precache: placeholders not found in sw.js');
          writeFileSync(swPath, sw);
          // Renamed app: the old address gets a page that forwards to the new one, and a service
          // worker that replaces the old installed copy, deletes its offline files and reloads into the new address.
          if (meta.oldPath) {
            const old = join(dir, '..', meta.oldPath);
            rmSync(old, { recursive: true, force: true });
            mkdirSync(old, { recursive: true });
            const to = `../${folder}/`;
            writeFileSync(join(old, 'index.html'), `<!doctype html><meta charset="utf-8"><title>${meta.name}</title><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=${to}"><script>location.replace(${JSON.stringify(to)} + location.hash)</script><a href="${to}">${meta.name}</a>`);
            const oldPrefix = stage ? `${meta.oldPath}-${stage}-` : `${meta.oldPath}-`;
            writeFileSync(join(old, 'sw.js'), `// ${meta.name} moved to ${to}: remove the old copy and send open pages there.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil((async () => {
  await self.clients.claim();
  for (const k of await caches.keys()) if (k.startsWith(${JSON.stringify(oldPrefix)})) await caches.delete(k);
  const target = new URL(${JSON.stringify(to)}, self.registration.scope).href;
  // Move open pages first (a worker can only navigate pages it controls), then remove itself.
  for (const c of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) await c.navigate(target + new URL(c.url).hash).catch(() => {});
  await self.registration.unregister();
})()));
self.addEventListener('fetch', (event) => { if (event.request.mode === 'navigate') event.respondWith(Response.redirect(new URL(${JSON.stringify(to)}, self.registration.scope).href, 302)); });
`);
          }
          // Kiddora's Malay voice clips (~23 MB) belong to Kiddora only.
          if (app !== 'kiddora') rmSync(join(dir, 'audio', 'kiddora-voice'), { recursive: true, force: true });
          // The storybooks belong to the Kiddy Reads app only (Kiddora's tile opens that app).
          if (app !== 'kiddyreads') for (const d of [['images', 'kiddora', 'kd', 'reads'], ['audio', 'kiddora', 'reads']]) rmSync(join(dir, ...d), { recursive: true, force: true });
          // Kiddy Reads needs none of Kiddora's or Grammar Hub's other pictures and sounds.
          if (app === 'kiddyreads') {
            for (const d of ['kd', 'modules', 'activities']) for (const e of (() => { try { return readdirSync(join(dir, 'images', 'kiddora', d)); } catch { return []; } })()) {
              if (!(d === 'kd' && e === 'reads') && !(d === 'activities' && e === 'kiddy-reads.webp')) rmSync(join(dir, 'images', 'kiddora', d, e), { recursive: true, force: true });
            }
            for (const e of readdirSync(join(dir, 'images', 'kiddora'))) if (!['kd', 'activities'].includes(e)) rmSync(join(dir, 'images', 'kiddora', e), { recursive: true, force: true });
            for (const e of readdirSync(join(dir, 'audio', 'kiddora'))) if (e !== 'reads') rmSync(join(dir, 'audio', 'kiddora', e), { recursive: true, force: true });
            rmSync(join(dir, 'images', 'grammarhub'), { recursive: true, force: true });
          }
          // Bijak Math has only its own logo and background (images/bijakmath).
          if (app === 'bijakmath') {
            for (const d of [['images', 'kiddora'], ['images', 'grammarhub'], ['audio', 'kiddora']]) rmSync(join(dir, ...d), { recursive: true, force: true });
          }
        },
      },
    ],
    test: {
      include: ['tests/unit/**/*.test.js'],
      environment: 'node',
    },
  };
});
