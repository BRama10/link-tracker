# Link Tracker

A self-hosted URL click analyzer you can deploy to **Vercel in a couple of minutes**.
Create short links, then see clicks broken down by **hour**, **country/city**,
**device**, **browser**, **OS**, and **referrer** — plus a live feed of recent clicks.

It's built specifically for Vercel because Vercel adds **geolocation headers to
every request for free** (no MaxMind database, no IP API, no rate limits). The
redirect runs on the **edge** for low latency, and click logging happens in the
background so visitors are never slowed down.

## Stack

- **Next.js 15** (App Router) + **TypeScript** + **Tailwind**
- **Neon serverless Postgres** (Vercel's native Postgres) — works at the edge over HTTP
- **Edge runtime** redirect with `waitUntil` background logging
- **ua-parser-js** for device/browser/OS
- **recharts** for the per-hour chart

## How it works

```
visitor hits  yoursite.com/abc123
   → edge function looks up "abc123" → target URL
   → schedules a background insert (geo + UA + referrer + hashed IP + timestamp)
   → returns 302 redirect immediately
```

Every click is stored as a row with a timestamp, so "per hour" (and per day,
per country, per device, …) is just a `GROUP BY` at read time — you can re-slice
the data any way without deciding up front.

## Deploy to Vercel

1. **Push this repo to GitHub**, then on [vercel.com](https://vercel.com) click
   **Add New → Project** and import it.
2. In the project, go to **Storage → Create Database → Postgres** (Neon) and
   connect it. Vercel injects `DATABASE_URL` / `POSTGRES_URL` automatically.
3. Add two **Environment Variables** (Settings → Environment Variables):
   - `ADMIN_PASSWORD` — the password for your dashboard
   - `AUTH_SECRET` — a long random string (`openssl rand -hex 32`)
4. **Deploy.** The database tables are created automatically on first request.

That's it. Visit your deployment, sign in, and create your first tracked link.

> Want a custom domain or a shorter one for the links? Add it under
> **Settings → Domains**. The short links will use whatever domain the request
> comes in on.

## Local development

```bash
npm install
cp .env.example .env.local   # fill in DATABASE_URL, ADMIN_PASSWORD, AUTH_SECRET
npm run dev
```

You can point `DATABASE_URL` at a free [Neon](https://neon.tech) database.
Note: geolocation headers only exist on Vercel, so locally all geo fields will
be empty — everything else (device, browser, OS, referrer, timestamps) works.

## Routes

| Route | Purpose |
| --- | --- |
| `/:slug` | Public redirect + click logging (edge) |
| `/dashboard` | Link list + create form (password-protected) |
| `/dashboard/:slug` | Per-link analytics with hourly chart |
| `/login` | Password sign-in |
| `/api/links` | `GET` list · `POST` create · `DELETE ?slug=` |

## Privacy note

IP addresses are **never stored raw** — they're salted and hashed (with
`AUTH_SECRET`) solely to count unique visitors, then discarded. Geolocation is
derived from Vercel's edge headers, not from a stored IP. If you track real
users, consider adding a retention policy and disclosing the tracking to comply
with GDPR/CCPA.

## Customizing

- **Retention / cleanup:** add a [Vercel Cron job](https://vercel.com/docs/cron-jobs)
  that runs `delete from clicks where ts < now() - interval '90 days'`.
- **More breakdowns:** every click row keeps `region`, `latitude`, `longitude`,
  and `timezone` too — add queries in `lib/stats.ts`.
- **Bot filtering:** filter on `device_type` / `browser` in `lib/stats.ts` if
  you want to exclude obvious crawlers.
