// Stepper.jsx — −/value/+ control (ported from log-screen.jsx).

export default function Stepper({ value, onChange, min = 1, max = 99 }) {
  return (
    <div className="stepper">
      <button className="stepper-btn" onClick={() => onChange(Math.max(min, value - 1))}>−</button>
      <span className="stepper-val">{value}</span>
      <button className="stepper-btn" onClick={() => onChange(Math.min(max, value + 1))}>+</button>
    </div>
  );
}
