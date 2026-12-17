import { describe, it, expect } from 'vitest';
import { data, originalQuestions as questionsFor } from '../../src/games/bm/questions.js';

describe('Bijak Math question bank', () => {
  it('has every topic of Tahun 1–6 with questions in BM and English', () => {
    const topics = Object.values(data.years).flatMap((y) => y.topics);
    expect(Object.keys(data.years)).toEqual(['1', '2', '3', '4', '5', '6']);
    expect(topics).toHaveLength(67);
    let total = 0;
    for (const tp of topics) {
      const qs = data.questions[tp.id];
      expect(qs?.length, tp.id).toBeGreaterThanOrEqual(15);
      for (const q of qs) {
        expect(q.qMs && q.qEn).toBeTruthy();
        expect(q.optionsMs).toHaveLength(q.optionsEn.length);
        expect(q.answer).toBeGreaterThanOrEqual(0);
        expect(q.answer).toBeLessThan(q.optionsMs.length);
        // Every original question has its "Cara kira" working in both languages.
        expect(q.howMs?.length, `${tp.id}: ${q.qMs}`).toBeGreaterThan(0);
        expect(q.howEn?.length, `${tp.id}: ${q.qEn}`).toBe(q.howMs.length);
      }
      total += qs.length;
    }
    expect(total).toBe(1655);
  });

  it('picks shuffled questions without repeats and keeps the right answer', () => {
    const id = 't1_tambah';
    const list = questionsFor(id, 20, 'ms');
    expect(list).toHaveLength(20);
    expect(new Set(list.map((q) => q.text)).size).toBe(20);
    for (const q of list) {
      const orig = data.questions[id].find((x) => x.qMs === q.text);
      expect(q.options[q.answer]).toBe(orig.optionsMs[orig.answer]);
    }
    expect(questionsFor('t6_masa_waktu', 20, 'en')).toHaveLength(15); // only 15 in that topic
    expect(questionsFor(id, 5, 'en')[0].text).toMatch(/[A-Za-z]/);
    expect(questionsFor(id, 5, 'en')[0].how.join(' ')).toMatch(/[A-Za-z]/); // English working
    expect(list[0].how.length).toBeGreaterThan(0);
  });
});

import { makeQuestions, checkInput } from '../../src/games/bm/gen.js';
import { questionsFor as mixedQuiz } from '../../src/games/bm/questions.js';

describe('Bijak Math new picture / interactive questions', () => {
  const ids = Object.values(data.years).flatMap((y) => y.topics.map((t) => t.id));

  it('makes valid questions for every topic in both languages', () => {
    for (const id of ids) for (const l of ['ms', 'en']) {
      const qs = makeQuestions(id, 20, l);
      expect(qs.length, id).toBeGreaterThanOrEqual(10);
      for (const q of qs) {
        expect(JSON.stringify(q), id).not.toMatch(/NaN|undefined/);
        if (q.type === 'mc') {
          expect(new Set(q.options).size).toBe(q.options.length);
          expect(q.answer).toBeGreaterThanOrEqual(0);
          expect(q.answer).toBeLessThan(q.options.length);
        }
        if (q.type === 'input') expect(checkInput(q, String(q.answer))).toBe(true);
        if (q.type === 'order') expect([...q.sorted].sort()).toEqual([...q.items].sort());
        if (q.type === 'shade') expect(q.need).toBeLessThan(q.parts);
        expect(q.how?.length, `${id} has no working steps`).toBeGreaterThan(0);
      }
    }
  });

  it('mixes half new and half original questions in a quiz', () => {
    const list = mixedQuiz('t2_wang', 10, 'ms');
    expect(list).toHaveLength(10);
    const original = new Set(data.questions.t2_wang.map((q) => q.qMs));
    const fromOld = list.filter((q) => original.has(q.text)).length;
    expect(fromOld).toBe(5);
  });

  it('accepts typed answers written in different ways', () => {
    expect(checkInput({ answer: 1250 }, '1 250')).toBe(true);
    expect(checkInput({ answer: 1250 }, '1,250')).toBe(true);
    expect(checkInput({ answer: 12.5 }, '12.50')).toBe(true);
    expect(checkInput({ answer: 12.5 }, '')).toBe(false);
    expect(checkInput({ answer: 7 }, '8')).toBe(false);
  });
});
