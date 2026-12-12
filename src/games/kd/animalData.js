/**
 * Animal list from the original Kiddora site (animalMasterDatabase): same names, order and categories.
 * Each animal shows the original site's photo (see the loop below); the emoji is the fallback.
 */
const A = (bm, en, emoji, cat, pic = true) => ({ bm, en, emoji, cat, pic });
const NONE = '🐾';

export const animals = [
  // 1. Haiwan Ladang
  A('Lembu', 'Cow', '🐄', 'Haiwan Ladang'), A('Kambing', 'Goat', '🐐', 'Haiwan Ladang'), A('Biri-biri', 'Sheep', '🐑', 'Haiwan Ladang'),
  A('Kuda', 'Horse', '🐎', 'Haiwan Ladang'), A('Ayam', 'Chicken', '🐔', 'Haiwan Ladang'), A('Itik', 'Duck', '🦆', 'Haiwan Ladang'),
  A('Angsa', 'Goose', '🪿', 'Haiwan Ladang'), A('Arnab', 'Rabbit', '🐇', 'Haiwan Ladang'), A('Babi', 'Pig', '🐖', 'Haiwan Ladang'),
  A('Kerbau', 'Buffalo', '🐃', 'Haiwan Ladang'), A('Keldai', 'Donkey', '🫏', 'Haiwan Ladang'), A('Ayam belanda', 'Turkey', '🦃', 'Haiwan Ladang'),
  A('Alpaka', 'Alpaca', '🦙', 'Haiwan Ladang'),
  // 2. Haiwan Liar
  A('Singa', 'Lion', '🦁', 'Haiwan Liar'), A('Harimau', 'Tiger', '🐅', 'Haiwan Liar'), A('Gajah', 'Elephant', '🐘', 'Haiwan Liar'),
  A('Zirafah', 'Giraffe', '🦒', 'Haiwan Liar'), A('Badak sumbu', 'Rhinoceros', '🦏', 'Haiwan Liar'), A('Kuda belang', 'Zebra', '🦓', 'Haiwan Liar'),
  A('Beruang', 'Bear', '🐻', 'Haiwan Liar'), A('Serigala', 'Wolf', '🐺', 'Haiwan Liar'), A('Musang', 'Fox', '🦊', 'Haiwan Liar'),
  A('Rusa', 'Deer', '🦌', 'Haiwan Liar'), A('Kanggaru', 'Kangaroo', '🦘', 'Haiwan Liar'), A('Panda', 'Panda', '🐼', 'Haiwan Liar'),
  A('Koala', 'Koala', '🐨', 'Haiwan Liar'), A('Gorila', 'Gorilla', '🦍', 'Haiwan Liar'), A('Cheetah', 'Cheetah', '🐆', 'Haiwan Liar'),
  A('Leopard', 'Leopard', '🐆', 'Haiwan Liar'), A('Hyena', 'Hyena', NONE, 'Haiwan Liar', false), A('Unta', 'Camel', '🐫', 'Haiwan Liar'),
  A('Yak', 'Yak', '🐃', 'Haiwan Liar'),
  // 3. Haiwan Hutan
  A('Monyet', 'Monkey', '🐒', 'Haiwan Hutan'), A('Orang utan', 'Orangutan', '🦧', 'Haiwan Hutan'), A('Cimpanzi', 'Chimpanzee', '🐵', 'Haiwan Hutan'),
  A('Jaguar', 'Jaguar', '🐆', 'Haiwan Hutan'), A('Sloth', 'Sloth', '🦥', 'Haiwan Hutan'), A('Tapir', 'Tapir', NONE, 'Haiwan Hutan', false),
  A('Lemur', 'Lemur', NONE, 'Haiwan Hutan', false), A('Panda merah', 'Red Panda', NONE, 'Haiwan Hutan', false), A('Tupai', 'Squirrel', '🐿️', 'Haiwan Hutan'),
  A('Landak', 'Porcupine', '🦔', 'Haiwan Hutan'), A('Kelawar', 'Bat', '🦇', 'Haiwan Hutan'),
  // 4. Haiwan Laut & Air
  A('Ikan', 'Fish', '🐟', 'Haiwan Laut & Air'), A('Jerung', 'Shark', '🦈', 'Haiwan Laut & Air'), A('Ikan paus', 'Whale', '🐋', 'Haiwan Laut & Air'),
  A('Lumba-lumba', 'Dolphin', '🐬', 'Haiwan Laut & Air'), A('Sotong', 'Squid', '🦑', 'Haiwan Laut & Air'), A('Kurita', 'Octopus', '🐙', 'Haiwan Laut & Air'),
  A('Ketam', 'Crab', '🦀', 'Haiwan Laut & Air'), A('Udang', 'Shrimp', '🦐', 'Haiwan Laut & Air'), A('Lobster', 'Lobster', '🦞', 'Haiwan Laut & Air'),
  A('Obor-obor', 'Jellyfish', '🪼', 'Haiwan Laut & Air'), A('Tapak sulaiman', 'Starfish', NONE, 'Haiwan Laut & Air', false),
  A('Kuda laut', 'Seahorse', NONE, 'Haiwan Laut & Air', false), A('Pari', 'Stingray', NONE, 'Haiwan Laut & Air', false),
  A('Belut', 'Eel', NONE, 'Haiwan Laut & Air', false), A('Kerang', 'Clam', '🐚', 'Haiwan Laut & Air'), A('Tiram', 'Oyster', '🦪', 'Haiwan Laut & Air'),
  A('Anjing laut', 'Seal', '🦭', 'Haiwan Laut & Air'), A('Walrus', 'Walrus', '🦭', 'Haiwan Laut & Air'), A('Penguin', 'Penguin', '🐧', 'Haiwan Laut & Air'),
  // 5. Reptilia
  A('Ular', 'Snake', '🐍', 'Reptilia'), A('Buaya', 'Crocodile', '🐊', 'Reptilia'), A('Cicak', 'Lizard', '🦎', 'Reptilia'),
  A('Iguana', 'Iguana', '🦎', 'Reptilia'), A('Kura-kura', 'Tortoise', '🐢', 'Reptilia'), A('Penyu', 'Turtle', '🐢', 'Reptilia'),
  A('Komodo', 'Komodo Dragon', '🦎', 'Reptilia'),
  // 6. Serangga
  A('Semut', 'Ant', '🐜', 'Serangga'), A('Lebah', 'Bee', '🐝', 'Serangga'), A('Rama-rama', 'Butterfly', '🦋', 'Serangga'),
  A('Kupu-kupu malam', 'Moth', '🦋', 'Serangga'), A('Belalang', 'Grasshopper', '🦗', 'Serangga'), A('Jangkrik', 'Cricket', '🦗', 'Serangga'),
  A('Pepatung', 'Dragonfly', NONE, 'Serangga', false), A('Nyamuk', 'Mosquito', '🦟', 'Serangga'), A('Lalat', 'Fly', '🪰', 'Serangga'),
  A('Lipas', 'Cockroach', '🪳', 'Serangga'), A('Kumbang', 'Beetle', '🪲', 'Serangga'), A('Kumbang kura-kura', 'Ladybug', '🐞', 'Serangga'),
  A('Ulat', 'Caterpillar', '🐛', 'Serangga'), A('Labah-labah', 'Spider', '🕷️', 'Serangga'), A('Kala jengking', 'Scorpion', '🦂', 'Serangga'),
  A('Cacing', 'Worm', '🪱', 'Serangga'), A('Anai-anai', 'Termite', '🐜', 'Serangga'),
  // 7. Burung
  A('Burung helang', 'Eagle', '🦅', 'Burung'), A('Burung hantu', 'Owl', '🦉', 'Burung'), A('Burung kakak tua', 'Parrot', '🦜', 'Burung'),
  A('Burung merpati', 'Pigeon', '🕊️', 'Burung'), A('Burung gagak', 'Crow', '🐦‍⬛', 'Burung'), A('Burung pipit', 'Sparrow', '🐦', 'Burung'),
  A('Burung flamingo', 'Flamingo', '🦩', 'Burung'), A('Burung merak', 'Peacock', '🦚', 'Burung'), A('Burung unta', 'Ostrich', NONE, 'Burung', false),
  A('Burung kenari', 'Canary', '🐤', 'Burung'), A('Burung bangau', 'Stork', NONE, 'Burung', false),
  // 8. Amfibia
  A('Katak', 'Frog', '🐸', 'Amfibia'),
  // 9. Haiwan Peliharaan
  A('Kucing', 'Cat', '🐈', 'Haiwan Peliharaan'), A('Anjing', 'Dog', '🐕', 'Haiwan Peliharaan'), A('Hamster', 'Hamster', '🐹', 'Haiwan Peliharaan'),
  A('Ikan emas', 'Goldfish', '🐠', 'Haiwan Peliharaan'), A('Guinea pig', 'Guinea Pig', '🐹', 'Haiwan Peliharaan'), A('Ferret', 'Ferret', NONE, 'Haiwan Peliharaan', false),
  // 10. Haiwan Unik / Menarik
  ...[['Platipus', 'Platypus'], ['Tenggiling', 'Pangolin'], ['Anteater', 'Anteater'], ['Meerkat', 'Meerkat'], ['Narwhal', 'Narwhal'],
    ['Capybara', 'Capybara'], ['Wombat', 'Wombat'], ['Echidna', 'Echidna'], ['Armadillo', 'Armadillo'], ['Aye-aye', 'Aye-aye']]
    .map(([bm, en]) => A(bm, en, NONE, 'Haiwan Unik / Menarik', false)),
];

