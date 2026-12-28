# Leonida Log

A free web app for GTA 6 players: story mission guide with spoiler switch, side missions, the in-game 100% checklist, and a random encounter tracker. Players can use it without an account (saved in the browser) or sign in with Google, Discord or an email link to sync progress across devices.

Shortcuts so players don't have to tick everything by hand:

- **I'm up to here**: pick the story mission you're on (Overview, or the link on any later mission) and every mission before it is marked done. An Undo appears for 8 seconds.
- **Fill from screenshot**: add screenshots of the in-game completion/stats list and the 100% checklist counts are read from them. Text recognition runs in the browser with tesseract.js (loaded on first use from jsDelivr, a few MB); images never leave the device. Players review the numbers before applying.
- **Encounter finder**: filter random encounters by area, time of day and character, sort by cash reward, and see which areas have the most left.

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

## Search engines

Each section has its own URL, defined with its title and description in `src/pages.ts`. `npm run build` runs `scripts/prerender.mjs`, which writes a ready-made HTML file for every section plus `sitemap.xml` and `robots.txt`. All pages name https://gta.sidurulabs.com as the canonical address, so the vercel.app copy does not compete with it. To add a section, add it to `PAGES`; the sitemap follows.
## Visitor analytics

Page views are counted with [Vercel Web Analytics](https://vercel.com/docs/analytics) (no cookies). Turn it on once: Vercel project > **Analytics** > **Enable**, then redeploy. The same page shows visitors, page views, referrers, countries and devices.

`src/main.tsx` removes the query string and hash from every reported URL, because sign-in links carry tokens there. Keep that filter when changing the setup. The path is kept, so a page view is counted on each load and each time the path changes.

## Data

Encounters carry `areas`, `time` (`night` or `any`), `who` (`J`, `L` or empty for either) and `unlock`, which drive the finder filters. Only set `time` or `who` when a source says so.

Content lives in `src/data/content.json`. Keep ids stable (`s<chapter>-<n>` story, `o<chapter>-<n>` side, `e<category>-<n>` encounters, checklist row ids), because saved progress refers to them.
