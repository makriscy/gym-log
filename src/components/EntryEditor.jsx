// EntryEditor.jsx — add/edit one exercise's sets (ported from log-screen.jsx).
// Works for new entries (from Log) and existing ones (from History). All kg/reps
// held as strings while editing; parsed on save.

import { useState } from 'react';
import Sheet from './Sheet.jsx';
import Stepper from './Stepper.jsx';
import KgField from './KgField.jsx';

export default function EntryEditor({ entry, onSave, onClose, onDelete }) {
  const str = (v) => (v === '' || v == null ? '' : String(v));
  const [reps, setReps] = useState(entry.reps);
  const [sets, setSets] = useState(() =>
    entry.sets.length
      ? entry.sets.map((s) => ({ kg: str(s.kg), reps: str(s.reps) }))
      : [0, 1, 2].map(() => ({ kg: str(entry.prefillKg), reps: str(entry.reps) }))
  );
  const [weight, setWeight] = useState(() => {
    if (entry.prefillKg != null && entry.prefillKg !== '') return str(entry.prefillKg);
    return entry.sets.length ? str(entry.sets[0].kg) : '';
  });

  const setCount = (n) => {
    setSets((prev) => {
      const next = prev.slice(0, n);
      while (next.length < n) {
        const last = next[next.length - 1];
        next.push({ kg: last ? last.kg : '', reps: String(reps) });
      }
      return next;
    });
  };
  const changeReps = (r) => {
    setReps(r);
    setSets((prev) => prev.map((s) => ({ ...s, reps: String(r) })));
  };
  const applyAll = () => setSets((prev) => prev.map((s) => ({ ...s, kg: weight })));
  const setKg = (i, v) => setSets((prev) => prev.map((s, j) => (j === i ? { ...s, kg: v } : s)));
  const setRepsAt = (i, v) => setSets((prev) => prev.map((s, j) => (j === i ? { ...s, reps: v } : s)));

  const save = () => {
    const clean = sets
      .map((s) => ({ kg: parseFloat(s.kg), reps: parseInt(s.reps, 10) }))
      .filter((s) => !isNaN(s.kg))
      .map((s) => ({ kg: s.kg, reps: isNaN(s.reps) ? reps : s.reps }));
    onSave({ reps, sets: clean });
  };

  return (
    <Sheet onClose={onClose} title={entry.exercise}>
      <div className="ed-row">
        <span className="ed-label">Reps per set</span>
        <Stepper value={reps} onChange={changeReps} min={1} max={50} />
      </div>
      <div className="ed-row">
        <span className="ed-label">Sets</span>
        <Stepper value={sets.length} onChange={setCount} min={1} max={8} />
      </div>
      <div className="ed-row">
        <span className="ed-label">Weight</span>
        <div className="ed-weight">
          <KgField value={weight} onChange={setWeight} />
          <button className="btn-small" onClick={applyAll}>Apply to all</button>
        </div>
      </div>
      <div className="ed-sets">
        {sets.map((s, i) => (
          <div className="ed-set" key={i}>
            <span className="ed-set-label">S{i + 1}</span>
            <KgField value={s.kg} onChange={(v) => setKg(i, v)} />
            <span className="ed-set-x">×</span>
            <input
              className="num-input num-input-sm" type="text" inputMode="numeric"
              value={s.reps} onChange={(e) => setRepsAt(i, e.target.value)}
            />
            <span className="ed-set-unit">reps</span>
          </div>
        ))}
      </div>
      <button className="btn-primary" onClick={save}>Done</button>
      {onDelete && (
        <button className="btn-danger" onClick={onDelete}>Remove from this session</button>
      )}
    </Sheet>
  );
}
