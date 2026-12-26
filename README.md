# Oya27

Oya27 uses the Next.js 15 App Router for all six pages and the countdown and card image APIs. Deploy to a host that runs Next.js server routes, such as Vercel.

## Local development

Use Node.js 24 and the pnpm version pinned in package.json. Run `corepack pnpm install --frozen-lockfile`, then `corepack pnpm dev`. The default URL is http://localhost:3000 unless PORT is set.

Stop the development server before running `corepack pnpm build`. Serve the result with `corepack pnpm start`. With the server running, use `corepack pnpm test:api` to check the countdown and both PNG endpoints. Set OYA_TEST_URL for a different origin.

The clock targets midnight on January 1 at UTC+1 (`2027-01-01T00:00:00+01:00`). The embed script is available from `/widget.js`.

This draft runs without credentials. The community map starts with no locations and is centered on Lagos. Wall posts are labeled sample content. Wall posts and location suggestions are saved only in the current browser; no submission is published across devices or sent for moderation. Wish and Wrapped still work with local text if generation fails.

Create `.env.local` in the project root for local credentials. It is ignored by Git. Supabase URL and publishable/anon key are public client configuration, not secrets; configure and test Supabase RLS before enabling shared data. Set `GEMINI_API_KEY` on the server for `gemini-3.8-flash`. Never put server-only keys in `NEXT_PUBLIC_*` variables.

## Text generation

- `POST /api/wish-text` takes `tone` and `relationship`. A server instance caches generated messages for one hour. Passing the previous message as `previous` requests another variation if the cache would repeat it. On a Gemini error, the route uses a cached result up to 24 hours old or picks a built-in message.
- `POST /api/wrapped-title` uses the selected `survived` and `energy` choices. It falls back to the existing rule-based title. Names and free-text answers are excluded from both Gemini prompts.
- Check the server logs for `WISH_SOURCE` and `WRAPPED_TITLE_SOURCE`. The JSON responses also identify the source. Caches reset when the server instance stops.

The API routes have per-instance request limits. Serverless instances do not share in-memory counters, so configure a shared rate limit at the hosting edge before exposing these routes publicly. Rotate any API key that has been shared in chat or committed.
