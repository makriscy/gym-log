// KgField.jsx — free-text weight input flanked by −5 / +5 kg steppers
// (ported verbatim from log-screen.jsx, PRD §7).

export default function KgField({ value, onChange }) {
  const bump = (d) => {
    const cur = parseFloat(value);
    const base = isNaN(cur) ? 0 : cur;
    const next = Math.max(0, base + d);
    onChange(String(next));
  };
  return (
    <div className="kgfield">
      <button className="kg-btn" onClick={() => bump(-5)}>−5</button>
      <input
        className="kg-input" type="text" inputMode="decimal" placeholder="kg"
        value={value} onChange={(e) => onChange(e.target.value)}
      />
      <button className="kg-btn" onClick={() => bump(5)}>+5</button>
    </div>
  );
}
