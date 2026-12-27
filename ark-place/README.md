# The Ark Place

A gospel music blog: visitors stream and download new songs, watch new videos and read lyrics and gist. One admin area publishes everything.

## Stack

| Part                   | Choice                                               |
| ---------------------- | ---------------------------------------------------- |
| Site, admin and API    | Astro 7, server-rendered; React only for admin forms |
| Hosting                | Cloudflare Workers                                   |
| Database               | Cloudflare D1 (SQLite) with Drizzle                  |
| Audio and cover images | Cloudflare R2                                        |
| Video                  | YouTube embeds                                       |
| Admin login            | Cloudflare Access                                    |
| Player                 | Native `<audio>`, kept alive across pages            |
| Cloudflare tooling     | `cf` CLI with `cloudflare.config.ts`                 |

## Quick start

```bash
pnpm install
cp .dev.vars.example .dev.vars
pnpm run db:migrate:local
pnpm run db:seed        # once
pnpm run dev            # http://localhost:4321
```

No Cloudflare account is needed for local work.

## Documents

| File                                     | Read it when                          |
| ---------------------------------------- | ------------------------------------- |
| [SETUP](docs/SETUP.md)                   | Setting up a machine and the accounts |
| [DEVELOPMENT](docs/DEVELOPMENT.md)       | Writing code day to day               |
| [ARCHITECTURE](docs/ARCHITECTURE.md)     | Deciding where something belongs      |
| [IMPLEMENTATION](docs/IMPLEMENTATION.md) | Choosing what to build next           |
| [DEPLOYMENT](docs/DEPLOYMENT.md)         | Going live, migrating, rolling back   |
| [DESIGN_SYSTEM](docs/DESIGN_SYSTEM.md)   | Styling a screen                      |

## What the starter already does

- Lists published releases from D1
- Plays audio in a bar that survives page changes
- Downloads a song and counts the download
- Issues upload links for audio and covers
- Blocks `/admin` and `/api/admin` in production without a valid Access token

It has no styling, admin screens or release pages yet. See [IMPLEMENTATION](docs/IMPLEMENTATION.md).
