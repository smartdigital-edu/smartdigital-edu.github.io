/**
 * Kiddy Reads app: the 50 read-along storybooks on their own (also linked from Kiddora's home).
 * Same Firebase project and allowlist as Kiddora and Grammar Hub, so the same account works.
 * No learner profiles or scores: after login the library opens straight away (`start`).
 */
import './kiddyreads.css';

export default {
  id: 'kiddyreads',
  name: 'Kiddy Reads',
  heroEmoji: '📖',
  logo: 'images/kiddora/activities/kiddy-reads.webp',
  readsLogin: true,
  start: '/play/reads/books',
  levels: [],
  avatars: [],
  modules: [
    {
      id: 'reads', title: 'Kiddy Reads', emoji: '📖', color: '#FFE9B5', direct: 'books',
      activities: [{ id: 'books', title: 'KiddyReads', emoji: '📖', engine: 'storybooks', build: () => ({}) }],
    },
  ],
};
