/**
 * Kiddora's recorded Malay voice (Yasmin), from the original site.
 * public/audio/kiddora-voice/index.json maps a normalised phrase → MP3 file
 * (made by scripts/import-malay-voice.mjs). A sentence is spoken from whole-phrase
 * clips when possible, otherwise from the longest known pieces in a row – the same
 * matching the old site used. clipsFor() returns null when any word has no recording,
 * so the caller can fall back to the device voice.
 */
const BASE = 'audio/kiddora-voice/';
let index = null;
let trie = null;
let loading = null;

export const canonical = (t) => String(t || '').normalize('NFC').toLowerCase()
  .replace(/[+]/g, ' tambah ').replace(/[=]/g, ' sama dengan ').replace(/\s[-−]\s/g, ' tolak ')
  .replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();

/** Load the phrase list once (small JSON; the MP3s load only when spoken). */
export function loadMalayVoice() {
  if (index) return Promise.resolve(true);
  if (!loading) {
    loading = fetch(BASE + 'index.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return false;
        index = new Map(Object.entries(data));
        trie = Object.create(null);
        for (const key of index.keys()) {
          let node = trie;
          for (const w of key.split(' ')) node = node[w] || (node[w] = Object.create(null));
          node.$ = key;
        }
        return true;
      })
      .catch(() => false)
      .finally(() => { if (!index) loading = null; });
  }
  return loading;
}

/** MP3 URLs that speak `text`, or null if it can't be fully spoken from recordings. */
export function clipsFor(text) {
  if (!index) return null;
  const key = canonical(text);
  if (!key) return null;
  if (index.has(key)) return [BASE + index.get(key)];
  const words = key.split(' ');
  const parts = [];
  for (let i = 0; i < words.length;) {
    let node = trie, last = null, end = i;
    for (let j = i; j < words.length && node[words[j]]; j++) {
      node = node[words[j]];
      if (node.$) { last = node.$; end = j + 1; }
    }
    if (!last) return null;
    parts.push(BASE + index.get(last));
    i = end;
  }
  return parts;
}
