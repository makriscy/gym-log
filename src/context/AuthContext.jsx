// AuthContext.jsx — resolves the auth gate state and exposes sign-in actions.
//
// Status:
//   'loading' — still resolving the Supabase session on boot
//   'remote'  — signed in with a Supabase account (Google or email)
//   'local'   — chose "Skip", data lives on the device only
//   'anon'    — no choice made yet → show AuthScreen

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { supabase, supabaseConfigured } from '../lib/supabase.js';
import { isLocalMode, enterLocalMode, exitLocalMode } from '../lib/local.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [resolved, setResolved] = useState(!supabaseConfigured); // no backend → nothing to resolve
  const [local, setLocal] = useState(isLocalMode());

  useEffect(() => {
    if (!supabaseConfigured) return;
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setUser(data.session?.user ?? null);
      setResolved(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      // A real sign-in supersedes device-only mode. Flag the device data so the
      // DataProvider migrates it up to the fresh account exactly once.
      if (session?.user && isLocalMode()) {
        try { localStorage.setItem('gymlog.migratePending', '1'); } catch { /* ignore */ }
        exitLocalMode();
        setLocal(false);
      }
    });
    return () => { active = false; sub.subscription.unsubscribe(); };
  }, []);

  const status = !resolved ? 'loading' : user ? 'remote' : local ? 'local' : 'anon';

  const actions = useMemo(() => ({
    signInGoogle: () =>
      supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } }),
    signUpEmail: (email, password) =>
      supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } }),
    signInEmail: (email, password) =>
      supabase.auth.signInWithPassword({ email, password }),
    signOut: async () => { if (supabaseConfigured) await supabase.auth.signOut(); },
    enterLocal: () => { enterLocalMode(); setLocal(true); },
    exitLocal: () => { exitLocalMode(); setLocal(false); },
  }), []);

  const value = { status, user, supabaseConfigured, ...actions };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
