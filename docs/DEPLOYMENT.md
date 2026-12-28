# Deployment

Replace `thearkplace.music` and `DB_ID` throughout.

## Before you start

- The client's Cloudflare account has a payment card, R2 is turned on and Zero Trust is set up.
- The domain's nameservers point to Cloudflare (add the domain in the dashboard, then change them at the registrar). This can take up to a day.

## First deploy

### 1. Sign in and create resources

```bash
npx cf auth login
npx cf d1 create --name ark-place
npx cf r2 buckets create --name ark-media
```

Copy the database ID that `d1 create` prints. Replace the placeholder ID `3f6b2c1a-8d4e-4b7a-9c21-5e0f1a2b3c4d` in `cloudflare.config.ts` and in the `db:` scripts in `package.json`.

### 2. Apply migrations

```bash
npx cf d1 migrations apply DB_ID
```

Without `--local`, this changes the live database. Do not run the seed there.

### 3. Media domain

In the dashboard: R2 → `ark-media` → Settings → Custom domains → add `media.thearkplace.music`.

Allow browser uploads from your site:

```bash
npx cf r2 buckets cors replace ark-media --rules '[{"allowed":{"origins":["https://thearkplace.music"],"methods":["PUT"],"headers":["content-type"]}}]'
```

If you test uploads from the `workers.dev` address, add it to `origins` too.

### 4. R2 upload key

R2 → Manage API tokens → create a token with **Object Read & Write**, limited to `ark-media`. Put the values in `.env.production` (ignored by Git):

```
R2_ACCOUNT_ID=...
R2_ACCESS_KEY_ID=...
R2_SECRET_ACCESS_KEY=...
```

### 5. Admin login

Zero Trust → Access → Applications → add a self-hosted application:

- Destinations: `thearkplace.music/admin` and `thearkplace.music/api/admin`
- Policy: allow only your email and the client's

Note the application's **Audience (AUD) tag** and your team address.

### 6. Configure

In `cloudflare.config.ts`:

- `MEDIA_URL`: `https://media.thearkplace.music` (local development ignores it and uses `/media`)
- `ACCESS_TEAM_DOMAIN`: `https://YOUR-TEAM.cloudflareaccess.com` (no trailing slash)
- `ACCESS_AUD`: the AUD tag
- Uncomment `domains`

### 7. Deploy

```bash
pnpm run check
npx cf deploy --dry-run --secrets-file .env.production
npx cf deploy --secrets-file .env.production
```

## Smoke test

- [ ] Home page loads on the domain
- [ ] `/admin` asks you to sign in
- [ ] `/api/admin/upload-url` on the `workers.dev` address returns 403
- [ ] An upload succeeds
- [ ] Audio plays, seeks and downloads on a phone

## Later releases

1. `npm run check && npm run build`
2. If there is a new migration: `npx cf d1 migrations apply DB_ID`
3. `npm run deploy`

Migrate before deploying, and keep migrations compatible with the code already live (add first, remove in a later release).

## Automatic deploys

Dashboard → Workers & Pages → import the Git repository. Build command `npx cf build`, deploy command `npx cf deploy --prebuilt` ([Astro's guide](https://docs.astro.build/en/guides/deploy/cloudflare/)). Migrations stay a manual step.

## Rolling back

- **Code:** Workers & Pages → `ark-place` → Deployments → roll back to the previous version.
- **Database:** D1 keeps point-in-time history (7 days on the free plan).

```bash
npx cf d1 time-travel get-bookmark DB_ID
npx cf d1 time-travel restore DB_ID --help
```

Take a bookmark before each migration. Restoring discards everything written after that point.

## Backups

D1 history does not cover R2. Keep the original MP3 and cover files somewhere else.

## When something fails

| Symptom                                | Check                                                    |
| -------------------------------------- | -------------------------------------------------------- |
| Upload blocked by CORS                 | The `origins` list matches the address bar exactly       |
| Upload returns 403                     | R2 key values, and that the link is under 10 minutes old |
| `/admin` shows Forbidden after sign-in | `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD`                    |
| Audio does not play                    | `MEDIA_URL` and the R2 custom domain                     |
| Errors about CPU limit                 | Make the page lighter, or move to the paid plan          |

## Not yet tested

The local steps in this project were run and passed, and the deploy command passed a dry run. The steps that need a real Cloudflare account have not been run: creating resources, the media domain, Access, a live deploy and rollback. Correct this file as you go.
