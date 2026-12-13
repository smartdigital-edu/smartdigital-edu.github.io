/** Content sanity checks: every question bank is complete and answerable. */
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';

const gh = JSON.parse(readFileSync('src/games/gh/data.json', 'utf8'));

describe('Grammar Hub content (copied 1:1 from the original site)', () => {
  it('has a lesson for all 13 topics', () => {
    expect(Object.keys(gh.lessons)).toHaveLength(13);
    for (const l of Object.values(gh.lessons)) { expect(l.title).toBeTruthy(); expect(l.desc.length).toBeGreaterThan(30); expect(l.examples).toBeTruthy(); }
  });
  it('has 11 grammar question banks with a valid answer for every question', () => {
    expect(Object.keys(gh.questions)).toHaveLength(11);
    for (const [topic, qs] of Object.entries(gh.questions)) {
      expect(qs.length, topic).toBeGreaterThanOrEqual(40);
      for (const q of qs) {
        expect(q.q, topic).toBeTruthy();
        expect(q.options.length, q.q).toBeGreaterThanOrEqual(2);
        expect(q.answer, q.q).toBeGreaterThanOrEqual(0);
        expect(q.answer, q.q).toBeLessThan(q.options.length);
        expect(typeof q.explain === 'string' && q.explain.length > 10, q.q).toBe(true);
      }
    }
  });
  it('has spelling words with a picture stored in the app', () => {
    expect(gh.spelling.length).toBeGreaterThanOrEqual(60);
    for (const s of gh.spelling) {
      expect(s.word).toMatch(/^[A-Z]+$/);
      expect(existsSync(`public/${s.img}`), s.img).toBe(true);
    }
  });
  it('has sentences to build', () => { expect(gh.sentences.length).toBe(50); });
  it('contains no placeholder text', () => {
    const all = JSON.stringify(gh).toLowerCase();
    for (const bad of ['lorem', 'content goes here', 'placeholder', 'tbd']) expect(all).not.toContain(bad);
  });
});

describe('Kiddora content', () => {
  const k = (f) => JSON.parse(readFileSync(`src/content/kiddora/${f}.json`, 'utf8'));
  it('has 26 letters with English and Malay words', () => {
    const { letters } = k('alphabet');
    expect(letters).toHaveLength(26);
    letters.forEach((l) => { expect(l.en.word).toBeTruthy(); expect(l.ms.word).toBeTruthy(); });
  });
  it('has at least 15 items in each learning set', () => {
    expect(k('jobs').jobs.length).toBeGreaterThanOrEqual(15);
    expect(k('animals').animals.length).toBeGreaterThanOrEqual(15);
    expect(k('colours').colours.length).toBeGreaterThanOrEqual(15);
    expect(k('shapes').shapes.length).toBeGreaterThanOrEqual(15);
    expect(k('transport').items.length).toBeGreaterThanOrEqual(15);
    expect(k('food').fruits.length).toBeGreaterThanOrEqual(15);
    expect(k('body').parts.length).toBeGreaterThanOrEqual(15);
    expect(k('syllables').words.length).toBeGreaterThanOrEqual(15);
  });
  it('has 10 colouring pictures', () => { expect(k('colouring').pictures).toHaveLength(10); });
  it('syllables join back into the word', () => {
    k('syllables').words.forEach((w) => expect(w.parts.join('')).toBe(w.word));
  });
});
