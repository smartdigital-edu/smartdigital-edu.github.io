"""
Kiddy Reads in Malay: turn scripts/reads-ms/books-*.txt into
  src/games/kd/readsBooksMs.json                      (same shape as readsBooks.json)
  public/audio/kiddora/reads/ms/BB-PP.mp3             (each page read aloud)
  public/audio/kiddora/reads/ms-words/<word>.mp3      (tap a word to hear it)
The voice is Microsoft's Malay neural voice (ms-MY-YasminNeural) through the edge-tts package; its word
timings drive the word-by-word highlighting. Pages and words already made are skipped (cache.json), so
re-running after adding a batch only makes the new files.

Run with a Python that has edge-tts installed:  python scripts/reads-ms/build.py
"""
import asyncio, hashlib, json, re, sys
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parents[2]
SRC = Path(__file__).resolve().parent
OUT_JSON = ROOT / 'src/games/kd/readsBooksMs.json'
PAGES = ROOT / 'public/audio/kiddora/reads/ms'
WORDS = ROOT / 'public/audio/kiddora/reads/ms-words'
CACHE = SRC / 'cache.json'
# "Yasmin ceria": normal speed, a little brighter (chosen by the owner, Dec 2026).
VOICE, RATE, PITCH = 'ms-MY-YasminNeural', '+0%', '+10Hz'
# Names the voice would read letter by letter like an abbreviation (P-I-P): spelled for the voice only,
# the screen keeps the real spelling. Found with --check (words that take too long to say).
SAY = {'Pip': 'Pipp', 'Tia': 'Tiya'}


def spoken(text):
    for real, say in SAY.items():
        text = re.sub(rf'\b{real}\b', say, text)
    return text


def parse():
    books, cur = [], None
    for f in sorted(SRC.glob('books-*.txt')):
        for line in f.read_text(encoding='utf-8').splitlines():
            if m := re.match(r'^##\s+(\d+)\s+(.+)$', line):
                cur = {'id': int(m[1]), 'title': m[2].strip(), 'text': []}
                books.append(cur)
            elif (m := re.match(r'^\d+\.\s+(.+)$', line)) and cur:
                cur['text'].append(m[1].strip())
    return sorted(books, key=lambda b: b['id'])


def segments(text):
    """'Mia ada *kucing* *kecil*.' -> [['Mia ada ', False], ['kucing', True], [' ', False], ['kecil.', True]]"""
    out = []
    for i, part in enumerate(re.split(r'\*([^*]+)\*', text)):
        if part:
            out.append([part, i % 2 == 1])
    return out


def norm(s):
    return re.sub(r"[^a-z0-9'-]", '', s.lower().replace('’', "'").replace('‘', "'"))


def word_file(token):
    """Same rule as the reader: lowercase letters, digits, hyphens and apostrophes."""
    k = norm(token).strip("'-")
    return k.replace("'", '_') if k else ''


async def speak(text, path, sem):
    async with sem:
        for attempt in range(4):
            try:
                marks = []
                c = edge_tts.Communicate(spoken(text), VOICE, rate=RATE, pitch=PITCH, boundary='WordBoundary')
                data = bytearray()
                async for ch in c.stream():
                    if ch['type'] == 'audio':
                        data += ch['data']
                    elif ch['type'] == 'WordBoundary':
                        marks.append((round(ch['offset'] / 10000), ch['text'], round(ch['duration'] / 10000)))
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(bytes(data))
                return marks
            except Exception as e:  # network hiccup: try again
                if attempt == 3:
                    raise
                await asyncio.sleep(2 + attempt * 3)


