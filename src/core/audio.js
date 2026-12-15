/**
 * Audio: speech (Web Speech API), optional pre-recorded MP3s and
 * synthesised feedback sounds (Web Audio, so no sound files are required).
 */
import { store } from './storage.js';
import { speechLang, getLang } from './i18n/index.js';
import { loadMalayVoice, clipsFor } from './malayVoice.js';

// Kiddora's recorded Malay voice from the original site (only Kiddora ships the files).
// Only Kiddora ships the recorded Malay voice (the other apps would just get a 404).
if (typeof fetch === 'function' && typeof document !== 'undefined' && (typeof __APP__ === 'undefined' || __APP__ === 'kiddora')) loadMalayVoice();

let enabled = store.get('sound', true);
let ctx;
const listeners = new Set();

export const isSoundOn = () => enabled;

/*
 * One shared <audio> element for recorded clips. Browsers only allow sound after the
 * person has tapped the page; Safari/iOS also remember that per element. So on the
 * first tap we "unlock" this element with a silent clip, and every later clip reuses it.
 */
const SILENT = 'data:audio/wav;base64,UklGRjQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YRAAAAAAAAAAAAAAAAAAAAAAAAAA';
let player = null;
const getPlayer = () => (player ||= (typeof Audio === 'function' ? new Audio() : null));
const GESTURES = ['pointerdown', 'touchend', 'keydown'];
function unlockOnFirstTap() {
  const p = getPlayer();
  if (p && !currentAudio) { p.src = SILENT; p.play().catch(() => {}); }
  if (ctx?.state === 'suspended') ctx.resume();
  GESTURES.forEach((g) => window.removeEventListener(g, unlockOnFirstTap, true));
}
if (typeof window !== 'undefined') GESTURES.forEach((g) => window.addEventListener(g, unlockOnFirstTap, true));

/** Run `fn` once, on the person's next tap or key press anywhere on the page. */
export function onNextTap(fn) {
  const run = () => { GESTURES.forEach((g) => window.removeEventListener(g, run, true)); fn(); };
  GESTURES.forEach((g) => window.addEventListener(g, run, true));
  return () => GESTURES.forEach((g) => window.removeEventListener(g, run, true));
}
export function setSound(on) {
  enabled = !!on;
  store.set('sound', enabled);
  if (!enabled) stopSpeaking();
  listeners.forEach((fn) => fn(enabled));
}
export const onSoundChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

/* ---------------- speech ---------------- */
let voices = [];
function loadVoices() {
  if (!('speechSynthesis' in window)) return;
  voices = window.speechSynthesis.getVoices();
}
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  loadVoices();
  window.speechSynthesis.onvoiceschanged = loadVoices;
}

/*
 * Kiddora's English voice: a bright girl voice, matching the recorded girl in
 * Little Money Explorer (her voice sits around 295 Hz; the device girl voices
 * sit near 180-210 Hz, so they are raised). Device voices are tried by name,
 * best first; male voices are never picked when a female one exists.
 */
let girlEnglish = false;
export const useGirlEnglishVoice = (on = true) => { girlEnglish = on; };
const GIRL_EN = [
  'Samantha', 'Google US English', 'Google UK English Female', 'Microsoft Aria', 'Microsoft Jenny',
  'Microsoft Zira', 'Microsoft Libby', 'Microsoft Sonia', 'Microsoft Natasha', 'Microsoft Clara',
  'Microsoft Emma', 'Microsoft Ava', 'Microsoft Michelle', 'Microsoft Hazel', 'Microsoft Susan',
  'Karen', 'Tessa', 'Moira', 'Serena', 'Victoria', 'Allison', 'Ava', 'Susan', 'Zoe', 'Nicky', 'Fiona', 'Veena',
];
const MALE = /\b(male|daniel|alex|fred|arthur|aaron|gordon|rishi|david|mark|guy|ryan|george|james|oliver|tom|reed|eddy|rocko|grandpa|ralph|albert|junior|bruce|lee|evan|nathan|oskar|brian|christopher|eric|roger|steffan|william|thomas|liam|andrew)\b/i;
function girlVoice() {
  const en = voices.filter((v) => v.lang?.toLowerCase().startsWith('en'));
  for (const name of GIRL_EN) {
    const hit = en.find((v) => v.name.startsWith(name) && !MALE.test(v.name));
    if (hit) return hit;
  }
  return en.find((v) => /female|woman|girl/i.test(v.name)) || en.find((v) => !MALE.test(v.name)) || null;
}

function pickVoice(lang) {
  const base = lang.slice(0, 2);
  if (girlEnglish && base === 'en') { const g = girlVoice(); if (g) return g; }
  return voices.find((v) => v.lang === lang)
    || voices.find((v) => v.lang?.startsWith(base))
    // Indonesian voices pronounce Malay text reasonably when no ms voice exists.
    || (base === 'ms' ? voices.find((v) => v.lang?.startsWith('id')) : null)
    || null;
}

