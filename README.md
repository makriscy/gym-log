# Gym Log

A mobile-first PWA for logging gym sessions — pick an exercise, set reps/sets,
record the kg for each set; review and edit history; track personal records.
Built from the Claude Design prototype per `../project/Gym Log - Technical PRD.md`.

**Stack:** React 18 + Vite · vite-plugin-pwa (Workbox) · Supabase (Auth + Postgres + RLS) ·
@tanstack/react-query · react-router · plain CSS variables (three themes).

## Quick start

```bash
cd app
npm install
cp .env.example .env     # fill in your Supabase URL + anon key (optional for local-only)
npm run dev              # http://localhost:5173
```

Without a `.env`, the app still runs — it falls back to **device-only mode**
(the "Skip" option), persisting to `localStorage`. Add Supabase to enable
accounts and cross-device sync.

## Features

- **Log** — searchable exercise picker (+ custom exercises), reps/sets steppers,
  one weight with "Apply to all", per-set kg/reps with **−5 / +5** steppers.
- **History** — filter by date and exercise; edit or delete any entry; delete a
  whole session (with confirm); two layouts (notebook **Grid** / **Cards**).
- **PRs** — all-time heaviest set per exercise plus per-rep-count bests (5RM, 10RM…).
- **Settings** — account, theme (Notebook / Minimal / Dark), accent, history layout
  (persisted on your `profiles` row, or locally in device-only mode).
- **Auth** — Continue with Google, or email + password (with email verification),
  or Skip for device-only. Signing in from device-only mode migrates that data up.
- **PWA** — installable, standalone full-bleed view, safe-area aware, offline shell.
- **Offline** — opens offline showing your last-synced data; writes made offline are
  queued and flushed automatically on reconnect (an "Offline · N changes will sync"
  banner shows pending writes).

## Supabase setup

You need a Supabase project (free tier is fine). This repo can't create the cloud
project for you, but everything else is scripted.

1. **Create the project** at <https://supabase.com/dashboard> → *New project*.
2. **Run the schema**: open *SQL Editor*, paste `supabase/migrations/0001_init.sql`,
   and run it. This creates `profiles` / `sessions` / `entries`, enables RLS with
   per-user policies, and adds the signup trigger that creates a profile row.
   (If you use the Supabase CLI instead: `supabase link` then `supabase db push`.)
3. **Get your keys**: *Project Settings → API* → copy the **Project URL** and the
   **anon public** key into `.env`:
   ```
   VITE_SUPABASE_URL=https://YOUR-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...
   ```
4. **Google sign-in**:
   - In Google Cloud Console, create an OAuth 2.0 Client ID (type: *Web application*).
   - Authorized redirect URI: `https://YOUR-ref.supabase.co/auth/v1/callback`.
   - In Supabase → *Authentication → Providers → Google*, paste the client ID/secret
     and enable it.
5. **Email sign-in**: enabled by default in Supabase. Keep *Confirm email* ON
   (*Authentication → Providers → Email*) so new users verify before first sign-in.
6. **Redirect URLs**: *Authentication → URL Configuration* → add `http://localhost:5173`
   (dev) and your production origin to the allowed redirect/site URLs.

> Apple sign-in was intentionally left out of v1 (needs a paid Apple Developer
> account). Add it later by enabling the Apple provider in Supabase and wiring a
> button to `supabase.auth.signInWithOAuth({ provider: 'apple' })`.

## Deploy

Any static host with HTTPS (required for PWA + OAuth). E.g. Vercel/Netlify:

```bash
npm run build      # outputs dist/
```

Set `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` as build-time env vars on the
host, and add the production origin to Supabase redirect URLs and the Google OAuth
client.

## Project layout

```
app/
  index.html
  vite.config.js          # vite-plugin-pwa: manifest + offline shell
  src/
    main.jsx              # providers (Auth, Data, Toast, Query) + router + SW register
    App.jsx               # theme wrapper, auth gate, offline banner, routes
    styles.css            # design system — ported verbatim from the prototype
    lib/
      data.js             # exercise library, seed, computePRs/lastUsed, fmt helpers
      supabase.js         # Supabase client (null when unconfigured → local mode)
      remote.js           # Supabase CRUD + applyOp (one queued write)
      local.js            # localStorage: device mode, offline mirror, write queue
    context/
      AuthContext.jsx     # auth gate state + sign-in actions
      DataProvider.jsx    # uniform store over local + remote, offline sync
      ToastContext.jsx
    components/           # Sheet, Stepper, KgField, EntryEditor, ExercisePicker, TabBar
    screens/             # AuthScreen, LogScreen, HistoryScreen, PRScreen, SettingsScreen
  supabase/migrations/0001_init.sql
```
