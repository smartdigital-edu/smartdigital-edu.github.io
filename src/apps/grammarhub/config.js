/**
 * Grammar Hub app config – a 1:1 copy of the original Grammar Hub site: the same 13 topics,
 * lessons, questions, spelling pictures and sentences (src/games/gh/data.json), played by
 * the `ghTopic` engine (Lesson Time → question count → quiz → results). `classic` gives the
 * app the original look: photo background, dark side menu with the bouncing logo, white card.
 */
import '@fontsource/quicksand/400.css';
import '@fontsource/quicksand/700.css';
import '@fontsource/fredoka-one/400.css';
import './classic.css';

// [module id (kept from earlier versions, so saved scores still match), old site key, home button label]
const TOPICS = [
  ['nouns', 'nouns', 'Nouns 🍎'],
  ['pronouns', 'pronouns', 'Pronouns 👦👧'],
  ['verbs', 'verbs', 'Verbs 🏃‍♂️'],
  ['adjectives', 'adjectives', 'Adjectives 🎨'],
  ['prepositions', 'prepositions', 'Prepositions 📦'],
  ['conjunctions', 'conjunctions', 'Conjunctions 🔗'],
  ['articles', 'articles', 'Articles (A, An, The) 🔤'],
  ['simple-present', 'presentTense', 'Simple Present ⏰'],
  ['simple-past', 'pastTense', 'Simple Past ⌛'],
  ['singular-plural', 'singularPlural', 'Singular & Plural 👥'],
  ['demonstratives', 'demonstratives', 'This, That, These, Those 👉'],
  ['spelling', 'spelling', 'Spelling ✍️'],
  ['build-sentence', 'buildSentence', 'Build Sentence 🧩'],
];

export default {
  id: 'grammarhub',
  name: 'Grammar Hub',
  bilingual: false,
  kids: false,
  heroEmoji: '📘',
  avatars: ['🧑‍🎓', '👦', '👧', '🧒', '🦉', '🐯', '🐼', '🚀', '⚽', '🎨', '📚', '🌟'],
  levels: [1, 2, 3, 4, 5, 6].map((n) => ({ value: n, label: `Year ${n}` })),
  classic: {
    logo: 'images/grammarhub/logo.webp',
    background: 'images/grammarhub/background.webp',
    subtitle: 'English KSSR Primary',
    links: [
      ['📖', 'Little Readers Hub', 'https://bijakdigital21-lang.github.io/Little-Readers-Hub/', '#9B59B6'],
    ],
  },
  modules: TOPICS.map(([id, key, label]) => ({
    id, title: label, emoji: '', color: '#5CE1E6',
    direct: 'lesson',
    activities: [{ id: 'lesson', title: label.replace(/\s*\S+$/u, ''), emoji: '', engine: 'ghTopic', build: () => ({ topic: key }) }],
  })),
};
