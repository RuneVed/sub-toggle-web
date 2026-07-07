# sub-toggle-web

Browser version of the **sub-toggle** mobile app. Vite + React + TypeScript SPA,
online-only, talking directly to the **same Supabase backend** as the Expo app
(`../sub-toggle`). No local DB, no sync engine — it reads/writes Supabase live.

Auth is Supabase email OTP (one-time code). Reminders are **email-only**, delivered
by a scheduled Supabase Edge Function (see the backend section).

## Stack
- Vite 8 / React 19 / react-router-dom 7 / TypeScript (strict).
- `@supabase/supabase-js` (browser localStorage session, same backend as mobile).
- zustand for the subscription store.
- TS flags match mobile: `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`. Path alias `@/*` → `./src/*`.
- `.npmrc` mirrors mobile: `save-exact`, `min-release-age=7d`, `ignore-scripts` (so deps are exact-pinned; never use `^`/`~`).

## Local development
1. `npm install`
2. Copy `.env.example` → `.env` and fill in:
   ```
   VITE_SUPABASE_URL=https://<project-ref>.supabase.co
   VITE_SUPABASE_ANON_KEY=<anon public key>
   ```
   (These are the SAME project values the mobile app uses — find them in
   Supabase → Project Settings → API. The anon key is public/safe for the browser.)
3. `npm run dev` → open the printed localhost URL.
4. `npm run build` → static output in `dist/`. `npm run preview` to serve the build.

## Deploy to Render (Static Site)
1. Push this folder to a Git repo (or point Render at the subdirectory).
2. Render → **New → Static Site**.
   - Build command: `npm ci && npm run build`
   - Publish directory: `dist`
3. Environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
4. **SPA rewrite** (required for client-side routing): add a Redirect/Rewrite rule
   `/*` → `/index.html` (Action: Rewrite). Without it, deep links like `/edit/123`
   404 on refresh.

## Supabase backend (shared with mobile)
The web app uses the existing `providers` and `subscriptions` tables unchanged. Two
additions live in the mobile repo's `supabase/` folder and must be applied to the
live project for **web reminders** to work:

1. **`subscription_reminders` table** — appended to `../sub-toggle/supabase/schema.sql`.
   A separate table (not columns on `subscriptions`) so the mobile app's whole-row
   upserts can't clobber reminder state. Apply it via Supabase Studio → SQL Editor.
2. **`send-reminders` Edge Function** + cron — see
   `../sub-toggle/supabase/SEND-REMINDERS-SETUP.md` for the full deploy checklist
   (deploy function, set `RESEND_API_KEY` + `REMINDER_FROM_EMAIL` secrets, schedule
   cron, verify a Resend sending domain, test invoke).

Until those are applied, the app's subscription features work fully; only setting a
reminder (writes to `subscription_reminders`) and reminder emails are inactive.

## Code reuse / drift
These were copied from the mobile app and should be kept in sync if they change there:
`src/types.ts`, `src/format/money.ts`, `src/providers/ProviderAdapter.ts`,
`src/providers/urlGuard.ts`, `src/providers/defaultCatalog.json`, `src/store/id.ts`.
Per the mobile project rule, `defaultCatalog.json` must mirror the Supabase
`providers` table.

## Known v1 limitations
- Web reminders are **independent** of the phone's local reminders — they don't sync
  to each other (different mechanisms). Setting a reminder here won't appear on mobile.
- Reminder email timing is coarse (daily cron, UTC) vs the phone's exact 10:00 local.
- On web, the cancel/resume "toggle" opens the provider's URL in a new tab
  (`window.open`) — no native app handoff, unlike mobile's deep links.
