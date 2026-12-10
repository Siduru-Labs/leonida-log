# GTA 6 Progress

A free web app for GTA 6 players: story mission guide with spoiler switch, side missions, the in-game 100% checklist, and a random encounter tracker. Players can use it without an account (saved in the browser) or sign in with Google, Discord or an email link to sync progress across devices.

Fan-made, not affiliated with Rockstar Games or Take-Two.

## Stack

- Vite + React + TypeScript, static site (hosted on Vercel)
- Supabase Auth for sign-in, Supabase Postgres for progress (one row per player, protected by row-level security)

## Run locally

```bash
npm install
cp .env.example .env.local   # optional: without it the app saves to the browser only
npm run dev
```

## Set up Supabase (once)

1. Create a project at https://supabase.com (free tier is fine).
2. SQL editor: run `supabase/schema.sql`.
3. Authentication > URL configuration: set **Site URL** to your Vercel URL and add it (plus `http://localhost:5173`) to **Redirect URLs**.
4. Authentication > Providers: Email is on by default. Turn on **Google** and **Discord** and paste each one's client ID and secret
   (Google Cloud console > Credentials > OAuth client; Discord developer portal > OAuth2). Their callback URL is shown on the Supabase provider page.
5. Project settings > API: copy the project URL and the anon public key.

## Deploy on Vercel

1. Import this repository in Vercel. The Vite preset is detected automatically.
2. Add environment variables `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` and `VITE_AUTH_PROVIDERS` (for example `google,discord`).
3. Deploy, then put the final URL into Supabase step 3.

## Data

Content lives in `src/data/content.json`. Keep ids stable (`s<chapter>-<n>` story, `o<chapter>-<n>` side, `e<category>-<n>` encounters, checklist row ids), because saved progress refers to them.
