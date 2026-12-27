# Architecture

```
Visitor ──► Cloudflare Worker (Astro) ──► D1: releases, artists, posts
   │                 └──────────────────► R2: download route
   ├──► media.yourdomain.com (R2): audio streaming and covers
   └──► YouTube: video

Admin ──► Cloudflare Access ──► /admin ──► D1
   └──► signed link ──► R2: direct upload
```

## Routes

| Route                     | Purpose                                  | State           |
| ------------------------- | ---------------------------------------- | --------------- |
| `/`                       | Home: newest releases, top songs         | Basic           |
| `/releases`               | Music & Releases with filters            | To build        |
| `/releases/[slug]`        | Player, download, video, lyrics, credits | To build        |
| `/news`, `/news/[slug]`   | Gist posts                               | To build        |
| `/admin/...`              | Publish and edit                         | To build        |
| `/api/download/[slug]`    | Sends the MP3 and counts it              | Built           |
| `/api/admin/upload-url`   | Gives an upload link                     | Built           |
| `/api/admin/upload-local` | Local upload stand-in                    | Built, dev only |
| `/media/[...key]`         | Local file serving                       | Built, for dev  |

## Data

| Table      | Holds                            | Notes                                                             |
| ---------- | -------------------------------- | ----------------------------------------------------------------- |
| `artists`  | Name, slug, bio                  |                                                                   |
| `releases` | Songs, videos, mixtapes, albums  | `audio_key` and `cover_key` point into R2; `youtube_id` for video |
| `tracks`   | Track list of a mixtape or album | Deleted with its release                                          |
| `posts`    | News and gist                    |                                                                   |

`status` is `draft` or `published`. Plays and downloads are simple counters on `releases`.

## Flows

**Upload.** The admin form asks `/api/admin/upload-url` for a link, sends the file straight to R2 with `PUT`, then saves the returned `key` with the release. Large files never pass through the Worker.

**Play.** A button carries `data-play` with the file's address. The player, kept across page changes with `transition:persist`, loads it. The browser fetches from the media domain.

**Download.** `/api/download/[slug]` checks the release is published, counts it and sends the file as an attachment.

## Security

- Access signs people in before a request reaches the Worker.
- The middleware also verifies the Access token, so the `workers.dev` address cannot be used to get round it. It refuses everything if Access is not configured.
- Upload links expire after 10 minutes and are limited to MP3, JPEG, PNG and WebP.
- The R2 token can read and write only the `ark-media` bucket.
- Files on the media domain are public. A draft's file is reachable by anyone who has its exact random address.

## Limits to watch

| Limit (free plan)           | Amount          |
| --------------------------- | --------------- |
| Worker requests             | 100,000 a day   |
| Processing time per request | 10 ms           |
| D1 rows read                | 5 million a day |
| R2 storage                  | 10 GB           |

Keep pages light and queries indexed. If processing-time errors appear in the logs, move to the $5 a month plan.
