// data.js — exercise library, seed sessions, PR computation, helpers.
// Ported verbatim from the prototype's gym-log/data.jsx (algorithms unchanged).

export const EXERCISE_LIBRARY = [
  { group: 'Legs', items: ['Squat', 'Front Squat', 'Leg Press', 'Romanian Deadlift', 'Lunges', 'Hip Thrust', 'Leg Curl', 'Leg Extension', 'Calf Raise'] },
  { group: 'Push', items: ['Bench Press', 'Incline Bench Press', 'OH Press', 'DB Shoulder Press', 'Dips', 'Lateral Raise', 'Triceps Pushdown', 'Skull Crusher'] },
  { group: 'Pull', items: ['Deadlift', 'T-Bar Row', 'Barbell Row', 'Single-Arm Row', 'Lat Pulldown', 'Pull-Up', 'Seated Cable Row', 'Face Pull', 'Shrug', 'Biceps Curl', 'Hammer Curl'] },
  { group: 'Core', items: ['Back Extension', 'Hanging Leg Raise', 'Cable Crunch', 'Plank'] },
];

// Client-side UUID for sessions/entries — inserted as the explicit PK so optimistic
// rows match the server (no id reconciliation needed). Uses crypto.randomUUID where
// available, with a tiny fallback.
export function uid() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function parseISO(iso) { return new Date(iso + 'T12:00:00'); }

// "5/6/2026" — like the notebook
export function fmtDate(iso) {
  const d = parseISO(iso);
  return d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear();
}

// "Fri 5 Jun"
export function fmtDateLong(iso) {
  const d = parseISO(iso);
  return DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()];
}

export function todayISO() {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return d.getFullYear() + '-' + m + '-' + day;
}

export function fmtKg(n) {
  if (n === '' || n === null || n === undefined) return '';
  return String(n);
}

// PRs: per exercise → { allTime: {kg, reps, date}, byReps: { [reps]: {kg, date} } }
export function computePRs(sessions) {
  const prs = {};
  for (const s of sessions) {
    for (const e of s.entries) {
      for (const set of e.sets) {
        if (typeof set.kg !== 'number') continue;
        if (!prs[e.exercise]) prs[e.exercise] = { allTime: null, byReps: {} };
        const p = prs[e.exercise];
        const reps = set.reps != null ? set.reps : e.reps;
        if (!p.allTime || set.kg > p.allTime.kg) p.allTime = { kg: set.kg, reps, date: s.date };
        const br = p.byReps[reps];
        if (!br || set.kg > br.kg) p.byReps[reps] = { kg: set.kg, date: s.date };
      }
    }
  }
  return prs;
}

// last weight & reps used for an exercise (most recent session)
export function lastUsed(sessions, exercise) {
  const sorted = [...sessions].sort((a, b) => (a.date < b.date ? 1 : -1));
  for (const s of sorted) {
    for (const e of s.entries) {
      if (e.exercise === exercise && e.sets.length) {
        return { kg: e.sets[e.sets.length - 1].kg, reps: e.reps, nSets: e.sets.length };
      }
    }
  }
  return null;
}

// recent exercise names, latest first, unique
export function recentExercises(sessions) {
  const sorted = [...sessions].sort((a, b) => (a.date < b.date ? 1 : -1));
  const seen = [];
  for (const s of sorted) for (const e of s.entries) if (!seen.includes(e.exercise)) seen.push(e.exercise);
  return seen;
}

// Keep sessions newest-or-oldest consistent: the app stores ascending by date and
// the History screen sorts descending for display (mirrors the prototype).
export function sortSessionsAsc(sessions) {
  return [...sessions].sort((a, b) => (a.date < b.date ? -1 : 1));
}
