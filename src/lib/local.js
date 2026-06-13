// local.js — localStorage persistence: "Skip" (device-only) mode, the offline
// read mirror for signed-in accounts, and the pending-write queue.

const K_LOCAL_MODE = 'gymlog.localMode';      // '1' when the user chose "Skip"
const K_LOCAL_SESSIONS = 'gymlog.local.sessions';
const K_LOCAL_PREFS = 'gymlog.local.prefs';
const mirrorKey = (userId) => 'gymlog.mirror.sessions.' + userId;
const queueKey = (userId) => 'gymlog.queue.' + userId;

export const DEFAULT_PREFS = { theme: 'Notebook', accent: '#3B66D9', history_layout: 'Grid', display_name: null };

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* quota / private mode */ }
}

/* ── device-only ("Skip") mode ──────────────────────────────── */
export const isLocalMode = () => localStorage.getItem(K_LOCAL_MODE) === '1';
export function enterLocalMode() { localStorage.setItem(K_LOCAL_MODE, '1'); }
export function exitLocalMode() { localStorage.removeItem(K_LOCAL_MODE); }

// Device-only history starts empty — each device shows only what that person logs
// (no demo/seed data, so a shared link never looks pre-filled).
export function loadLocalSessions() {
  return read(K_LOCAL_SESSIONS, []);
}
export const saveLocalSessions = (sessions) => write(K_LOCAL_SESSIONS, sessions);

export const loadLocalPrefs = () => ({ ...DEFAULT_PREFS, ...read(K_LOCAL_PREFS, {}) });
export const saveLocalPrefs = (prefs) => write(K_LOCAL_PREFS, prefs);

/* ── signed-in offline read mirror ──────────────────────────── */
export const loadMirror = (userId) => read(mirrorKey(userId), null);
export const saveMirror = (userId, sessions) => write(mirrorKey(userId), sessions);

/* ── offline write queue ────────────────────────────────────── */
export const loadQueue = (userId) => read(queueKey(userId), []);
export const saveQueue = (userId, ops) => write(queueKey(userId), ops);
export function enqueue(userId, op) {
  const q = loadQueue(userId);
  q.push(op);
  saveQueue(userId, q);
  return q;
}
export function clearAccountData(userId) {
  try {
    localStorage.removeItem(mirrorKey(userId));
    localStorage.removeItem(queueKey(userId));
  } catch { /* ignore */ }
}
