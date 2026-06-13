// SettingsScreen.jsx — account + appearance (style, accent, history layout).
// Ported from settings.jsx; account section adapted for Google / email / local
// modes and preferences now persist via the data store (profiles or localStorage).

import { useData } from '../context/DataProvider.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const STYLES = [
  { name: 'Notebook', bg: '#f2ecdc', ink: '#2a3580', font: "'Kalam', cursive" },
  { name: 'Minimal', bg: '#ffffff', ink: '#1c1c1a', font: "'Helvetica Neue', Helvetica, sans-serif" },
  { name: 'Dark', bg: '#121316', ink: '#f1f1ee', font: "'Archivo', sans-serif" },
];
const ACCENTS = ['#3B66D9', '#2E9960', '#D9603B'];

function providerLabel(user) {
  const p = user?.app_metadata?.provider;
  if (p === 'google') return 'Google';
  if (p === 'email') return 'email';
  return p || 'your account';
}

export default function SettingsScreen() {
  const { mode, prefs, updateProfile } = useData();
  const { user, signOut, signInGoogle } = useAuth();

  return (
    <div className="screen">
      <div className="screen-head">
        <h1 className="screen-title">Settings</h1>
      </div>

      <div className="set-section">
        <div className="set-section-label">Account</div>
        {mode === 'local' ? (
          <div className="card account-card">
            <div className="account-row">
              <div className="account-avatar account-avatar-local">!</div>
              <div className="account-info">
                <div className="account-name">This device only</div>
                <div className="set-note">History is saved on this device. Sign in to back it up to your account.</div>
              </div>
            </div>
            <div className="account-btns">
              <button className="btn-small" onClick={() => signInGoogle()}>Sign in with Google</button>
            </div>
          </div>
        ) : (
          <div className="card account-card">
            <div className="account-row">
              <div className="account-avatar">{(user?.email || providerLabel(user)).charAt(0).toUpperCase()}</div>
              <div className="account-info">
                <div className="account-name">Signed in with {providerLabel(user)}</div>
                <div className="set-note">{user?.email || ''} · history syncs to this account</div>
              </div>
            </div>
            <button className="btn-cancel" onClick={signOut}>Sign out</button>
          </div>
        )}
      </div>

      <div className="set-section">
        <div className="set-section-label">Style</div>
        <div className="style-cards">
          {STYLES.map((s) => (
            <button
              key={s.name}
              className={'style-card' + (prefs.theme === s.name ? ' style-card-sel' : '')}
              onClick={() => updateProfile({ theme: s.name })}
            >
              <span className="style-prev" style={{ background: s.bg, color: s.ink, fontFamily: s.font }}>Aa</span>
              <span className="style-name">{s.name}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="set-section">
        <div className="set-section-label">Accent</div>
        <div className="swatches">
          {ACCENTS.map((c) => (
            <button
              key={c}
              className={'swatch' + (prefs.accent === c ? ' swatch-sel' : '')}
              style={{ background: c }}
              onClick={() => updateProfile({ accent: c })}
              aria-label={'Accent ' + c}
            ></button>
          ))}
        </div>
        <div className="set-note">Used in the Minimal and Dark styles. Notebook keeps its ink.</div>
      </div>

      <div className="set-section">
        <div className="set-section-label">History layout</div>
        <div className="seg">
          {['Grid', 'Cards'].map((o) => (
            <button
              key={o}
              className={'seg-btn' + (prefs.history_layout === o ? ' seg-btn-sel' : '')}
              onClick={() => updateProfile({ history_layout: o })}
            >
              {o === 'Grid' ? 'Notebook grid' : 'Cards'}
            </button>
          ))}
        </div>
        <div className="set-note">Grid looks like the paper log; cards are easier to scan.</div>
      </div>
    </div>
  );
}
