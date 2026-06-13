// LogScreen.jsx — guided logging (ported from log-screen.jsx). Draft lives here;
// "Finish session" commits to the data store.

import { useState } from 'react';
import { useData } from '../context/DataProvider.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { lastUsed, fmtKg, fmtDateLong, todayISO, uid } from '../lib/data.js';
import EntryEditor from '../components/EntryEditor.jsx';
import ExercisePicker from '../components/ExercisePicker.jsx';
import ScreenHead from '../components/ScreenHead.jsx';

function LogGuided({ draft, setDraft, openPicker, onEdit, finish }) {
  const removeEntry = (id) => setDraft({ ...draft, entries: draft.entries.filter((e) => e.id !== id) });
  const hasData = draft.entries.some((e) => e.sets.length > 0);

  return (
    <div className="log-body">
      {draft.entries.length === 0 && (
        <div className="empty-hint">
          Nothing logged yet today.<br />Add your first exercise below.
        </div>
      )}
      <div className="entry-list">
        {draft.entries.map((e) => (
          <div className="card entry-card" key={e.id} onClick={() => onEdit(e.id)}>
            <div className="entry-head">
              <span className="entry-name">{e.exercise}</span>
              <button className="icon-x" onClick={(ev) => { ev.stopPropagation(); removeEntry(e.id); }} aria-label="Remove">×</button>
            </div>
            <div className="entry-sub">{e.reps} reps · {e.sets.length} {e.sets.length === 1 ? 'set' : 'sets'}</div>
            {e.sets.length > 0 && (
              <div className="set-chips">
                {e.sets.map((s, i) => (
                  <div className="set-chip" key={i}>
                    <span className="set-chip-label">S{i + 1}</span>
                    <span className="set-chip-kg">{fmtKg(s.kg)}<span className="u">kg</span></span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
      <button className="btn-add" onClick={openPicker}>+ Add exercise</button>
      {hasData && <button className="btn-primary btn-finish" onClick={finish}>Finish session</button>}
    </div>
  );
}

export default function LogScreen() {
  const { sessions, createSession } = useData();
  const showToast = useToast();
  const [draft, setDraft] = useState({ date: todayISO(), entries: [] });
  const [picker, setPicker] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const addExercise = (name) => {
    const prev = lastUsed(sessions, name);
    const entry = {
      id: uid(), exercise: name,
      reps: prev ? prev.reps : 5,
      sets: [],
      prefillKg: prev ? prev.kg : '',
    };
    setDraft((d) => ({ ...d, entries: [...d.entries, entry] }));
    setPicker(false);
    setEditingId(entry.id);
  };

  const saveEntry = (id, patch) => {
    setDraft((d) => ({
      ...d,
      entries: d.entries.map((e) => (e.id === id ? { ...e, reps: patch.reps, sets: patch.sets } : e)),
    }));
    setEditingId(null);
  };

  const finish = () => {
    const session = createSession(draft.date, draft.entries);
    if (!session) return;
    setDraft({ date: todayISO(), entries: [] });
    showToast('Session saved — check History', 2200);
  };

  const editing = draft.entries.find((e) => e.id === editingId);

  return (
    <div className="screen">
      <ScreenHead title="Log workout">
        <label className="date-pill">
          <span>{fmtDateLong(draft.date)}</span>
          <input
            type="date" className="date-input" value={draft.date}
            onChange={(e) => e.target.value && setDraft((d) => ({ ...d, date: e.target.value }))}
          />
        </label>
      </ScreenHead>
      <LogGuided
        draft={draft} setDraft={setDraft}
        openPicker={() => setPicker(true)} onEdit={setEditingId} finish={finish}
      />
      {picker && <ExercisePicker sessions={sessions} onPick={addExercise} onClose={() => setPicker(false)} />}
      {editing && (
        <EntryEditor
          key={editing.id} entry={editing}
          onSave={(patch) => saveEntry(editing.id, patch)}
          onClose={() => setEditingId(null)}
        />
      )}
    </div>
  );
}
