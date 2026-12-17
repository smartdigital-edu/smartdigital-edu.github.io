/** Bijak Math question bank (67 topics, Tahun 1–6) and the original's question picker. */
import data from './data.json';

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
export function questionsFor(topicId, count, l = 'ms') {
  const pool = (data.questions[topicId] || []).map((item) => ({
    q: l === 'ms' ? item.qMs : item.qEn,
    options: l === 'ms' ? item.optionsMs : item.optionsEn,
    answer: item.answer,
  }));
  shuffleArray(pool);
  return pool.slice(0, Math.min(count, pool.length)).map((item) => {
    const opts = shuffleArray(item.options.map((text, i) => ({ text, isCorrect: i === item.answer })));
    return { q: item.q, options: opts.map((o) => o.text), answer: opts.findIndex((o) => o.isCorrect) };
  });
}

