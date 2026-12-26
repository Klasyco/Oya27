# Oya27
<<<<<<< HEAD

A mobile-first New Year countdown and community prototype for 2027. All six routes work in the Make preview and in the Next.js 15 App Router app.

- `pnpm dev` / `pnpm build`: Vite preview. PNG exports are rendered in the browser.
- `pnpm dev:next` / `pnpm build:next`: Next.js app. Includes `/api/countdown` and the two `@vercel/og` PNG routes. Use the Next.js build for Vercel.
- `pnpm start`: serve the production Next.js build.

The clock targets midnight on January 1 at UTC+1 (`2027-01-01T00:00:00+01:00`). The embed script is available from `/widget.js`.

This draft runs without credentials. The community map starts with no locations and is centered on West Africa. Wall posts are labeled sample content. RSVPs, wall posts, and location suggestions are saved only in the current browser; no submission is published across devices or sent for moderation. Wishes and Wrapped titles use local text.

Create `.env.local` in the project root for local credentials. It is ignored by Git. Supabase URL and publishable/anon key are public client configuration, not secrets; configure and test Supabase RLS before enabling shared data. `GEMINI_API_KEY` is server-only and Gemini is not connected in this draft. Never put server-only keys in `NEXT_PUBLIC_*` variables.

The API routes have per-instance request limits. Serverless instances do not share in-memory counters, so configure a shared rate limit at the hosting edge before exposing these routes publicly. Rotate any API key that has been shared in chat or committed.
=======
Oya27 is a lightweight, mobile-first New Year’s Eve web app built for Lagos with Next.js 15, Supabase Realtime, Leaflet, and Gemini API. It features on-the-fly social card generation (@vercel/og), an AI-powered 2026 Wrapped recap, a crowd-sourced crossover map, a moderated anonymous confession wall, and an embeddable countdown widget.
>>>>>>> 80d76ff28cc8247188242fd048a4027175105327