/*
 * Speech queue. Chrome (macOS especially) jams – reports speaking=true but
 * stays silent – if cancel() hits an utterance that is still starting up, and
 * often drops a speak() issued right after cancel(). So:
 *  - never cancel an utterance before its 'start' event; a newer request waits
 *    for that start (usually < 0.5 s) and then replaces it
 *  - wait 150 ms after a cancel before speaking again
 *  - speak synchronously when nothing is playing (iOS needs the tap's call stack)
 *  - keep a reference to the utterance (Chrome can garbage-collect it mid-speech)
 */
let cur = null;      // { u, started, done, resolve, killOnStart }
let queued = null;   // newest waiting request { text, lang, rate, resolve }
let lastCancelAt = 0;
let pumpTimer = null;

function cancelCurrent() {
  if (!cur) return;
  const c = cur;
  cur = null;
  if (!c.done) { c.done = true; c.resolve(); }
  // Record the time BEFORE cancel(): it can fire onerror synchronously, re-entering pump().
  if (c.started) { lastCancelAt = Date.now(); window.speechSynthesis.cancel(); }
  else c.killOnStart = true; // cancel the moment it starts, never before
}

export function stopSpeaking() {
  if (queued) { queued.resolve(); queued = null; }
  clearTimeout(pumpTimer);
  if ('speechSynthesis' in window) cancelCurrent();
  if (currentAudio) { currentAudio.pause(); currentAudio = null; }
}

let currentAudio = null;

/**
 * Speak text aloud. If `audioSrc` is given (e.g. "audio/apple.mp3" in /public),
 * the MP3 is played instead and speech is used only if the file fails.
 * Resolves when finished, replaced, or immediately if sound is off; resolves
 * 'blocked' when the browser refused to play the clip because nobody has tapped the page yet.
 */
export function speak(text, { lang = getLang(), audioSrc, rate = 0.85, pitch = 1.05, onStart } = {}) {
  if (!enabled || !text) return Promise.resolve();
  if (currentAudio) { currentAudio.pause(); currentAudio = null; }
  // BM with no file given: the recorded voice, phrase by phrase, when every word has a recording.
  const files = audioSrc ? [audioSrc] : (lang === 'ms' ? clipsFor(text) : null);
  if (files) {
    stopSpeaking();
    return new Promise((resolve) => {
      const a = getPlayer();
      if (!a) { tts(text, lang, rate, pitch, onStart).then(resolve); return; }
      currentAudio = a;
      let i = 0;
      a.onended = () => {
        if (currentAudio !== a) return resolve();
        if (++i < files.length) { a.src = files[i]; a.play().catch(() => { currentAudio = null; resolve(); }); return; }
        currentAudio = null; resolve();
      };
      a.onplaying = () => { a.onplaying = null; onStart?.('audio'); };
      a.onerror = () => { a.onerror = null; currentAudio = null; tts(text, lang, rate, pitch, onStart).then(resolve); };
      a.src = files[0];
      a.play().catch((e) => {
        if (currentAudio !== a) return resolve(); // replaced meanwhile
        currentAudio = null;
        a.onerror = null;
        if (e?.name === 'NotAllowedError') resolve('blocked'); // device voice would be refused too
        else tts(text, lang, rate, pitch, onStart).then(resolve);
      });
    });
  }
  return tts(text, lang, rate, pitch, onStart);
}

function tts(text, lang, rate, pitch, onStart) {
  return new Promise((resolve) => {
    if (!('speechSynthesis' in window)) return resolve();
    if (queued) queued.resolve(); // superseded before it even started
    queued = { text, lang, rate, pitch, onStart, resolve };
    pump();
  });
}

function pump() {
  clearTimeout(pumpTimer);
  if (!queued) return;
  const s = window.speechSynthesis;
  if (cur && !cur.done && !cur.started) return; // wait for its start (see above)
  if (cur) cancelCurrent();
  const wait = 150 - (Date.now() - lastCancelAt);
  if (wait > 0) { pumpTimer = setTimeout(pump, wait); return; }
  // Nothing of ours is playing, yet the browser still says it is busy: its speech queue is
  // stuck (Chrome on a Mac does this after a while; then every word stays silent until reload).
  // Clear it first.
  if (!cur && (s.speaking || s.pending)) { lastCancelAt = Date.now(); s.cancel(); pumpTimer = setTimeout(pump, 150); return; }

  const { text, lang, rate, pitch, onStart, resolve, retried } = queued;
  queued = null;
  if (!voices.length) loadVoices();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = speechLang(lang);
  const v = pickVoice(u.lang);
  if (v) u.voice = v;
  u.rate = rate;
  u.pitch = pitch ?? 1.05;
  // Girl voice: raise the pitch to the Money girl's bright tone (never lower a deliberately high pitch).
  if (girlEnglish && u.lang.startsWith('en')) u.pitch = Math.max(u.pitch, 1.45);
  const c = { u, started: false, done: false, resolve, killOnStart: false };
  cur = c;
  const finish = () => {
    if (!c.done) { c.done = true; resolve(); }
    if (cur === c) cur = null;
    pump();
  };
  u.onstart = () => {
    c.started = true;
    if (c.killOnStart) { lastCancelAt = Date.now(); s.cancel(); return; }
    onStart?.('tts');
    pump(); // a newer request may have been waiting for this start
  };
  u.onend = finish;
  u.onerror = finish;
  if (s.paused) s.resume();
  s.speak(u);
  // If it never starts, the browser's speech is stuck: clear it and say the words once more
  // (unless something newer is already waiting), so the voice comes back without a reload.
  setTimeout(() => {
    if (c.started || c.done) return;
    c.done = true;
    if (cur === c) cur = null;
    lastCancelAt = Date.now();
    s.cancel();
    if (!queued && !retried) queued = { text, lang, rate, pitch, onStart, resolve, retried: true };
    else resolve();
    pumpTimer = setTimeout(pump, 150);
  }, 2000);
  // Safety: some browsers never fire onend.
  setTimeout(finish, 2500 + Math.min(8000, 900 + text.length * 90));
}

