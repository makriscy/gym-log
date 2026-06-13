// PRScreen.jsx — all-time best per exercise + per-rep-count bests
// (ported from history-prs.jsx).

import { useData } from '../context/DataProvider.jsx';
import { computePRs, fmtDate, fmtKg } from '../lib/data.js';

export default function PRScreen() {
  const { sessions } = useData();
  const prs = computePRs(sessions);
  const names = Object.keys(prs).sort((a, b) => prs[b].allTime.kg - prs[a].allTime.kg);

  return (
    <div className="screen">
      <div className="screen-head">
        <h1 className="screen-title">Personal records</h1>
      </div>
      {names.length === 0 && <div className="empty-hint">No PRs yet — go lift something.</div>}
      <div className="pr-list">
        {names.map((n) => {
          const p = prs[n];
          const repKeys = Object.keys(p.byReps).map(Number).sort((a, b) => a - b);
          return (
            <div className="card pr-card" key={n}>
              <div className="pr-head">
                <span className="pr-name">{n}</span>
                <div className="pr-best">
                  <span className="pr-kg">{fmtKg(p.allTime.kg)}<span className="u">kg</span></span>
                  <span className="pr-meta">×{p.allTime.reps} · {fmtDate(p.allTime.date)}</span>
                </div>
              </div>
              {repKeys.length > 1 && (
                <div className="pr-chips">
                  {repKeys.map((r) => (
                    <div className="pr-chip" key={r}>
                      <span className="pr-chip-rm">{r}RM</span>
                      <span className="pr-chip-kg">{fmtKg(p.byReps[r].kg)}<span className="u">kg</span></span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
