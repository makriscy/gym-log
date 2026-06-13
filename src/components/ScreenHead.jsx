// ScreenHead.jsx — title row shared by every tab: title on the left, optional
// right-side controls (e.g. the Log date pill), and the account avatar far right.

import AccountAvatar from './AccountAvatar.jsx';

export default function ScreenHead({ title, children }) {
  return (
    <div className="screen-head">
      <h1 className="screen-title">{title}</h1>
      <div className="screen-head-right">
        {children}
        <AccountAvatar />
      </div>
    </div>
  );
}
