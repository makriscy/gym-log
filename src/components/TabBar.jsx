// TabBar.jsx — bottom navigation (ported from app.jsx), wired to react-router.

import { NavLink } from 'react-router-dom';

function TabIcon({ kind }) {
  const sw = 1.8;
  if (kind === 'log') {
    return (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth={sw} />
        <path d="M12 8v8M8 12h8" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'history') {
    return (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <path d="M4 6h16M4 12h16M4 18h10" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'prs') {
    return (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <path d="M12 3l2.6 5.6 6 .7-4.4 4.1 1.2 5.9L12 16.4 6.6 19.3l1.2-5.9L3.4 9.3l6-.7L12 3z"
          stroke="currentColor" strokeWidth={sw} strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="3.4" stroke="currentColor" strokeWidth={sw} />
      <path d="M12 2.6v3.2M12 18.2v3.2M2.6 12h3.2M18.2 12h3.2M5.3 5.3l2.3 2.3M16.4 16.4l2.3 2.3M18.7 5.3l-2.3 2.3M7.6 16.4l-2.3 2.3"
        stroke="currentColor" strokeWidth={sw} strokeLinecap="round" />
    </svg>
  );
}

const TABS = [
  { to: '/', kind: 'log', label: 'Log', end: true },
  { to: '/history', kind: 'history', label: 'History' },
  { to: '/prs', kind: 'prs', label: 'PRs' },
  { to: '/settings', kind: 'settings', label: 'Settings' },
];

export default function TabBar() {
  return (
    <div className="tabbar">
      {TABS.map((t) => (
        <NavLink
          key={t.kind}
          to={t.to}
          end={t.end}
          className={({ isActive }) => 'tab' + (isActive ? ' tab-active' : '')}
        >
          <TabIcon kind={t.kind} />
          <span className="tab-label">{t.label}</span>
        </NavLink>
      ))}
    </div>
  );
}
