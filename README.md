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

## Request limits

Limits apply per running instance. Browser limits use an HttpOnly cookie alongside the IP limit. Photon suggestions and explicit Nominatim searches have separate budgets.

| Route | Limit | Scope |
| --- | --- | --- |
| POST `/api/wall` | 3 per 10 minutes | IP and browser |
| POST `/api/spots`, `/api/report` | 5 each per 10 minutes | IP and browser |
| GET `/api/geocode` | 5 per 10 seconds | IP and browser |
| GET `/api/geocode/photon` | 15 per 10 seconds | IP and browser |
| POST `/api/wish-text`, `/api/wrapped-title` | 10 each per minute | IP |
| GET `/api/og/wish`, `/api/og/wrapped` | 30 each per minute | IP |
| GET `/api/countdown` | 60 per minute | IP |

The homepage PNG and home OG route are static. Feed reads and RSVP have no application rate limit. The browser RSVP flag only prevents repeat clicks in that browser. The public Supabase submission and RSVP functions can be called independently of the Next.js handlers. For stronger enforcement, restrict direct RPC access and apply shared quotas at the edge or database. Rotate keys that have been shared in chat or committed.

## Card artwork

The OG routes use the 22 JPEGs in `public/cards/`. Keep the editable source PNGs in `design/cards/` outside the public deployment. The celebration player uses the two 720p videos and posters in `public/videos/`.

## Deployment freshness

HTML revalidates on navigation. Image URLs carry the Git commit SHA or a build UUID in `v`. Card page links stay unchanged. Open tabs check `/api/version` on load, when visible again, on reconnect and every five minutes while visible. Refresh reloads the current URL, so finish any unsaved work first. Later dismisses the prompt for that version in this tab.

If stale HTML persists after deployment, verify the linked project and run `vercel cache purge --type cdn` manually if needed. Older CLI versions supported `vercel cache purge --type cdn --yes`. The current [CLI documentation](https://vercel.com/docs/cli/cache) deprecates `--yes`. Review the scope before confirming a project-wide purge. Leave hashed `/_next/static/*` assets immutable and avoid targeting them for deletion. WhatsApp and Telegram control their own preview caches.
