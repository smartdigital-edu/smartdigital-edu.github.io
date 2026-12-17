/** Bijak Math question bank (67 topics, Tahun 1–6) and the original's question picker. */
import data from './data.json';
import { makeQuestions } from './gen.js';

export { data };

function shuffleArray(array) {
  let currentIndex = array.length;
  while (currentIndex !== 0) {
    const randomIndex = Math.floor(Math.random() * currentIndex);
    currentIndex--;
    [array[currentIndex], array[randomIndex]] = [array[randomIndex], array[currentIndex]];
  }
  return array;
}

/** Questions for one quiz: shuffled, no repeats, answer options shuffled too (as the original). */
/** The original site's questions only (text + 4 answers), shuffled, no repeats. */
export function originalQuestions(topicId, count, l = 'ms') {
  const pool = (data.questions[topicId] || []).map((item) => ({
    q: l === 'ms' ? item.qMs : item.qEn,
    options: l === 'ms' ? item.optionsMs : item.optionsEn,
    answer: item.answer,
    how: l === 'ms' ? item.howMs : item.howEn, // "Cara kira" steps, shown after answering
  }));
  shuffleArray(pool);
  return pool.slice(0, Math.min(count, pool.length)).map((item) => {
    const opts = shuffleArray(item.options.map((text, i) => ({ text, isCorrect: i === item.answer })));
    return { type: 'mc', text: item.q, options: opts.map((o) => o.text), answer: opts.findIndex((o) => o.isCorrect), how: item.how };
  });
}


/**
 * One quiz: half new picture / interactive questions (made fresh each time), half the original
 * site's questions, shuffled together.
 */
export function questionsFor(topicId, count, l = 'ms') {
  const fresh = makeQuestions(topicId, Math.ceil(count / 2), l);
  const orig = originalQuestions(topicId, count - fresh.length, l);
  const list = shuffleArray([...fresh, ...orig]);
  // Top up with more new ones if a topic ran short of original questions.
  if (list.length < count) list.push(...makeQuestions(topicId, count - list.length, l));
  return list.slice(0, count);
}
