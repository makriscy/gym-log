// TopBar.jsx — persistent header shown on every tab. Right-aligned account
// avatar: signed-in users see their photo or email initial (tap → Settings);
// skipped users see a default person icon (tap → sign-in screen).

import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useData } from '../context/DataProvider.jsx';

function PersonIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="8" r="3.6" stroke="currentColor" strokeWidth="1.8" />
      <path d="M5 19.5c0-3.6 3.1-5.5 7-5.5s7 1.9 7 5.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export default function TopBar() {
  const navigate = useNavigate();
  const { user, exitLocal } = useAuth();
  const { mode } = useData();
  const signedIn = mode === 'remote';

  const email = user?.email || '';
  const photo = user?.user_metadata?.avatar_url || user?.user_metadata?.picture || null;
  const initial = (email || '?').charAt(0).toUpperCase();

  // Signed in → account/settings. Skipped → back to the sign-in screen.
  const onClick = () => { if (signedIn) navigate('/settings'); else exitLocal(); };

  return (
    <div className="topbar">
      <button
        className={'topbar-avatar' + (signedIn ? ' topbar-avatar-user' : ' topbar-avatar-guest')}
        onClick={onClick}
        aria-label={signedIn ? 'Account & settings' : 'Sign in'}
        title={signedIn ? (email || 'Account & settings') : 'Sign in'}
      >
        {signedIn
          ? (photo
              ? <img className="topbar-avatar-img" src={photo} alt="" referrerPolicy="no-referrer" />
              : <span>{initial}</span>)
          : <PersonIcon />}
      </button>
    </div>
  );
}
