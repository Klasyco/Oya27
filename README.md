# Oya27

Oya27 uses the Next.js 15 App Router for all six pages and the countdown and card image APIs. Deploy to a host that runs Next.js server routes, such as Vercel.

## Local development

Use Node.js 24 and the pnpm version pinned in package.json. Run `corepack pnpm install --frozen-lockfile`, then `corepack pnpm dev`. The default URL is http://localhost:3000 unless PORT is set.

Stop the development server before running `corepack pnpm build`. Serve the result with `corepack pnpm start`. With the server running, use `corepack pnpm test:api` to check the countdown and both PNG endpoints. Set OYA_TEST_URL for a different origin.

The clock targets midnight on January 1 at UTC+1 (`2027-01-01T00:00:00+01:00`). The embed script is available from `/widget.js`.

This draft runs without credentials. The community map starts with no locations and is centered on Lagos. Wall posts are labeled sample content. Wall posts and location suggestions are saved only in the current browser; no submission is published across devices or sent for moderation. Wishes and Wrapped titles use local text.

Create `.env.local` in the project root for local credentials. It is ignored by Git. Supabase URL and publishable/anon key are public client configuration, not secrets; configure and test Supabase RLS before enabling shared data. Use `gemini-3.8-flash` for Gemini requests and keep `GEMINI_API_KEY` on the server. No Gemini requests are made in this draft. Never put server-only keys in `NEXT_PUBLIC_*` variables.

The API routes have per-instance request limits. Serverless instances do not share in-memory counters, so configure a shared rate limit at the hosting edge before exposing these routes publicly. Rotate any API key that has been shared in chat or committed.
