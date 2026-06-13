// remote.js — Supabase reads/writes, mapping between the client session model and
// the sessions/entries schema (PRD §4). A single applyOp() executes one queued
// write, so the online path and the offline-flush path share identical code.

import { supabase } from './supabase.js';

// DB entry row → client entry. `default_reps` surfaces as `reps` to match the
// prototype's model; sets is JSONB shaped exactly like entry.sets.
function rowToEntry(row) {
  return {
    id: row.id,
    exercise: row.exercise,
    reps: row.default_reps,
    sets: Array.isArray(row.sets) ? row.sets : [],
    position: row.position,
  };
}

// Fetch all of a user's sessions (newest dates last, ascending — the History
// screen sorts for display), each with its entries ordered by position.
export async function fetchSessions(userId) {
  const { data, error } = await supabase
    .from('sessions')
    .select('id, date, entries ( id, exercise, default_reps, sets, position )')
    .eq('user_id', userId)
    .order('date', { ascending: true });
  if (error) throw error;
  return (data || []).map((s) => ({
    id: s.id,
    date: s.date,
    entries: (s.entries || [])
      .slice()
      .sort((a, b) => a.position - b.position)
      .map(rowToEntry),
  }));
}

// Fetch the profile (preferences). The signup trigger creates the row; if it is
// somehow missing we upsert defaults lazily.
export async function fetchProfile(userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select('display_name, theme, accent, history_layout')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw error;
  return data || null;
}

function entryRows(userId, sessionId, entries) {
  return entries.map((e, i) => ({
    id: e.id,
    session_id: sessionId,
    user_id: userId,
    exercise: e.exercise,
    default_reps: e.reps,
    sets: e.sets,
    position: e.position != null ? e.position : i,
  }));
}

// Execute one write op against Supabase. Throws on failure (caller decides
// whether to re-queue). `userId` scopes every row for RLS.
export async function applyOp(userId, op) {
  switch (op.kind) {
    case 'createSession': {
      const s = op.session;
      const { error: se } = await supabase
        .from('sessions')
        .insert({ id: s.id, user_id: userId, date: s.date });
      if (se) throw se;
      if (s.entries.length) {
        const { error: ee } = await supabase.from('entries').insert(entryRows(userId, s.id, s.entries));
        if (ee) throw ee;
      }
      return;
    }
    case 'updateEntry': {
      const { error } = await supabase
        .from('entries')
        .update({ default_reps: op.reps, sets: op.sets })
        .eq('id', op.entryId)
        .eq('user_id', userId);
      if (error) throw error;
      return;
    }
    case 'deleteEntry': {
      const { error } = await supabase
        .from('entries')
        .delete()
        .eq('id', op.entryId)
        .eq('user_id', userId);
      if (error) throw error;
      return;
    }
    case 'deleteSession': {
      const { error } = await supabase
        .from('sessions')
        .delete()
        .eq('id', op.sessionId)
        .eq('user_id', userId);
      if (error) throw error;
      return;
    }
    case 'updateProfile': {
      const { error } = await supabase
        .from('profiles')
        .upsert({ id: userId, ...op.patch }, { onConflict: 'id' });
      if (error) throw error;
      return;
    }
    default:
      // Unknown op — drop it rather than blocking the queue forever.
      return;
  }
}
