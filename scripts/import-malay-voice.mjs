/**
 * Imports the original Kiddora site's recorded Malay voice (Yasmin) into this app.
 * The old site kept 1,143 clips as base64 inside audio/suara-melayu-01..33.js.
 * This writes one MP3 per phrase to public/audio/kiddora-voice/ plus index.json
 * ({ phrase: file }), which src/core/malayVoice.js uses to speak BM text.
 *
 *   node scripts/import-malay-voice.mjs <path to old KIDDORA repo>
 */
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import vm from 'node:vm';

const src = process.argv[2];
if (!src) { console.error('usage: node scripts/import-malay-voice.mjs <old repo>'); process.exit(1); }
const ctx = { window: {} };
vm.createContext(ctx);
for (let i = 1; i <= 33; i++) vm.runInContext(readFileSync(join(src, `audio/suara-melayu-${String(i).padStart(2, '0')}.js`), 'utf8'), ctx);
const bank = ctx.window.KiddoraMalayAudioBank;

// Same normalising as the old site (scripts/app-02.js), so the same phrases match.
export const canonical = (t) => String(t || '').normalize('NFC').toLowerCase()
  .replace(/[+]/g, ' tambah ').replace(/[=]/g, ' sama dengan ').replace(/\s[-−]\s/g, ' tolak ')
  .replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();

const out = 'public/audio/kiddora-voice';
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const index = {};
for (const [text, b64] of Object.entries(bank)) {
  const key = canonical(text);
  if (!key || index[key]) continue;
  const file = createHash('sha1').update(key).digest('hex').slice(0, 12) + '.mp3';
  writeFileSync(join(out, file), Buffer.from(b64, 'base64'));
  index[key] = file;
}
writeFileSync(join(out, 'index.json'), JSON.stringify(index));
console.log(Object.keys(index).length, 'clips written to', out);
