import { describe, it, expect } from 'vitest';
import { data, questionsFor } from '../../src/games/bm/questions.js';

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
      }
      total += qs.length;
    }
    expect(total).toBe(1655);
  });

  it('picks shuffled questions without repeats and keeps the right answer', () => {
    const id = 't1_tambah';
    const list = questionsFor(id, 20, 'ms');
    expect(list).toHaveLength(20);
    expect(new Set(list.map((q) => q.q)).size).toBe(20);
    for (const q of list) {
      const orig = data.questions[id].find((x) => x.qMs === q.q);
      expect(q.options[q.answer]).toBe(orig.optionsMs[orig.answer]);
    }
    expect(questionsFor('t6_masa_waktu', 20, 'en')).toHaveLength(15); // only 15 in that topic
    expect(questionsFor(id, 5, 'en')[0].q).toMatch(/[A-Za-z]/);
  });
});
