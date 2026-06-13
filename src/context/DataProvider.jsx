// DataProvider.jsx — one uniform data interface over two backends:
//   • local mode  → sessions + prefs in localStorage (the "Skip" experience)
//   • remote mode → Supabase, with optimistic updates, an offline read mirror,
//                   and a pending-write queue that flushes on reconnect.
//
// Exposes: { mode, loading, offline, pendingWrites, sessions, prefs,
//            createSession, updateEntry, deleteEntry, deleteSession, updateProfile }

import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useAuth } from './AuthContext.jsx';
import { sortSessionsAsc } from '../lib/data.js';
import { fetchSessions, fetchProfile, applyOp } from '../lib/remote.js';
import {
  DEFAULT_PREFS,
  loadLocalSessions, saveLocalSessions, loadLocalPrefs, saveLocalPrefs,
  loadMirror, saveMirror, loadQueue, saveQueue, enqueue,
} from '../lib/local.js';

const DataContext = createContext(null);
export const useData = () => useContext(DataContext);

export function DataProvider({ children }) {
  const { status, user } = useAuth();
  const mode = status === 'remote' ? 'remote' : 'local';
  const userId = user?.id || null;

  const [sessions, setSessions] = useState([]);
  const [prefs, setPrefs] = useState(DEFAULT_PREFS);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(!navigator.onLine);
  const [pendingWrites, setPendingWrites] = useState(0);
  const flushing = useRef(false);

  /* ── online / offline tracking ───────────────────────────── */
  useEffect(() => {
    const on = () => setOffline(false);
    const off = () => setOffline(true);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);

  /* ── helpers shared by both modes ────────────────────────── */
  const persistLocal = (next) => saveLocalSessions(next);
  const persistMirror = (next) => { if (userId) saveMirror(userId, next); };
  const refreshPending = () => { if (userId) setPendingWrites(loadQueue(userId).length); };

  // Run a write in remote mode: optimistic state is already set by the caller;
  // here we either push to Supabase now or queue it for later.
  const remoteWrite = async (op) => {
    if (navigator.onLine) {
      try {
        await applyOp(userId, op);
        return;
      } catch {
        // Network/permission hiccup → fall through to the queue.
      }
    }
    enqueue(userId, op);
    refreshPending();
  };

  // Replay queued writes oldest-first; stop on the first failure and retry later.
  const flushQueue = async () => {
    if (!userId || flushing.current || !navigator.onLine) return;
    flushing.current = true;
    try {
      let q = loadQueue(userId);
      while (q.length) {
        try {
          await applyOp(userId, q[0]);
        } catch {
          break; // still offline or transient error
        }
        q = q.slice(1);
        saveQueue(userId, q);
        setPendingWrites(q.length);
      }
    } finally {
      flushing.current = false;
    }
  };

  /* ── initial load + reconcile on auth/mode change ────────── */
  useEffect(() => {
    let active = true;
    setLoading(true);

    if (status === 'anon') {
      // No choice made yet — don't seed or persist anything behind the AuthScreen.
      setSessions([]);
      setPrefs(loadLocalPrefs());
      setLoading(false);
      return () => { active = false; };
    }

    if (mode === 'local') {
      setSessions(sortSessionsAsc(loadLocalSessions()));
      setPrefs(loadLocalPrefs());
      setLoading(false);
      return () => { active = false; };
    }

    // remote mode: show the mirror instantly, then reconcile with the server.
    const mirrored = loadMirror(userId);
    if (mirrored) setSessions(sortSessionsAsc(mirrored));
    setPendingWrites(loadQueue(userId).length);

    (async () => {
      // If the user just came from device-only mode, migrate that data up once.
      const pendingLocalMigration = !mirrored && localStorage.getItem(MIGRATE_FLAG) === '1';

      if (navigator.onLine) {
        try {
          const [serverSessions, serverProfile] = await Promise.all([
            fetchSessions(userId), fetchProfile(userId),
          ]);
          if (!active) return;

          if (pendingLocalMigration && serverSessions.length === 0) {
            const local = sortSessionsAsc(loadLocalSessions());
            for (const s of local) enqueue(userId, { kind: 'createSession', session: s });
            consumeLocalMigration();
            setSessions(local);
            saveMirror(userId, local);
          } else {
            setSessions(sortSessionsAsc(serverSessions));
            saveMirror(userId, serverSessions);
          }
          setPrefs({ ...DEFAULT_PREFS, ...(serverProfile || {}) });
          await flushQueue();
        } catch {
          // Offline-ish: keep the mirror we already showed.
        }
      }
      if (active) setLoading(false);
    })();

    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, userId]);

  // Flush whenever connectivity returns.
  useEffect(() => {
    if (!offline && mode === 'remote') flushQueue();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offline, mode, userId]);

  /* ── mutations (uniform across modes) ────────────────────── */
  const commit = (nextSessions) => {
    const sorted = sortSessionsAsc(nextSessions);
    setSessions(sorted);
    if (mode === 'local') persistLocal(sorted); else persistMirror(sorted);
    return sorted;
  };

  const createSession = (date, entries) => {
    const clean = entries
      .map((e) => ({ ...e, sets: e.sets.filter((s) => typeof s.kg === 'number' && !isNaN(s.kg)) }))
      .filter((e) => e.sets.length > 0)
      .map((e, i) => ({ ...e, position: i }));
    if (!clean.length) return null;
    const session = { id: cryptoId(), date, entries: clean };
    commit([...sessions, session]);
    if (mode === 'remote') remoteWrite({ kind: 'createSession', session });
    return session;
  };

  const updateEntry = (sessionId, entryId, patch) => {
    commit(sessions.map((s) =>
      s.id !== sessionId ? s : {
        ...s,
        entries: s.entries.map((e) => (e.id === entryId ? { ...e, reps: patch.reps, sets: patch.sets } : e)),
      }
    ));
    if (mode === 'remote') remoteWrite({ kind: 'updateEntry', entryId, reps: patch.reps, sets: patch.sets });
  };

  const deleteEntry = (sessionId, entryId) => {
    const target = sessions.find((s) => s.id === sessionId);
    const isLast = target && target.entries.length === 1 && target.entries[0].id === entryId;
    commit(sessions
      .map((s) => (s.id !== sessionId ? s : { ...s, entries: s.entries.filter((e) => e.id !== entryId) }))
      .filter((s) => s.entries.length > 0));
    if (mode === 'remote') {
      if (isLast) remoteWrite({ kind: 'deleteSession', sessionId });
      else remoteWrite({ kind: 'deleteEntry', entryId });
    }
  };

  const deleteSession = (sessionId) => {
    commit(sessions.filter((s) => s.id !== sessionId));
    if (mode === 'remote') remoteWrite({ kind: 'deleteSession', sessionId });
  };

  const updateProfile = (patch) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    if (mode === 'local') saveLocalPrefs(next);
    else remoteWrite({ kind: 'updateProfile', patch });
  };

  const value = {
    mode, loading, offline, pendingWrites,
    sessions, prefs,
    createSession, updateEntry, deleteEntry, deleteSession, updateProfile,
  };
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

/* ── small module-local helpers ──────────────────────────────── */
function cryptoId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

// Migration bookkeeping: AuthContext sets this flag when a real sign-in supersedes
// device-only mode, so we upload that device data once to the fresh account.
const MIGRATE_FLAG = 'gymlog.migratePending';
function consumeLocalMigration() {
  try { localStorage.removeItem(MIGRATE_FLAG); } catch { /* ignore */ }
}
