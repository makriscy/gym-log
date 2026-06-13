// ExercisePicker.jsx — searchable exercise sheet with Recent group + custom
// free-text exercises (ported from log-screen.jsx).

import { useState } from 'react';
import Sheet from './Sheet.jsx';
import { EXERCISE_LIBRARY, recentExercises } from '../lib/data.js';

export default function ExercisePicker({ sessions, onPick, onClose }) {
  const [q, setQ] = useState('');
  const recents = recentExercises(sessions);
  const allNames = EXERCISE_LIBRARY.flatMap((g) => g.items);
  const query = q.trim();
  const matches = query
    ? allNames.filter((n) => n.toLowerCase().includes(query.toLowerCase()))
    : null;
  const exact = query && allNames.some((n) => n.toLowerCase() === query.toLowerCase());

  return (
    <Sheet onClose={onClose} title="Pick exercise">
      <input
        className="picker-search" type="text" placeholder="Search or type a new one…"
        value={q} onChange={(e) => setQ(e.target.value)} autoFocus
      />
      <div className="picker-list">
        {matches ? (
          <div className="picker-group">
            {matches.map((n) => (
              <button key={n} className="picker-row" onClick={() => onPick(n)}>{n}</button>
            ))}
            {!exact && (
              <button className="picker-row picker-custom" onClick={() => onPick(query)}>
                + Add “{query}” as custom exercise
              </button>
            )}
          </div>
        ) : (
          <>
            {recents.length > 0 && (
              <div className="picker-group">
                <div className="picker-group-label">Recent</div>
                {recents.map((n) => (
                  <button key={'r' + n} className="picker-row" onClick={() => onPick(n)}>{n}</button>
                ))}
              </div>
            )}
            {EXERCISE_LIBRARY.map((g) => (
              <div className="picker-group" key={g.group}>
                <div className="picker-group-label">{g.group}</div>
                {g.items.map((n) => (
                  <button key={n} className="picker-row" onClick={() => onPick(n)}>{n}</button>
                ))}
              </div>
            ))}
          </>
        )}
      </div>
    </Sheet>
  );
}
