/* Match the Colour – ported from the original Kiddora site: wooden word planks on the left,
 * paint cans on the right, joined with a rope. Two sets of four colours. */
import { el, cssUrl } from '../../core/ui.js';
import { shuffle } from '../../core/scoring.js';
import { say, header, backBtn, finishGame } from './n123kit.js';
import { colours } from './colour.js';
import { paintCan } from './colourArt.js';
import { ropeMatch, audioButton } from './matchRope.js';
import './n123.css';
import './colourMatch.css';

const PLANK = 'images/kiddora/kd/plank.webp';

export default function colourMatch(root, _config, api) {
  const ms = api.lang === 'ms';
  const local = (en, bm) => (ms ? bm : en);
  const name = (c) => local(c.en, c.ms);
  const order = shuffle(colours);
  const sets = [];
  for (let i = 0; i + 3 < order.length; i += 4) sets.push(order.slice(i, i + 4));

  let setIndex = 0, score = 0, done = new Set();
  const missed = new Set();
  const attempts = [];
  const h = header(local('Match the Colour 🎨', 'Suaikan Warna 🎨'));
  const left = el('div.colour-match-col.left');
  const right = el('div.colour-match-col.right');
  const canvas = el('canvas.match-canvas', { 'aria-hidden': 'true' });
  const wrapper = el('div.colour-match-wrapper', {}, canvas, el('div.colour-match-container', {}, left, right));
  const game = el('div.kd.kd-colour-match', { style: { '--kd-plank': cssUrl(PLANK) } },
    h.title, h.pill,
    el('p.colour-match-ins', local('Tap a colour word, then match it with the correct colour.', 'Tekan perkataan warna, kemudian suaikan dengan warna yang betul.')),
    wrapper, backBtn(api, () => api.navigate(api.back)));
  root.append(game);

  const rope = ropeMatch({
    wrapper, canvas, visual: '.match-colour-paint-can', inset: 0.18,
    onGrab: () => api.sfx.matchGrab(),
    onTry(from, to) {
      const key = from.dataset.key;
      if (key !== to.dataset.key) {
        api.sfx.matchWrong();
        missed.add(key);
        return false;
      }
      api.sfx.matchRight();
      score += 10;
      h.score.textContent = score;
      done.add(key);
      const c = colours.find((x) => x.en === key);
      attempts.push({ q: name(c), a: name(c), ok: !missed.has(key) });
      if (done.size === sets[setIndex].length) {
        setTimeout(() => {
          if (!game.isConnected) return;
          setIndex += 1;
          if (setIndex < sets.length) { render(); return; }
          finishGame(api, local('Great job! All colours matched! 🎉', 'Tahniah! Semua warna berjaya disuaikan! 🎉'),
            { correct: attempts.filter((a) => a.ok).length, total: attempts.length, items: attempts });
        }, 550);
      }
      return true;
    },
  });

  function render() {
    done = new Set();
    h.progress.textContent = `Set ${setIndex + 1} / ${sets.length}`;
    h.score.textContent = score;
    const set = sets[setIndex];
    left.replaceChildren(...shuffle(set).map((c) => el('div.rope-item.colour-word-item', { 'data-key': c.en, 'data-side': 'left' },
      el('span.match-colour-name', name(c)),
      audioButton(() => say(api, name(c), 0.75), local('Listen', 'Dengar')))));
    right.replaceChildren(...shuffle(set).map((c) => {
      const item = el('div.rope-item.colour-swatch-item', { 'data-key': c.en, 'data-side': 'right', 'aria-label': name(c) });
      item.innerHTML = paintCan(c);
      return item;
    }));
    rope.reset();
  }
  render();
}
