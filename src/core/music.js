/**
 * Kiddora background music – the same looping tune and volume (0.2) as the original Kiddora site.
 * It plays on every screen once someone is signed in, follows the header's 🔊/🔇 button, and
 * stops on the login screen. Browsers only allow sound after a tap, so it starts on the first tap.
 */
import { isSoundOn, onSoundChange, onNextTap } from './audio.js';
import { session } from './session.js';

let player = null;
let waiting = null; // cancels the pending "start on next tap"

const wanted = () => !!(session.app?.kids && session.user && isSoundOn());

function ensurePlayer() {
  if (!player) {
    player = new Audio('audio/kiddora/music.mp3');
    player.loop = true; player.preload = 'auto'; player.volume = 0.2;
    player.setAttribute('playsinline', '');
  }
  return player;
}

/** Start or stop the music to match the current sign-in and sound settings. */
export function syncMusic() {
  if (typeof window === 'undefined') return;
  if (!wanted()) {
    waiting?.(); waiting = null;
    if (player && !player.paused) player.pause();
    return;
  }
  const p = ensurePlayer();
  if (!p.paused) return;
  p.play().catch(() => { if (!waiting) waiting = onNextTap(() => { waiting = null; if (wanted()) p.play().catch(() => {}); }); });
}

if (typeof window !== 'undefined') {
  onSoundChange(syncMusic);
  window.addEventListener('hashchange', syncMusic);
  // Phones may pause media while the app is in the background; carry on when it comes back.
  document.addEventListener('visibilitychange', () => {
    if (!player) return;
    if (document.hidden) player.pause(); else syncMusic();
  });
}

/** True while the background music is playing (used by tests). */
export const musicPlaying = () => !!player && !player.paused;
