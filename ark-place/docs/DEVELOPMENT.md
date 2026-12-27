# Development

## Commands

| Command                     | Does                                                  |
| --------------------------- | ----------------------------------------------------- |
| `pnpm run dev`              | Local site with local D1 and R2                       |
| `pnpm run check`            | Regenerates Cloudflare types, then type-checks        |
| `pnpm run build`            | Production build                                      |
| `pnpm run preview`          | Runs the production build locally (run `build` first) |
| `pnpm run db:generate`      | Writes a new SQL migration from the schema            |
| `pnpm run db:migrate:local` | Applies migrations to the local database              |
| `npx astro dev stop`        | Stops a dev server left running                       |

## Folder layout

```
cloudflare.config.ts   Worker name, bindings, variables, domains
astro.config.mjs       Astro, adapter and React
drizzle.config.ts      Where the schema and migrations are
migrations/            SQL migrations, committed to Git
src/
  components/          Player and other shared pieces
  db/schema.ts         Tables
  layouts/Base.astro   Page shell, page transitions, player
  lib/db.ts            Database client
  lib/media.ts         File addresses
  middleware.ts        Admin lock
  pages/               Pages and API routes
```

## Conventions

- Read bindings with `import { env } from 'cloudflare:workers'`.
- Build file addresses with `mediaUrl(key)`.
- Public pages query D1 in the page frontmatter. They ship no React.
- React is only for admin forms, loaded with `client:load`.
- Every public query filters on `status = 'published'`.
- Admin code goes under `/admin` or `/api/admin`, so the middleware covers it. Never put an admin action anywhere else.
- Slugs are lowercase words joined by hyphens, and never change after publishing.
- Links that download a file carry `data-astro-reload`, so page transitions leave them alone.
- Page scripts that must run on every page view listen for `astro:page-load`.

## Changing the database

1. Edit `src/db/schema.ts`.
2. `pnpm run db:generate`
3. Read the new SQL file in `migrations/`.
4. `pnpm run db:migrate:local`
5. Commit the schema and migration together.

Never edit a migration that has reached production. Add a new one. Prefer adding columns over renaming or dropping them.

## Adding a binding or variable

Add it to `cloudflare.config.ts`, then run `pnpm run types`. For a secret, use `bindings.secret()` and add a placeholder to `.dev.vars.example`.

## Before every commit

```bash
pnpm run check && pnpm run build
```

Then click through: home, play a song, change page while it plays, download.

## Branches

`main` is what is live. Work on `feat/...` or `fix/...` branches and merge when the check and build pass.

## Older tutorials

Version 15 of `@astrojs/cloudflare` reads `cloudflare.config.ts` and refuses a project that only has a `wrangler.jsonc`. Guides that use `wrangler.jsonc` or `Astro.locals.runtime` are out of date for this project. Keep `package-lock.json` committed, because this tooling is new and changes quickly.
