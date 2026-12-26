# Oya27

Next.js 15 App Router, React 19, TypeScript and Tailwind CSS v4.

## Development

Use the pnpm version pinned in package.json. Run `corepack pnpm dev` for development. Next.js reads PORT and defaults to 3000. Use `corepack pnpm build` and `corepack pnpm start` for production. Run `corepack pnpm test:api` against the running app. Set OYA_TEST_URL if needed.

## Project structure

- `app/layout.tsx` imports global styles and sets metadata.
- `app/**/page.tsx` selects the route for `src/App.tsx`.
- `src/experiences.tsx` implements the product screens.
- `app/api/` contains server endpoints. Preserve server rendering and API support when deploying.
- Use `gemini-3.8-flash` for Gemini API requests. Keep GEMINI_API_KEY server-only.
- `next.config.mjs`, `tsconfig.json` and `postcss.config.mjs` configure the application.

## Styling

This project uses **Tailwind CSS v4** through @tailwindcss/postcss. `src/index.css` imports Tailwind with `@import 'tailwindcss';`. Use Tailwind utility classes directly in JSX and put global CSS or Tailwind v4 theme customization in `src/index.css`. Keep the Tailwind plugin in `postcss.config.mjs`.

`app/layout.tsx` imports `src/index.css`, so global font wiring belongs in `src/index.css`. Keep CSS `@import` statements first, then add any `@font-face` rules and font-family defaults there.

Tailwind emits utility classes in `@layer utilities`, and CSS outside any cascade layer overrides every layer regardless of specificity. Put global element styles, such as resets and defaults for `body`, headings, `button`, or `input`, inside `@layer base { ... }` so utility classes on those elements still apply. Tailwind's Preflight already applies `box-sizing: border-box`, removes default margins, and sets `font: inherit` on form controls, so do not repeat those rules.

## Code quality

- Use double quotes for strings containing apostrophes (`"We're here to help"`), or escape them in single-quoted strings. An unescaped apostrophe in a single-quoted string breaks the build.
- Ensure JSX tags are closed and braces are balanced.
- Export components as default exports.
