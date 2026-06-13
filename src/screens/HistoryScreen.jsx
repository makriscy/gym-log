// HistoryScreen.jsx — filterable history with two layouts (Grid / Cards),
// editable entries, and session deletion (ported from history-prs.jsx).

import { Fragment, useState } from 'react';
import { useData } from '../context/DataProvider.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { computePRs, recentExercises, fmtDate, fmtDateLong, fmtKg } from '../lib/data.js';
import Sheet from '../components/Sheet.jsx';
import EntryEditor from '../components/EntryEditor.jsx';

function FilterBar({ dates, exercises, dateF, exF, setDateF, setExF }) {
  return (
    <div className="filter-bar">
      <div className="filter-select">
        <select value={dateF} onChange={(e) => setDateF(e.target.value)}>
          <option value="all">All dates</option>
          {dates.map((d) => (<option key={d} value={d}>{fmtDate(d)}</option>))}
        </select>
        <span className="filter-caret">▾</span>
      </div>
      <div className="filter-select">
        <select value={exF} onChange={(e) => setExF(e.target.value)}>
          <option value="all">All exercises</option>
          {exercises.map((n) => (<option key={n} value={n}>{n}</option>))}
        </select>
        <span className="filter-caret">▾</span>
      </div>
    </div>
  );
}

function isPRSet(prs, exercise, kg, date) {
  const p = prs[exercise];
  return p && p.allTime && p.allTime.kg === kg && p.allTime.date === date;
}

function SessionGrid({ session, prs, onEdit, onDelete }) {
  const COLS = Math.max(5, ...session.entries.map((e) => e.sets.length));
  return (
    <div className="hist-session">
      <div className="hist-head">
        <div className="hist-date">{fmtDate(session.date)}</div>
        <button className="icon-x" onClick={() => onDelete(session)} aria-label="Delete session" title="Delete session">×</button>
      </div>
      <div className="gtable gtable-ro" style={{ gridTemplateColumns: '2.1fr repeat(' + COLS + ', 1fr)' }}>
        <div className="gcell ghead glabel"></div>
        {Array.from({ length: COLS }).map((_, i) => (
          <div className="gcell ghead" key={i}>S{i + 1}</div>
        ))}
        {session.entries.map((e) => (
          <Fragment key={e.id}>
            <div className="gcell glabel glabel-edit" onClick={() => onEdit(session.id, e)} title="Edit">
              <span className="glabel-reps">{e.reps}</span>
              <span className="glabel-x">×</span>
              <span className="glabel-name">{e.exercise}</span>
              <span className="row-edit">✎</span>
            </div>
            {Array.from({ length: COLS }).map((_, i) => {
              const s = e.sets[i];
              if (!s) return <div className="gcell" key={i}></div>;
              const pr = isPRSet(prs, e.exercise, s.kg, session.date);
              return (
                <div className={'gcell gval' + (pr ? ' gpr' : '')} key={i}>
                  {fmtKg(s.kg)}<span className="u">kg</span>
                  {pr && <span className="pr-star">★</span>}
                </div>
              );
            })}
          </Fragment>
        ))}
      </div>
    </div>
  );
}

function SessionCard({ session, prs, onEdit, onDelete }) {
  return (
    <div className="card hist-card">
      <div className="hist-card-date">
        <span className="hist-card-day">{fmtDateLong(session.date)}</span>
        <span className="hist-card-side">
          <span className="hist-card-iso">{fmtDate(session.date)}</span>
          <button className="icon-x" onClick={() => onDelete(session)} aria-label="Delete session" title="Delete session">×</button>
        </span>
      </div>
      <div className="hist-card-rows">
        {session.entries.map((e) => (
          <div className="hist-row" key={e.id} onClick={() => onEdit(session.id, e)} title="Edit">
            <div className="hist-row-head">
              <span className="hist-row-name">{e.exercise}</span>
              <span className="hist-row-side">
                <span className="hist-row-reps">{e.reps} reps</span>
                <span className="row-edit">✎</span>
              </span>
            </div>
            <div className="set-chips">
              {e.sets.map((s, i) => {
                const pr = isPRSet(prs, e.exercise, s.kg, session.date);
                return (
                  <div className={'set-chip' + (pr ? ' set-chip-pr' : '')} key={i}>
                    <span className="set-chip-label">S{i + 1}</span>
                    <span className="set-chip-kg">{fmtKg(s.kg)}<span className="u">kg</span></span>
                    {pr && <span className="pr-star">★</span>}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function HistoryScreen() {
  const { sessions, prefs, updateEntry, deleteEntry, deleteSession } = useData();
  const showToast = useToast();
  const layout = prefs.history_layout === 'Cards' ? 'cards' : 'grid';
  const [dateF, setDateF] = useState('all');
  const [exF, setExF] = useState('all');
  const [edit, setEdit] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);

  const prs = computePRs(sessions);
  const sorted = [...sessions].sort((a, b) => (a.date < b.date ? 1 : -1));
  const dates = sorted.map((s) => s.date);
  const exercises = recentExercises(sessions).sort();

  let visible = sorted;
  if (dateF !== 'all') visible = visible.filter((s) => s.date === dateF);
  if (exF !== 'all') {
    visible = visible
      .map((s) => ({ ...s, entries: s.entries.filter((e) => e.exercise === exF) }))
      .filter((s) => s.entries.length > 0);
  }

  const openEdit = (sid, entry) => setEdit({ sid, entry });

  return (
    <div className="screen">
      <div className="screen-head">
        <h1 className="screen-title">History</h1>
      </div>
      {sessions.length > 0 && (
        <FilterBar
          dates={dates} exercises={exercises}
          dateF={dateF} exF={exF} setDateF={setDateF} setExF={setExF}
        />
      )}
      {sessions.length === 0 ? (
        <div className="empty-hint">No workouts yet.<br />Head to the Log tab to record your first session.</div>
      ) : visible.length === 0 ? (
        <div className="empty-hint">No sessions match these filters.</div>
      ) : null}
      <div className="hist-list">
        {visible.map((s) =>
          layout === 'grid'
            ? <SessionGrid key={s.id} session={s} prs={prs} onEdit={openEdit} onDelete={setConfirmDel} />
            : <SessionCard key={s.id} session={s} prs={prs} onEdit={openEdit} onDelete={setConfirmDel} />
        )}
      </div>
      {visible.length > 0 && (
        <div className="legend"><span className="pr-star">★</span> all-time PR set · tap an exercise to edit it</div>
      )}
      {edit && (
        <EntryEditor
          key={edit.entry.id} entry={edit.entry}
          onSave={(patch) => { updateEntry(edit.sid, edit.entry.id, patch); setEdit(null); showToast('Session updated', 1800); }}
          onDelete={() => { deleteEntry(edit.sid, edit.entry.id); setEdit(null); }}
          onClose={() => setEdit(null)}
        />
      )}
      {confirmDel && (
        <Sheet onClose={() => setConfirmDel(null)} title="Delete session?">
          <div className="confirm-text">
            {fmtDateLong(confirmDel.date)} · {confirmDel.entries.length} {confirmDel.entries.length === 1 ? 'exercise' : 'exercises'}.
            This can’t be undone.
          </div>
          <button className="btn-danger" onClick={() => { deleteSession(confirmDel.id); setConfirmDel(null); showToast('Session deleted', 1800); }}>
            Delete session
          </button>
          <button className="btn-cancel" onClick={() => setConfirmDel(null)}>Cancel</button>
        </Sheet>
      )}
    </div>
  );
}
