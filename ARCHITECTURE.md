# Oya27 routing

Next.js App Router owns every URL. `app/layout.tsx` supplies the document,
global CSS and metadata defaults. Page files are Server Components that
set route metadata and choose what to render.

| URL | Entry point | Screen |
| --- | --- | --- |
| `/` | `app/page.tsx` | `App` → `Home` in `src/App.tsx` |
| `/wish` | `app/wish/page.tsx` | `App` → `Wish` |
| `/wrapped` | `app/wrapped/page.tsx` | `App` → `Wrapped` |
| `/map` | `app/map/page.tsx` | `App` → `CommunityMap` |
| `/wall` | `app/wall/page.tsx` | `App` → `Wall` |
| `/dev` | `app/dev/page.tsx` | `App` → `Dev` |
| `/celebration` | `app/celebration/page.tsx` | Standalone page renders `CelebrationVideo` directly |

## Where to edit

- The five feature screens live in `src/experiences.tsx`. Their pages pass
  a literal path to the shared client component in `src/App.tsx`. It supplies
  navigation, the skip link, main content area and footer. An unmatched
  **route prop** renders Home, so check the screen and active navigation
  after changing a path. Next.js still handles unknown URLs with a 404.
- Keep metadata in `app/`. In particular, `app/wrapped/page.tsx` uses
  `generateMetadata` and `lib/cards.ts` to resolve shared cards and older links.
- All `app/api/**/route.ts` and `route.tsx` files are native server handlers,
  including the OG images. Keep credentials and privileged operations there
  or in server-only helpers. The standalone embed lives in `public/widget.js`.

The shared shell keeps navigation consistent, but eagerly imports all five
screens. If splitting them later, preserve the shell and move one screen at
a time. Check direct loads, shared links and keyboard navigation. Run
`corepack pnpm build`, then `corepack pnpm start` and, in a second terminal,
`corepack pnpm test:api`.
