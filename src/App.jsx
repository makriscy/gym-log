// App.jsx — theming wrapper, auth gate, offline banner, and routed shell.

import { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import { useData } from './context/DataProvider.jsx';
import TabBar from './components/TabBar.jsx';
import TopBar from './components/TopBar.jsx';
import AuthScreen from './screens/AuthScreen.jsx';
import LogScreen from './screens/LogScreen.jsx';
import HistoryScreen from './screens/HistoryScreen.jsx';
import PRScreen from './screens/PRScreen.jsx';
import SettingsScreen from './screens/SettingsScreen.jsx';

const THEME_KEY = { Notebook: 'notebook', Minimal: 'minimal', Dark: 'dark' };
const THEME_COLOR = { notebook: '#f2ecdc', minimal: '#fafaf8', dark: '#121316' };

// Installed-PWA / home-screen launch → full-bleed, safe-area aware.
const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  window.navigator.standalone === true;

export default function App() {
  const { status } = useAuth();
  const { prefs, offline, pendingWrites } = useData();

  const themeKey = THEME_KEY[prefs.theme] || 'notebook';
  const standalone = isStandalone();
  const vars = themeKey === 'notebook' ? undefined : { '--accent': prefs.accent };

  // Keep the browser/PWA chrome colour in step with the active theme, and set the
  // theme on <body> so the page background matches before the app paints.
  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', THEME_COLOR[themeKey]);
    document.body.style.background = THEME_COLOR[themeKey];
  }, [themeKey]);

  if (status === 'loading') {
    return <div className={'app theme-' + themeKey} style={vars} />;
  }

  const className =
    'app theme-' + themeKey + (standalone ? ' app-standalone' : '');

  const shell = (
    <div className={className} style={vars}>
      {status === 'anon' ? (
        <AuthScreen />
      ) : (
        <>
          <TopBar />
          {offline && (
            <div className="offline-bar">
              Offline{pendingWrites > 0 ? ` · ${pendingWrites} change${pendingWrites === 1 ? '' : 's'} will sync` : ' · showing saved data'}
            </div>
          )}
          <Routes>
            <Route path="/" element={<LogScreen />} />
            <Route path="/history" element={<HistoryScreen />} />
            <Route path="/prs" element={<PRScreen />} />
            <Route path="/settings" element={<SettingsScreen />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <TabBar />
        </>
      )}
    </div>
  );

  // Always render full-bleed — this is the real app, not a framed mock.
  return <div className={'fullbleed theme-' + themeKey} style={vars}>{shell}</div>;
}
