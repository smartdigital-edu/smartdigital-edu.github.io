/**
 * Kiddora background music – the same looping tune and volume (0.2) as the original Kiddora site.
 * It plays on every screen once someone is signed in, follows the header's 🔊/🔇 button, and
 * stops on the login screen. Browsers only allow sound after a tap, so it starts on the first tap.
 *
 * Like the original, each sign-in (and each time the app is opened while signed in) first plays the
 * "KIDDORA" intro (audio/kiddora/intro.mp3, copied from the old site); the music starts when it ends.
 */
import { isSoundOn, onSoundChange, onNextTap } from './audio.js';
import { session } from './session.js';

let player = null;
let waiting = null; // cancels the pending "start on next tap"
let intro = null;          // the intro <audio>
let introFor = null;       // the signed-in user the intro has been played (or skipped) for
let introPlaying = false;

const wanted = () => !!(session.app?.kids && session.user && isSoundOn());

function ensurePlayer() {
  if (!player) {
    player = new Audio('audio/kiddora/music.mp3');
    player.loop = true; player.preload = 'auto'; player.volume = 0.2;
    player.setAttribute('playsinline', '');
  }
  return player;
}

function stopIntro() {
  introPlaying = false;
  if (intro && !intro.paused) intro.pause();
}

/** Play the intro once for this sign-in; the music follows when it finishes (or if it can't play). */
function playIntro() {
  if (!intro) {
    intro = new Audio('audio/kiddora/intro.mp3');
    intro.preload = 'auto'; intro.setAttribute('playsinline', '');
  }
  const done = () => { if (!introPlaying) return; introPlaying = false; syncMusic(); };
  intro.onended = done;
  intro.currentTime = 0;
  introPlaying = true;
  // A restored session has had no tap yet, so the browser may block it: play it on the first tap.
  intro.play().catch(() => {
    if (!waiting) waiting = onNextTap(() => { waiting = null; if (wanted() && introPlaying) intro.play().catch(done); else done(); });
  });
}

/** Start or stop the intro and music to match the current sign-in and sound settings. */
export function syncMusic() {
  if (typeof window === 'undefined') return;
  if (!session.user) introFor = null; // signing in again plays the intro again
  if (!wanted()) {
    waiting?.(); waiting = null;
    stopIntro(); // turning the sound off skips the intro
    if (player && !player.paused) player.pause();
    return;
  }
  const uid = session.user.uid || session.user.email || 'user';
  if (introFor !== uid) { introFor = uid; playIntro(); return; }
  if (introPlaying) return;
  const p = ensurePlayer();
  if (!p.paused) return;
  p.play().catch(() => { if (!waiting) waiting = onNextTap(() => { waiting = null; if (wanted()) p.play().catch(() => {}); }); });
}

if (typeof window !== 'undefined') {
  onSoundChange(syncMusic);
  window.addEventListener('hashchange', syncMusic);
  // Phones may pause media while the app is in the background; carry on when it comes back.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { stopIntro(); player?.pause(); } else if (player || intro) syncMusic();
  });
}

/** True while the background music is playing (used by tests). */
export const musicPlaying = () => !!player && !player.paused;
/** True while the sign-in intro is playing (used by tests). */
export const introPlayingNow = () => !!intro && !intro.paused;
