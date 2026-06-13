// AuthScreen.jsx — sign-in gate: Google OAuth, email/password (with email
// verification), and a "Skip" device-only option. Ported visual structure from
// the prototype's auth.jsx; Apple dropped per product decision.

import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

export default function AuthScreen() {
  const { signInGoogle, signUpEmail, signInEmail, enterLocal, supabaseConfigured } = useAuth();
  const [showEmail, setShowEmail] = useState(false);
  const [signup, setSignup] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const submitEmail = async (e) => {
    e.preventDefault();
    setError(''); setNotice(''); setBusy(true);
    try {
      if (signup) {
        const { data, error } = await signUpEmail(email.trim(), password);
        if (error) throw error;
        // When email confirmation is on, there's no session yet.
        if (!data.session) setNotice('Check your inbox to verify your email, then sign in.');
      } else {
        const { error } = await signInEmail(email.trim(), password);
        if (error) throw error;
      }
    } catch (err) {
      setError(err?.message || 'Something went wrong. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth">
      <div className="auth-top">
        <h1 className="auth-title">Gym Log</h1>
        <div className="auth-sub">Your training notepad,<br />on your phone.</div>
        <div className="auth-decor">
          <div className="gtable auth-table">
            <div className="gcell ghead glabel"></div>
            <div className="gcell ghead">S1</div>
            <div className="gcell ghead">S2</div>
            <div className="gcell ghead">S3</div>
            <div className="gcell glabel"><span className="glabel-reps">5</span><span className="glabel-x">×</span><span className="glabel-name">Squat</span></div>
            <div className="gcell gval">80<span className="u">kg</span></div>
            <div className="gcell gval">80<span className="u">kg</span></div>
            <div className="gcell gval">82.5<span className="u">kg</span></div>
          </div>
        </div>
      </div>

      <div className="auth-actions">
        {!supabaseConfigured && (
          <div className="auth-note">
            Accounts aren’t configured yet — you can still use the app on this device.
          </div>
        )}

        <button className="auth-btn auth-google" onClick={() => signInGoogle()} disabled={!supabaseConfigured}>
          <span className="g-badge">G</span>Continue with Google
        </button>

        {!showEmail ? (
          <button className="auth-btn auth-google" onClick={() => setShowEmail(true)} disabled={!supabaseConfigured}>
            Continue with email
          </button>
        ) : (
          <form className="auth-actions" onSubmit={submitEmail}>
            <div className="auth-divider">{signup ? 'Create your account' : 'Sign in with email'}</div>
            <input
              className="auth-field" type="email" placeholder="you@example.com" autoComplete="email"
              value={email} onChange={(e) => setEmail(e.target.value)} required
            />
            <input
              className="auth-field" type="password" placeholder="Password" minLength={6}
              autoComplete={signup ? 'new-password' : 'current-password'}
              value={password} onChange={(e) => setPassword(e.target.value)} required
            />
            {error && <div className="auth-error">{error}</div>}
            {notice && <div className="auth-ok">{notice}</div>}
            <button className="auth-btn auth-email-btn" type="submit" disabled={busy}>
              {busy ? 'Please wait…' : signup ? 'Create account' : 'Sign in'}
            </button>
            <button
              type="button" className="auth-toggle"
              onClick={() => { setSignup((v) => !v); setError(''); setNotice(''); }}
            >
              {signup ? 'Already have an account? Sign in' : 'New here? Create an account'}
            </button>
          </form>
        )}

        <div className="auth-note">
          Sign in and your history is backed up to your account — it’s still there if you reinstall or switch phones.
        </div>
        <button className="auth-skip" onClick={enterLocal}>Skip — keep data only on this device</button>
      </div>
    </div>
  );
}