def align(tokens, marks):
    """Start time (ms) for each whitespace token, matched in order to the voice's word marks."""
    times, j, last = [], 0, 100
    for tok in tokens:
        want = norm(spoken(tok)).strip("'-")
        if not want:
            times.append(last); continue
        got, k, t0 = '', j, None
        while k < len(marks) and len(got) < len(want):
            piece = norm(marks[k][1]).strip("'-")
            if t0 is None and piece:
                t0 = marks[k][0]
            got += piece.replace('-', '')
            k += 1
            if got == want.replace('-', ''):
                break
        if t0 is not None and got == want.replace('-', ''):
            last = t0; j = k
        else:
            last = last + 350  # not found: keep moving forward
        times.append(last)
    return times


async def main():
    books = parse()
    cache = json.loads(CACHE.read_text()) if CACHE.exists() else {}
    sem = asyncio.Semaphore(4)
    result, jobs, words = [], [], {}

    for b in books:
        entry = {'id': b['id'], 'title': b['title'], 'pages': [], 'timings': []}
        for p, text in enumerate(b['text']):
            segs = segments(text)
            plain = ''.join(s for s, _ in segs)
            tokens = [t for t in re.split(r'\s+', plain) if t]
            entry['pages'].append(segs)
            entry['timings'].append(None)
            for t in tokens:
                if (w := word_file(t)):
                    bare = re.sub(r"^[^\w]+|[^\w]+$", '', t)
                    words.setdefault(w, bare if bare in SAY else norm(t).strip("'-"))
            key = f"{b['id']:02d}-{p + 1:02d}"
            path = PAGES / f'{key}.mp3'
            h = hashlib.sha1(f'{VOICE}|{RATE}|{PITCH}|{spoken(plain)}'.encode()).hexdigest()[:12]
            if cache.get(key, {}).get('hash') == h and path.exists():
                entry['timings'][p] = align(tokens, cache[key]['marks'])
            else:
                jobs.append((entry, p, key, plain, tokens, path, h))
        result.append(entry)

    print(f'{len(books)} books, {len(jobs)} pages to make, {len(words)} different words')

    async def page_job(entry, p, key, plain, tokens, path, h):
        marks = await speak(plain, path, sem)
        cache[key] = {'hash': h, 'marks': marks}
        entry['timings'][p] = align(tokens, marks)
    await asyncio.gather(*(page_job(*j) for j in jobs))

    # Word sounds are remade when the voice settings change.
    wkey = f'{VOICE}|{RATE}|{PITCH}|{json.dumps(SAY, sort_keys=True)}'
    if cache.get('_words') != wkey:
        for old in WORDS.glob('*.mp3'):
            old.unlink()
        cache['_words'] = wkey
    word_jobs = [(w, text) for w, text in words.items() if not (WORDS / f'{w}.mp3').exists()]
    print(f'{len(word_jobs)} word sounds to make')
    await asyncio.gather(*(speak(text, WORDS / f'{w}.mp3', sem) for w, text in word_jobs))

    CACHE.write_text(json.dumps(cache, ensure_ascii=False, indent=0))
    OUT_JSON.write_text(json.dumps(result, ensure_ascii=False, separators=(',', ':')))
    misses = sum(1 for e in result for t, segs in zip(e['timings'], e['pages'])
                 if len(t) != len([x for x in re.split(r'\s+', ''.join(s for s, _ in segs)) if x]))
    print('done; pages with a timing count mismatch:', misses)


def check():
    """List words the voice says suspiciously slowly for their length (likely read letter by letter)."""
    cache = json.loads(CACHE.read_text())
    seen = {}
    for key, v in cache.items():
        if key.startswith('_'):
            continue
        for m in v['marks']:
            if len(m) > 2:
                w = norm(m[1]).strip("'-")
                if 2 <= len(w) <= 5 and m[2] / len(w) > 150:
                    seen.setdefault(w, []).append((key, m[2]))
    for w, hits in sorted(seen.items(), key=lambda x: -max(h[1] for h in x[1])):
        print(f'{w:12} {len(hits):3}x  longest {max(h[1] for h in hits)} ms  e.g. {hits[0][0]}')


if __name__ == '__main__':
    check() if '--check' in sys.argv else asyncio.run(main())
