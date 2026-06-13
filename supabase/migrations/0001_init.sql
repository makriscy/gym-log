-- Gym Log — initial schema, RLS policies, and profile-creation trigger.
-- Run this in the Supabase SQL editor (or `supabase db push`) on a fresh project.
-- Mirrors PRD §4.

-- ── profiles: 1:1 with auth.users, holds UI preferences ──────────────────────
create table if not exists public.profiles (
  id             uuid primary key references auth.users(id) on delete cascade,
  display_name   text,
  theme          text not null default 'Notebook',   -- 'Notebook' | 'Minimal' | 'Dark'
  accent         text not null default '#3B66D9',
  history_layout text not null default 'Grid',        -- 'Grid' | 'Cards'
  created_at     timestamptz not null default now()
);

-- ── sessions: one workout on one date ────────────────────────────────────────
create table if not exists public.sessions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  date        date not null,
  created_at  timestamptz not null default now()
);
create index if not exists sessions_user_date_idx on public.sessions (user_id, date desc);

-- ── entries: one exercise within a session, sets stored as JSONB ─────────────
create table if not exists public.entries (
  id           uuid primary key default gen_random_uuid(),
  session_id   uuid not null references public.sessions(id) on delete cascade,
  user_id      uuid not null references auth.users(id) on delete cascade,
  exercise     text not null,        -- canonical name or user's custom string
  default_reps int not null,         -- reps shown per set unless a set overrides
  sets         jsonb not null,       -- [{ "kg": 80, "reps": 5 }, ...] ordered S1..Sn
  position     int not null default 0,
  created_at   timestamptz not null default now()
);
create index if not exists entries_session_idx on public.entries (session_id);
create index if not exists entries_user_exercise_idx on public.entries (user_id, exercise);

-- ── Row-Level Security ───────────────────────────────────────────────────────
alter table public.profiles enable row level security;
alter table public.sessions enable row level security;
alter table public.entries  enable row level security;

drop policy if exists "own profile"  on public.profiles;
drop policy if exists "own sessions" on public.sessions;
drop policy if exists "own entries"  on public.entries;

create policy "own profile"  on public.profiles for all using (auth.uid() = id)      with check (auth.uid() = id);
create policy "own sessions" on public.sessions for all using (auth.uid() = user_id)  with check (auth.uid() = user_id);
create policy "own entries"  on public.entries  for all using (auth.uid() = user_id)  with check (auth.uid() = user_id);

-- ── Profile auto-creation on signup ──────────────────────────────────────────
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, new.raw_user_meta_data->>'name')
  on conflict (id) do nothing;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