/* ---------------- feedback sounds ---------------- */
function audioCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

/** A pitch glide (used for the mascot's little "mew" chirp). */
function glide(from, to, start, dur, gain = 0.14) {
  const c = audioCtx();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  const t0 = c.currentTime + start;
  o.type = 'sine';
  o.frequency.setValueAtTime(from, t0);
  o.frequency.exponentialRampToValueAtTime(to, t0 + dur * 0.6);
  o.frequency.exponentialRampToValueAtTime(to * 0.85, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.03);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

function tone(freq, start, dur, type = 'sine', gain = 0.18) {
  const c = audioCtx();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, c.currentTime + start);
  g.gain.exponentialRampToValueAtTime(gain, c.currentTime + start + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + start + dur);
  o.connect(g).connect(c.destination);
  o.start(c.currentTime + start);
  o.stop(c.currentTime + start + dur + 0.05);
}

/** Same shape as the original Kiddora site's sounds: start at full volume, fade straight down. */
function note(type, freq, start, dur, gain = 0.3, toFreq = null, exp = false) {
  const c = audioCtx();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  const t0 = c.currentTime + start;
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (toFreq) o.frequency[exp ? 'exponentialRampToValueAtTime' : 'linearRampToValueAtTime'](toFreq, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.linearRampToValueAtTime(0.01, t0 + dur);
  o.connect(g).connect(c.destination);
  o.start(t0);
  o.stop(t0 + dur);
}

export const sfx = {
  // Match the Letters – the sounds from the original Kiddora site
  matchGrab() { if (!enabled) return; note('sine', 600, 0, 0.08, 0.2, 300, true); }, // click when picking up a bee/flower
  matchRight() { if (!enabled) return; note('triangle', 523.25, 0, 0.15); note('triangle', 659.25, 0.1, 0.2); }, // two-note "ding-ding"
  matchWrong() { if (!enabled) return; note('sawtooth', 220, 0, 0.25, 0.3, 130); }, // low buzz sliding down
  /** The original Kiddora site's "all done" applause: 8 filtered noise claps (playCompletionApplause). */
  applause() {
    if (!enabled) return;
    const c = audioCtx();
    if (!c) return;
    const duration = 0.16;
    const buffer = c.createBuffer(1, Math.ceil(c.sampleRate * duration), c.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const now = c.currentTime;
    for (const offset of [0, 0.11, 0.22, 0.34, 0.47, 0.60, 0.75, 0.91]) {
      const src = c.createBufferSource(), filter = c.createBiquadFilter(), g = c.createGain();
      src.buffer = buffer; filter.type = 'bandpass'; filter.frequency.value = 1100 + offset * 420;
      g.gain.setValueAtTime(0.001, now + offset);
      g.gain.exponentialRampToValueAtTime(0.24, now + offset + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + duration);
      src.connect(filter).connect(g).connect(c.destination);
      src.start(now + offset); src.stop(now + offset + duration);
    }
  },
  correct() { if (!enabled) return; tone(660, 0, 0.12); tone(880, 0.1, 0.18); tone(1175, 0.22, 0.25); },
  wrong() { if (!enabled) return; tone(220, 0, 0.18, 'triangle', 0.2); tone(180, 0.16, 0.25, 'triangle', 0.2); },
  tap() { if (!enabled) return; tone(520, 0, 0.06, 'sine', 0.08); },
  pop() { if (!enabled) return; tone(900, 0, 0.05, 'square', 0.06); tone(400, 0.04, 0.08, 'sine', 0.1); },
  hello() { if (!enabled) return; glide(620, 1250, 0, 0.22); glide(760, 1500, 0.24, 0.28); tone(1760, 0.5, 0.12, 'sine', 0.06); },
  win() { if (!enabled) return; [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.3)); },
};
