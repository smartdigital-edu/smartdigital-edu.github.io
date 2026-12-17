/**
 * Static per-app metadata used at build time (vite.config.js) to fill
 * index.html placeholders, and at runtime for branding.
 */
export const APPS = {
  kiddora: {
    id: 'kiddora',
    name: 'Kiddora',
    title: 'Kiddora – Learn & Play (English / Bahasa Melayu)',
    description: 'Bilingual early-learning games for kids aged 3–6: ABC, 123, colours, shapes, animals and more.',
    theme: '#FF7A59',
    bg: '#0F2A5C',
    lang: 'en',
  },
  kiddyreads: {
    id: 'kiddyreads',
    name: 'Kiddy Reads',
    title: 'Kiddy Reads – Little stories. Big adventures.',
    description: '50 read-along storybooks for young children, with narration and tap-to-hear words.',
    theme: '#287C71',
    bg: '#FFF9EB',
    lang: 'en',
  },
  bijakmath: {
    id: 'bijakmath',
    // Served at /mindamath/ since it was renamed Minda Math; /bijakmath/ forwards there.
    path: 'mindamath',
    oldPath: 'bijakmath',
    name: 'Minda Math',
    title: 'Minda Math - Sekolah Rendah KSSR',
    description: 'Latihan Matematik KSSR Tahun 1–6: 67 topik, 1,655 soalan dalam Bahasa Melayu dan English.',
    theme: '#1D5FD1',
    bg: '#E8F4FF',
    lang: 'ms',
  },
  grammarhub: {
    id: 'grammarhub',
    name: 'Grammar Hub',
    title: 'Grammar Hub – KSSR English Grammar & Spelling',
    description: 'English grammar and spelling practice for Malaysian primary pupils (KSSR Year 1–6).',
    theme: '#0B63CE',
    bg: '#F3F7FD',
    lang: 'en',
  },
};