// The original site's own photo for each animal (copied into the app at the owner's request).
// Orangutan had no photo on the old site (it pointed at the wooden-plank picture), so it keeps its emoji.
for (const a of animals) {
  const slug = a.en.toLowerCase().replace(/ /g, '-');
  a.img = slug === 'orangutan' ? null : `images/kiddora/kd/animals/photos/${slug}.webp`;
  a.pic = Boolean(a.img) || a.emoji !== NONE;
}

export const categories = [
  { id: 'Haiwan Ladang', ms: '🐮 Haiwan Ladang', en: '🐮 Farm Animals' },
  { id: 'Haiwan Liar', ms: '🦁 Haiwan Liar', en: '🦁 Wild Animals' },
  { id: 'Haiwan Hutan', ms: '🐒 Haiwan Hutan', en: '🐒 Jungle Animals' },
  { id: 'Haiwan Laut & Air', ms: '🐠 Haiwan Laut & Air', en: '🐠 Sea & Water Animals' },
  { id: 'Reptilia', ms: '🐊 Reptilia', en: '🐊 Reptiles' },
  { id: 'Serangga', ms: '🦋 Serangga', en: '🦋 Insects' },
  { id: 'Burung', ms: '🦅 Burung', en: '🦅 Birds' },
  { id: 'Amfibia', ms: '🐸 Amfibia', en: '🐸 Amphibians' },
  { id: 'Haiwan Peliharaan', ms: '🐕 Haiwan Peliharaan', en: '🐕 Pets' },
  { id: 'Haiwan Unik / Menarik', ms: 'Haiwan Unik', en: 'Unique Animals' },
];

