/**
 * Stroke order for tracing A–Z and a–z, as SVG paths (one string per stroke, in writing order).
 *
 * Coordinates: x is centred on 0 (the paper spans -50…50); y follows the writing lines:
 *   0 = top line (capitals and tall letters), 50 = dashed middle line (x-height),
 *   100 = baseline (red line), 130 = descender line (g, j, p, q, y).
 * A stroke shorter than a few units (the dot on i and j) is a "tap" stroke.
 */

// Shared shapes for round lowercase letters: a bowl centred on (0, 75), 22 wide and 25 high each way.
const BOWL_C = 'M19 62.5 A22 25 0 1 0 19 87.5'; // like a "c": from 2 o'clock, round the left, to 4 o'clock
const BOWL_O = 'M0 50 A22 25 0 0 0 0 100 A22 25 0 0 0 0 50'; // full circle, anticlockwise from the top
const BOWL_R = (x) => `M${x} 75 A22 25 0 1 1 ${x + 44} 75 A22 25 0 1 1 ${x} 75`; // circle to the right of a stem

export const UPPER = {
  A: ['M0 0 L-34 100', 'M0 0 L34 100', 'M-22 65 L22 65'],
  B: ['M-25 0 L-25 100', 'M-25 0 L5 0 C30 0 30 50 5 50 L-25 50', 'M-25 50 L9 50 C36 50 36 100 9 100 L-25 100'],
  C: ['M24.6 14.6 A32 50 0 1 0 24.6 85.4'],
  D: ['M-26 0 L-26 100', 'M-26 0 L-6 0 C40 0 40 100 -6 100 L-26 100'],
  E: ['M-22 0 L-22 100', 'M-22 0 L24 0', 'M-22 50 L18 50', 'M-22 100 L24 100'],
  F: ['M-20 0 L-20 100', 'M-20 0 L24 0', 'M-20 50 L16 50'],
  G: ['M24.6 14.6 A32 50 0 1 0 33 58', 'M33 58 L8 58'],
  H: ['M-27 0 L-27 100', 'M27 0 L27 100', 'M-27 50 L27 50'],
  I: ['M0 0 L0 100', 'M-18 0 L18 0', 'M-18 100 L18 100'],
  J: ['M14 0 L14 70 C14 106 -26 106 -26 74', 'M-6 0 L32 0'],
  K: ['M-24 0 L-24 100', 'M26 0 L-24 58', 'M-10 44 L28 100'],
  L: ['M-20 0 L-20 100 L24 100'],
  M: ['M-32 0 L-32 100', 'M-32 0 L0 70 L32 0', 'M32 0 L32 100'],
  N: ['M-26 0 L-26 100', 'M-26 0 L26 100', 'M26 100 L26 0'],
  O: ['M0 0 A32 50 0 0 0 0 100 A32 50 0 0 0 0 0'],
  P: ['M-24 0 L-24 100', 'M-24 0 L4 0 C32 0 32 54 4 54 L-24 54'],
  Q: ['M0 0 A32 50 0 0 0 0 100 A32 50 0 0 0 0 0', 'M8 70 L32 104'],
  R: ['M-24 0 L-24 100', 'M-24 0 L4 0 C32 0 32 54 4 54 L-24 54', 'M-2 54 L28 100'],
  S: ['M26 14 C14 -4 -28 -2 -28 24 C-28 50 28 46 28 74 C28 104 -16 106 -28 86'],
  T: ['M-28 0 L28 0', 'M0 0 L0 100'],
  U: ['M-26 0 L-26 66 C-26 108 26 108 26 66 L26 0'],
  V: ['M-30 0 L0 100', 'M0 100 L30 0'],
  W: ['M-38 0 L-19 100 L0 30 L19 100 L38 0'],
  X: ['M-28 0 L28 100', 'M28 0 L-28 100'],
  Y: ['M-28 0 L0 50', 'M28 0 L0 50 L0 100'],
  Z: ['M-26 0 L26 0 L-26 100 L26 100'],
};

export const LOWER = {
  a: [BOWL_C, 'M22 50 L22 100'],
  b: ['M-22 0 L-22 100', BOWL_R(-22)],
  c: [BOWL_C],
  d: [BOWL_C, 'M22 0 L22 100'],
  e: ['M-21 75 L21 75 A21 25 0 0 0 -21 75 A21 25 0 0 0 16 91'],
  f: ['M18 6 C10 -4 -6 0 -6 18 L-6 100', 'M-20 50 L14 50'],
  g: [BOWL_C, 'M22 50 L22 116 C22 140 -14 140 -20 122'],
  h: ['M-22 0 L-22 100', 'M-22 72 C-20 48 22 46 22 72 L22 100'],
  i: ['M0 50 L0 100', 'M0 27 L0 29'],
  j: ['M8 50 L8 116 C8 140 -20 140 -24 122', 'M8 27 L8 29'],
  k: ['M-18 0 L-18 100', 'M20 52 L-18 80', 'M-6 72 L22 100'],
  l: ['M0 0 L0 100'],
  m: ['M-34 50 L-34 100', 'M-34 68 C-32 46 0 46 0 68 L0 100', 'M0 68 C2 46 34 46 34 68 L34 100'],
  n: ['M-20 50 L-20 100', 'M-20 70 C-18 46 20 46 20 70 L20 100'],
  o: [BOWL_O],
  p: ['M-22 50 L-22 130', BOWL_R(-22)],
  q: [BOWL_C, 'M22 50 L22 130'],
  r: ['M-14 50 L-14 100', 'M-14 72 C-10 50 10 46 22 54'],
  s: ['M18 56 C10 46 -20 46 -20 62 C-20 78 20 72 20 88 C20 104 -12 104 -20 94'],
  t: ['M-2 14 L-2 90 C-2 102 12 102 18 95', 'M-18 50 L16 50'],
  u: ['M-20 50 L-20 82 C-20 106 20 106 20 82', 'M20 50 L20 100'],
  v: ['M-22 50 L0 100 L22 50'],
  w: ['M-34 50 L-17 100 L0 62 L17 100 L34 50'],
  x: ['M-20 50 L20 100', 'M20 50 L-20 100'],
  y: ['M-22 50 L0 100', 'M22 50 L-12 130'],
  z: ['M-20 50 L20 50 L-20 100 L20 100'],
};

/** Strokes for one letter (upper- or lowercase), or null if unknown. */
export const strokesFor = (letter) => UPPER[letter] || LOWER[letter] || null;
