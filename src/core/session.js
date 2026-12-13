/**
 * Session state: signed-in user, role, active profile, and the app config.
 * Screens read from here instead of passing state around.
 */
import { getBackend } from './backend/index.js';
import { store } from './storage.js';

export const session = {
  app: null,        // app config (kiddora / grammarhub)
  user: null,       // { uid, email }
  role: null,       // 'user' | 'admin'
  profiles: [],
  profile: null,    // active child profile
  backend: null,
  ready: false,
  revoked: null,    // email whose access was removed (checked in the background after a fast start)
};

/** Give up waiting on the network after `ms` (a hung request must never leave a blank page). */
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
const profilesKey = (uid) => `profiles:${uid}`;

export async function initBackend() {
  session.backend = await getBackend();
  return session.backend;
}

/** Map Firebase auth error codes to i18n keys. */
export function authErrorKey(e) {
  const code = e?.code || '';
  if (/invalid-credential|wrong-password|user-not-found|invalid-email|invalid-login/.test(code)) return 'login.wrong';
  if (/too-many-requests/.test(code)) return 'login.tooMany';
  if (/network/.test(code)) return 'login.network';
  return 'login.error';
}

/**
 * Called on every auth state change. Verifies the allowlist; users who are
 * not on it are signed out immediately. Returns 'ok' | 'denied' | 'signed-out'.
 */
export async function establish(user) {
  const b = session.backend;
  if (!user) {
    Object.assign(session, { user: null, role: null, profiles: [], profile: null });
    return 'signed-out';
  }
  // Fast start (page refresh): this account was verified on this device before and its learners
  // are remembered, so open straight away and re-check the allowlist and learners in the background.
  const cached = store.get('access');
  const cachedProfiles = store.get(profilesKey(user.uid));
  if (cached?.email === user.email && Array.isArray(cachedProfiles)) {
    session.user = user;
    session.role = cached.role;
    applyProfiles(cachedProfiles);
    recheck(user);
    return 'ok';
  }
  let access;
  try {
    access = await withTimeout(b.access(user.email), 10000);
  } catch (e) {
    // Offline with a cached session: trust the last verified role for this email.
    const cached = store.get('access');
    if (cached?.email === user.email) access = { allowed: true, role: cached.role };
    else throw e;
  }
  if (!access.allowed) {
    store.remove('access');
    await b.signOut();
    Object.assign(session, { user: null, role: null });
    return 'denied';
  }
  store.set('access', { email: user.email, role: access.role });
  session.user = user;
  session.role = access.role;
  b.touchUser(user);
  try { await withTimeout(loadProfiles(), 10000); } catch (e) {
    if (!Array.isArray(cachedProfiles)) throw e;
    applyProfiles(cachedProfiles);
  }
  return 'ok';
}

/** Background check after a fast start: removed accounts are signed out, learner changes picked up. */
async function recheck(user) {
  const b = session.backend;
  try {
    const access = await b.access(user.email);
    if (session.user?.uid !== user.uid) return;
    if (!access.allowed) {
      store.remove('access');
      session.revoked = user.email;
      await b.signOut(); // the auth listener then shows the login page
      return;
    }
    if (access.role !== session.role) { session.role = access.role; store.set('access', { email: user.email, role: access.role }); }
    b.touchUser(user);
    const had = session.profile?.id;
    await loadProfiles();
    if (session.recheckDone) session.recheckDone({ lostProfile: !!had && !session.profile });
  } catch { /* offline or slow: keep using what this device remembers */ }
}

function applyProfiles(all) {
  // Profiles are per app: a Kiddora child does not appear in Grammar Hub.
  session.profiles = all.filter((p) => !p.app || p.app === session.app.id);
  const activeId = store.get(profileKey());
  session.profile = session.profiles.find((p) => p.id === activeId) || null;
}

const profileKey = () => `activeProfile:${session.user?.uid}`;

export async function loadProfiles() {
  const uid = session.user.uid;
  const all = await session.backend.listProfiles(uid);
  store.set(profilesKey(uid), all);
  applyProfiles(all);
  return session.profiles;
}

export function setActiveProfile(p) {
  session.profile = p;
  if (p) store.set(profileKey(), p.id); else store.remove(profileKey());
}

export async function saveProfile(data) {
  const saved = await session.backend.saveProfile(session.user.uid, { ...data, app: session.app.id });
  const i = session.profiles.findIndex((p) => p.id === saved.id);
  if (i >= 0) session.profiles[i] = saved; else session.profiles.push(saved);
  if (session.profile?.id === saved.id) session.profile = saved;
  rememberProfiles();
  return saved;
}

export async function deleteProfile(pid) {
  await session.backend.deleteProfile(session.user.uid, pid);
  session.profiles = session.profiles.filter((p) => p.id !== pid);
  if (session.profile?.id === pid) setActiveProfile(null);
  rememberProfiles();
}

/** Update this app's learners in the remembered list (other apps' learners are kept). */
function rememberProfiles() {
  const uid = session.user?.uid; if (!uid) return;
  const others = (store.get(profilesKey(uid)) || []).filter((p) => p.app && p.app !== session.app.id);
  store.set(profilesKey(uid), [...others, ...session.profiles]);
}