/** Complete the Animal: the owner's own pictures (from the original site's Imgur), same 25 animals. */
export const completePool = [
  ['elephant', 'Gajah', 'Elephant'], ['lion', 'Singa', 'Lion'], ['crocodile', 'Buaya', 'Crocodile'], ['deer', 'Rusa', 'Deer'],
  ['duck', 'Itik', 'Duck'], ['wolf', 'Serigala', 'Wolf'], ['fox', 'Musang', 'Fox'], ['chicken', 'Ayam', 'Chicken'],
  ['cat', 'Kucing', 'Cat'], ['rabbit', 'Arnab', 'Rabbit'], ['alpaca', 'Alpaka', 'Alpaca'], ['turkey', 'Kalkun', 'Turkey'],
  ['donkey', 'Keldai', 'Donkey'], ['horse', 'Kuda', 'Horse'], ['cow', 'Lembu', 'Cow'], ['zebra', 'Kuda belang', 'Zebra'],
  ['sheep', 'Biri-biri', 'Sheep'], ['goat', 'Kambing', 'Goat'], ['hippopotamus', 'Badak air', 'Hippopotamus'],
  ['rhinoceros', 'Badak sumbu', 'Rhinoceros'], ['giraffe', 'Zirafah', 'Giraffe'], ['tiger', 'Harimau', 'Tiger'],
  ['panda', 'Panda', 'Panda'], ['kangaroo', 'Kanggaru', 'Kangaroo'], ['gorilla', 'Gorila', 'Gorilla'],
].map(([file, bm, en]) => ({ src: `images/kiddora/kd/animals/${file}.webp`, bm, en }));

/** Pick `n` picture animals, no two sharing an emoji (so every choice looks different). */
export function distinctPics(pool, n, exclude = []) {
  const look = (a) => a.img || a.emoji;
  const used = new Set(exclude.map(look));
  const out = [];
  for (const a of pool) {
    if (out.length >= n) break;
    if (!a.pic || used.has(look(a))) continue;
    used.add(look(a));
    out.push(a);
  }
  return out;
}
