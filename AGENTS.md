# AGENTS.md — The Ark Place

Project rules and conventions for AI assistants and contributors working on **The Ark Place**.

## Tooling & Commands

- Use **`pnpm`** for all package management and scripts (`pnpm run dev`, `pnpm run check`, `pnpm run build`).
- This project uses **`cloudflare.config.ts`** and the **`cf`** CLI, **not** `wrangler.jsonc`.
- **Never** deploy or run any command against a real Cloudflare account. All database and media work runs locally (`--local`).

## Protected Files & Approvals

- **Do not modify**:
  - `src/middleware.ts`
  - Upload routes (`src/pages/api/admin/upload-local.ts`, `src/pages/api/admin/upload-url.ts`)
  - Download route (`src/pages/api/download/[slug].ts`)
- **Ask first** before:
  - Changing the database schema (`src/db/schema.ts`) or adding migrations (`migrations/`)
  - Adding new dependencies to `package.json`

## Data & Media

- Public pages read from local D1 through Drizzle (`db()` in `src/lib/db.ts`), never hardcoded arrays.
- Every public query must filter on `status = 'published'`.
- Build file URLs with `mediaUrl(key)` (`src/lib/media.ts`). Paths starting with `/` (e.g., `/mock/...`) pass through unchanged.
- For mock releases (`/mock/...`), `MP3`/`MP4` download buttons stay visible and download `/mock/sample.mp3` directly (`download` attribute). Real R2 releases link to `/api/download/[slug]` with `data-astro-reload`.
- `seed.sql` must be **idempotent** (safe to run multiple times without duplicating any rows, including `tracks`, which has no unique constraint).
- Use invented artists, song titles, and lyrics for seed/mock data—no real songs or lyrics.

## Design & Styling (docs/design/ is Source of Truth)

- **Tailwind CSS v4** via `@tailwindcss/vite` in `astro.config.mjs` and `src/styles/global.css` imported in `src/layouts/Base.astro`.
- The screenshots in `docs/design/` are the source of truth for layout, proportions, borders, dividers, pill filters, outlined secondary buttons, the butter Weekly Digest box, and the dark bottom band.
- Define custom colours and fonts in `@theme` inside `src/styles/global.css`; do not use default Tailwind palette colours or external UI component libraries.
- Header navigation: `Music`, `Videos`, `Mixtapes`, `Lyrics & Gist`, `Charts`, with **no public Admin button**.
- Verify layouts at **`390px`** and **`1280px`** with **no sideways page scroll**.

## Navigation & Persistent Player

- Keep `<Player />` (`src/components/Player.astro`) alive across page navigation using `transition:persist="player"` and `<ClientRouter />`.
- Page scripts that must run on every page view should listen for `astro:page-load`.
- Links to pages that do not exist yet must point to `/coming-soon` instead of causing a 404.

## Verification

- Always finish with `pnpm run check` and `pnpm run build` passing.
