# Oya27

Oya27 uses the Next.js 15 App Router for the countdown, Wish, Wrapped, Map, Wall, widget documentation and celebration video. Deploy to a host that runs Next.js server routes, such as Vercel.

## Local development

Use Node.js 24 and the pnpm version pinned in package.json. Run `corepack pnpm install --frozen-lockfile`, then `corepack pnpm dev`. The default URL is http://localhost:3000 unless PORT is set.

Stop the development server before running `corepack pnpm build`. Serve the result with `corepack pnpm start`. With the server running, use `corepack pnpm test:api` to check the countdown and both PNG endpoints. Set OYA_TEST_URL for a different origin.

The clock targets midnight on January 1 at UTC+1 (`2027-01-01T00:00:00+01:00`). The embed script is available from `/widget.js`.

The Map and Wall use Supabase. Map submissions require manual approval. Wall submissions go through local checks and Gemini moderation when available. Approved posts are public and broadcast via Supabase Realtime. Wish and Wrapped can generate text locally if the API is offline.

Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `NEXT_PUBLIC_SITE_URL` in the ignored `.env.local` file. Point the site URL at the instance serving the card backgrounds. Keep `SUPABASE_SECRET_KEY` for the Wall and `GEMINI_API_KEY` for `gemini-3.8-flash` server-side. The SQL migrations assume the base tables already exist.

## Text generation

- `POST /api/wish-text` takes `tone` and `relationship`. A server instance caches generated messages for one hour. Passing the previous message as `previous` requests another variation if the cache would repeat it. On a Gemini error, the route uses a cached result up to 24 hours old or picks a built-in message.
- `POST /api/wrapped-title` uses the selected `survived` and `energy` choices. It falls back to the existing rule-based title. Names and free-text answers are excluded from both Gemini prompts.
- Check the server logs for `WISH_SOURCE` and `WRAPPED_TITLE_SOURCE`. The JSON responses also identify the source. Caches reset when the server instance stops.

The API routes have per-instance request limits. Serverless instances do not share in-memory counters, so configure a shared rate limit at the hosting edge before exposing these routes publicly. Rotate any API key that has been shared in chat or committed.
