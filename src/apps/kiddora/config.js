/**
 * Kiddora app config: branding, profile levels/avatars and the module →
 * activity → engine map. Each activity's build() returns an engine config
 * from the JSON content (see builders.js).
 */
import '@fontsource/fredoka/400.css';
import '@fontsource/fredoka/600.css';
import { B } from './builders.js';
import ciciTimes from './cici-timings.js';

const m = (en, ms) => ({ en, ms });
const act = (id, title, emoji, engine, build, extra = {}) => ({ id, title, emoji, engine, build, ...extra });
/** Picture card for an activity (the picture shows the title; `tint` = its background, for the hover glow). */
const pic = (name, tint, format = 'webp') => ({ image: `images/kiddora/activities/${name}.${format}`, tint });

export default {
  id: 'kiddora',
  name: 'Kiddora',
  bilingual: true,
  kids: true,
  heroEmoji: '🦄',
  /** Home-screen decorations beside the grid (wide screens only): waving cat on the left, paws reaching in on the right. */
  /** Flying Cici: slide-in menu header and the "Who's learning today?" banner. */
  mascotFly: 'images/kiddora/cici-fly.webp',
  decor: [
    {
      src: 'images/kiddora/mascot.webp', side: 'left',
      // Cici's lines: `greet` when the home screen opens after a learner is picked, `tap` when the child taps her.
      // Recorded natural voices (EN: Ana, BM: Yasmin) by scripts/cici-voice.py; `times` = when each word is
      // spoken, so the bubble follows her voice. The device voice is the fallback.
      greet: {
        text: m('Hi! My name is Cici. Welcome to Kiddora! Ready to learn and play? Let\'s go!',
          'Hai! Nama saya Cici. Selamat datang ke Kiddora! Sedia untuk belajar dan bermain? Jom!'),
        audio: m('audio/kiddora/cici-hello-en.mp3', 'audio/kiddora/cici-hello-ms.mp3'),
        times: ciciTimes.hello,
      },
      tap: {
        text: m('Let\'s learn together! Pick an activity to get started!',
          'Jom belajar bersama! Pilih aktiviti untuk bermula!'),
        audio: m('audio/kiddora/cici-tap-en.mp3', 'audio/kiddora/cici-tap-ms.mp3'),
        times: ciciTimes.tap,
      },
    },
    { src: 'images/kiddora/paws.webp', side: 'right' },
  ],
  /** Home screen design: round logo badge, "Hi {name}! 👋", and monsters peeking in from three corners. */
  home: {
    logo: 'images/kiddora/home/logo-badge.webp',
    hello: m('Hi {name}!', 'Hai {name}!'),
    pick: m('Pick a fun module below to start learning!', 'Pilih modul yang seronok di bawah untuk mula belajar!'),
    monsters: [
      { src: 'images/kiddora/home/monster-top.webp', corner: 'top-right' },
      { src: 'images/kiddora/home/monster-left.webp', corner: 'bottom-left' },
      { src: 'images/kiddora/home/monster-right.webp', corner: 'bottom-right' },
    ],
  },
  /** Learner avatars: the six Kiddora monsters (public/images/kiddora/avatars/). */
  avatars: ['monster-blue', 'monster-green', 'monster-pink', 'monster-purple', 'monster-yellow', 'monster-teal'],
  levels: [3, 4, 5, 6].map((n) => ({ value: n, label: m(`Age ${n}`, `Umur ${n}`) })),
  modules: [
    {
      id: 'abc', tint: '#F25F5C', image: 'images/kiddora/modules/abc.webp', title: m('ABC', 'ABC'), emoji: '🔤', color: '#FFD166',
      // Designed activity page: big title, subtitle, white picture cards, "Back to Home" at the bottom.
      page: { title: m('ABC Modules', 'Modul ABC'), sub: m('Choose your preferred activity to learn the alphabet!', 'Pilih aktiviti kegemaran anda untuk belajar abjad!') },
      activities: [
        act('learn', m('Learn ABC', 'Belajar ABC'), '📚', 'kdLearnAbc', () => ({}), pic('abc-learn', '#008BFD')),
        act('match', m('Match the Letters', 'Padankan Huruf'), '🔗', 'letterMatch', B.matchLetters, pic('abc-match', '#B340FA')),
        act('find', m('Find the Letters', 'Cari Huruf'), '🔍', 'appleFind', B.findLetterTree, pic('abc-find', '#010F4D')),
        act('spell', m('Spell it Right', 'Eja dengan Betul'), '✏️', 'kdSpellItRight', () => ({}), pic('abc-spell', '#FB3137')),
        act('trace', m('ABC Tracing', 'Surih ABC'), '✍️', 'letterTrace', B.abcTracing, pic('abc-trace', '#01CDCB')),
        act('complete', m('Complete the ABC', 'Lengkapkan ABC'), '🧩', 'beePath', B.completeAbc, pic('abc-complete', '#FDC002')),
        act('train', m('Choo-Choo ABC', 'Choo-Choo ABC'), '🚂', 'kdChoo', () => ({}), pic('abc-train', '#0025EF')),
        act('sukukata', m('Bijak Suku Kata', 'Bijak Suku Kata'), '🅱️', 'kdSukuKata', () => ({}), pic('abc-sukukata', '#EE047D')),
      ],
    },
    {
      id: 'numbers', tint: '#FBB92F', image: 'images/kiddora/modules/numbers.webp', title: m('123', '123'), emoji: '🔢', color: '#8EECF5',
      // Same activity page and pictures as the original site's 123 menu (the owner's own Imgur pictures).
      page: { title: m('123 Module', 'Modul 123'), sub: m('Choose a fun number activity!', 'Pilih aktiviti nombor yang menyeronokkan!') },
      activities: [
        act('learn', m('Learn 123', 'Belajar 123'), '📚', 'kdLearn123', () => ({}), pic('n123-learn', '#FFC21A')),
        act('match', m('Match the Number', 'Suaikan Nombor'), '🔗', 'kdMatch123', () => ({}), pic('n123-match', '#2E7DF6')),
        act('count', m("Let's Count", 'Mari Mengira'), '🧮', 'kdCount123', () => ({}), pic('n123-count', '#F0412F')),
        act('find', m('Find the Number', 'Cari Nombor'), '🔍', 'kdFind123', () => ({}), pic('n123-find', '#7BC043')),
        act('trace', m('123 Tracing', 'Surih 123'), '✍️', 'letterTrace', () => ({ mode: 'num', letters: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'] }), pic('n123-trace', '#2E7DF6')),
        act('addup', m('Add Them Up', 'Tambah Semuanya'), '🧺', 'kdAddUp', () => ({}), pic('n123-addup', '#F0412F')),
        act('train', m('Choo Choo 123', 'Choo Choo 123'), '🚂', 'kdChoo', () => ({ mode: 'num' }), pic('n123-train', '#FFC21A')),
        act('subtract', m('Taking Away', 'Taking Away'), '➖', 'kdTakeAway', () => ({}), pic('n123-takeaway', '#7BC043')),
        act('add', m('Addition', 'Tambah'), '➕', 'kdColumn', () => ({ mode: 'addition' }), pic('n123-add', '#FFC21A')),
        act('minus', m('Subtraction', 'Tolak'), '➖', 'kdColumn', () => ({ mode: 'subtraction' }), pic('n123-subtract', '#2E7DF6')),
      ],
    },
    {
      id: 'animals', tint: '#6CBF3A', image: 'images/kiddora/modules/animals.webp', title: m('Animals', 'Haiwan'), emoji: '🐘', color: '#CAFFBF',
      page: { title: m('Animal Module 🦁', 'Modul Haiwan 🦁'), sub: m('Choose an activity to explore the animal kingdom!', 'Pilih aktiviti untuk meneroka dunia haiwan!') },
      activities: [
        act('learn', m('Learn Animal', 'Belajar Haiwan'), '📚', 'kdAnimals', () => ({ mode: 'learn' }), pic('animals-learn', '#7ed957')),
        act('match', m('Match the Animals', 'Padankan Haiwan'), '🔗', 'kdAnimals', () => ({ mode: 'match' }), pic('animals-match', '#c38fff')),
        act('find', m('Find the Animals', 'Cari Haiwan'), '🔍', 'kdAnimals', () => ({ mode: 'find' }), pic('animals-find', '#5ce1e6')),
        act('complete', m('Complete the Animal', 'Lengkapkan Haiwan'), '🧩', 'kdAnimals', () => ({ mode: 'complete' }), pic('animals-complete', '#ffde59')),
      ],
    },
    {
      id: 'colour', tint: '#4AA8F0', image: 'images/kiddora/modules/colour.webp', title: m('Colour', 'Warna'), emoji: '🌈', color: '#FFADAD',
      page: { title: m('Colour Module 🎨', 'Modul Warna 🎨'), sub: m('Choose a fun colour activity!', 'Pilih aktiviti warna yang menyeronokkan!') },
      activities: [
        act('socks', m('Pair the Socks', 'Padankan Stokin'), '🧦', 'kdColourSwap', () => ({ mode: 'socks' }), pic('colour-socks', '#77bdeb', 'jpeg')),
        act('crayon', m('Match the Crayon', 'Padankan Krayon'), '🖍️', 'kdColourCrayon', () => ({}), pic('colour-crayon', '#ffb6d7', 'jpeg')),
        act('learn', m('Learn Colour', 'Belajar Warna'), '📚', 'kdColour', () => ({ mode: 'learn' }), pic('colour-learn', '#ffde59', 'jpeg')),
        act('balloon', m('Pop the Balloon', 'Pecahkan Belon'), '🎈', 'kdColour', () => ({ mode: 'balloon' }), pic('colour-balloon', '#69c5ef', 'jpeg')),
        act('match', m('Match the Colour', 'Suaikan Warna'), '🔗', 'kdColourMatch', () => ({}), pic('colour-match', '#f2a8df', 'jpeg')),
        act('find', m('Find the Colour', 'Cari Warna'), '🔍', 'kdColour', () => ({ mode: 'find' }), pic('colour-find', '#7ed957', 'jpeg')),
        act('paint', m('Match the Paint', 'Suaikan Cat'), '🎨', 'kdColourSwap', () => ({ mode: 'paint' }), pic('colour-paint', '#dfa45c', 'jpeg')),
      ],
    },
    {
      id: 'body', tint: '#9B6BEA', image: 'images/kiddora/modules/body.webp', title: m('Body Parts', 'Anggota Badan'), emoji: '🧒', color: '#FFC6FF',
      page: { title: m('Body Part Module 🧒', 'Modul Anggota Badan 🧒'), sub: m('Choose a body part activity!', 'Pilih aktiviti anggota badan!') },
      activities: [
        act('learn', m('Learn the Body Part', 'Belajar Anggota Badan'), '📚', 'kdBody', () => ({ mode: 'learn' }), pic('body-learn', '#9B6BEA')),
        act('choose', m('Choose the Body Part', 'Pilih Anggota Badan'), '👆', 'kdBody', () => ({ mode: 'choose' }), pic('body-choose', '#9B6BEA')),
        act('match', m('Match the Body Part', 'Padankan Anggota Badan'), '🔗', 'kdBody', () => ({ mode: 'match' }), pic('body-match', '#9B6BEA')),
        act('label', m('Label the Body Part', 'Label Anggota Badan'), '🏷️', 'kdBody', () => ({ mode: 'label' }), pic('body-label', '#9B6BEA')),
      ],
    },
    {
      id: 'shapes', tint: '#F6B52C', image: 'images/kiddora/modules/shapes.webp', title: m('Shapes', 'Bentuk'), emoji: '🔺', color: '#BDB2FF',
      page: { title: m('Shape Module 🔷', 'Modul Bentuk 🔷'), sub: m('Choose a fun shape activity!', 'Pilih aktiviti bentuk yang menyeronokkan!') },
      activities: [
        act('learn', m('Learn the Shape', 'Belajar Bentuk'), '📚', 'kdShapes', () => ({ mode: 'learn' }), pic('shapes-learn', '#F6B52C')),
        act('match', m('Match the Shape', 'Suaikan Bentuk'), '🔗', 'kdShapes', () => ({ mode: 'match' }), pic('shapes-match', '#F6B52C')),
        act('draw', m('Draw the Shape', 'Lukis Bentuk'), '✍️', 'letterTrace', async (ctx) => (await import('../../games/kd/shapes.js')).traceConfig(ctx.lang), pic('shapes-draw', '#F6B52C')),
        act('matchme', m('Match Me', 'Suaikan Saya'), '🎯', 'kdShapes', () => ({ mode: 'matchme' }), pic('shapes-matchme', '#F6B52C')),
      ],
    },
    {
      id: 'transport', tint: '#3CC6E0', image: 'images/kiddora/modules/transport.webp', title: m('Transport', 'Pengangkutan'), emoji: '🚗', color: '#A0C4FF',
      page: { title: m('Transport Module 🚗', 'Modul Pengangkutan 🚗'), sub: m('Choose a fun transport activity!', 'Pilih aktiviti pengangkutan yang menyeronokkan!') },
      activities: [
        act('learn', m("Let's Learn Transport", 'Mari Belajar Pengangkutan'), '📚', 'kdTransport', () => ({ mode: 'learn' }), pic('transport-learn', '#3CC6E0')),
        act('sort', m('Sort the Transport', 'Asingkan Pengangkutan'), '🗂️', 'kdTransport', () => ({ mode: 'sort' }), pic('transport-sort', '#3CC6E0')),
        act('guess', m('Guess the Transport', 'Teka Pengangkutan'), '❓', 'kdTransport', () => ({ mode: 'guess' }), pic('transport-guess', '#3CC6E0')),
        act('match', m('Match the Transport', 'Padankan Kenderaan'), '🔗', 'kdTransport', () => ({ mode: 'match' }), pic('transport-match', '#3CC6E0')),
      ],
    },
    {
      id: 'food', tint: '#F06292', image: 'images/kiddora/modules/food.webp', title: m('Fruit & Vegetable', 'Buah & Sayur'), emoji: '🍎', color: '#FDFFB6',
      page: { title: m('Food Module 🍎🥕', 'Modul Makanan 🍎🥕'), sub: m('Choose a fun food activity!', 'Pilih aktiviti makanan yang menyeronokkan!') },
      activities: [
        act('fruit', m('Learn Fruit', 'Belajar Buah'), '📚', 'kdFood', () => ({ mode: 'fruit' }), pic('food-fruit', '#F06292')),
        act('vegetable', m('Learn Vegetable', 'Belajar Sayur'), '🥕', 'kdFood', () => ({ mode: 'vegetable' }), pic('food-vegetable', '#F06292')),
        act('sort', m('Fruit or Vegetable?', 'Buah atau Sayur?'), '🧺', 'kdFood', () => ({ mode: 'sort' }), pic('food-sort', '#F06292')),
      ],
    },
    {
      id: 'jobs', tint: '#4A8FE6', image: 'images/kiddora/modules/jobs.webp', title: m('Jobs & Professions', 'Pekerjaan'), emoji: '🧑‍🚒', color: '#FFD6A5',
      page: { title: m('Jobs & Profession 👩‍⚕️', 'Pekerjaan & Profesion 👩‍⚕️'), sub: m('Choose an activity!', 'Pilih aktiviti pekerjaan!') },
      activities: [
        act('learn', m('Jobs', 'Pekerjaan'), '📚', 'kdJobs', () => ({ mode: 'learn' }), pic('jobs-learn', '#4A8FE6')),
        act('choose', m('Choose the Correct Job', 'Pilih Pekerjaan Yang Betul'), '👆', 'kdJobs', () => ({ mode: 'choose' }), pic('jobs-choose', '#4A8FE6')),
        act('who', m('Who Am I?', 'Siapakah Saya?'), '❓', 'kdJobs', () => ({ mode: 'who' }), pic('jobs-who', '#4A8FE6')),
      ],
    },
    {
      id: 'colouring', tint: '#2D9CF0', image: 'images/kiddora/modules/colouring.webp', title: m('Colouring', 'Mewarna'), emoji: '🖍️', color: '#9BF6FF',
      activities: [act('book', m('Colouring', 'Mewarna'), '🎨', 'kdColouring', () => ({}))],
      direct: 'book',
    },
    // Coming soon (comingSoon: true): picture tile only, not playable yet.
    {
      id: 'space', tint: '#7B5CE0', image: 'images/kiddora/modules/space.webp', title: m('Space Adventure', 'Pengembaraan Angkasa'), emoji: '🚀', color: '#9B8CFF',
      activities: [act('adventure', m('Space Adventure', 'Pengembaraan Angkasa'), '🚀', 'kdSpace', () => ({}), pic('space-adventure', '#7B5CE0'))],
      direct: 'adventure',
    },
    {
      id: 'puzzle', tint: '#F7931E', image: 'images/kiddora/modules/puzzle.webp', title: m('Puzzle', 'Teka-teki'), emoji: '🧩', color: '#8CC8FF',
      activities: [act('play', m('Puzzle', 'Teka-teki'), '🧩', 'kdPuzzle', () => ({}), pic('puzzle', '#F7931E'))],
      direct: 'play',
    },
    {
      id: 'memory', tint: '#8E5CF0', image: 'images/kiddora/modules/memory.webp', title: m('Memory Game', 'Cari Pasangan'), emoji: '🃏', color: '#D9C6FF',
      activities: [act('play', m('Memory Game', 'Cari Pasangan'), '🃏', 'kdMemory', (ctx) => ({ age: ctx.profile?.level }), pic('memory', '#8E5CF0'))],
      direct: 'play',
    },
    {
      id: 'emergency', tint: '#2BB3A3', image: 'images/kiddora/modules/emergency.webp', title: m('Emergency Hero', 'Wira Kecemasan'), emoji: '🚑', color: '#7ED6C4',
      activities: [act('play', m('Emergency Hero', 'Wira Kecemasan'), '🚑', 'kdEmergency', () => ({}), pic('emergency-hero', '#2BB3A3'))],
      direct: 'play',
    },
    {
      id: 'money', tint: '#F2705D', image: 'images/kiddora/modules/money.webp', title: m('Money', 'Duit'), emoji: '💰', color: '#FFE08A',
      activities: [act('explorer', m('Little Money Explorer', 'Little Money Explorer'), '💰', 'kdMoney', () => ({}), pic('money-explorer', '#F2705D'))],
      direct: 'explorer',
    },
  ],
};
