import { describe, it, expect, vi } from 'vitest';

vi.mock('../../src/core/ui.js', () => ({}));
vi.mock('../../src/core/shell.js', () => ({}));
vi.mock('../../src/core/router.js', () => ({}));
vi.mock('../../src/core/session.js', () => ({ session: {} }));
vi.mock('../../src/core/i18n/index.js', () => ({}));

const { withComparison } = await import('../../src/core/screens/history.js');

describe('scores comparison', () => {
  const r = (module, activity, score, timestamp) => ({ module, activity, score, timestamp });
  it('compares each quiz with the previous try of the same activity, newest first', () => {
    const out = withComparison([
      r('abc', 'match', 60, 1), r('abc', 'match', 80, 3), r('num', 'add', 50, 2), r('abc', 'match', 80, 4),
    ]);
    expect(out.map((x) => [x.timestamp, x.prev, x.diff])).toEqual([
      [4, 80, 0], // same as last time
      [3, 60, 20], // better
      [2, null, null], // first try of that activity
      [1, null, null],
    ]);
  });
});
