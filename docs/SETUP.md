# Setup

## 1. Tools

| Tool    | Version                      |
| ------- | ---------------------------- |
| Node.js | 24 LTS, or 22.23.4 and later |
| pnpm    | Comes with Node              |
| Git     | Any recent version           |

`cf`, Drizzle Kit and Astro install with the project. Nothing global is needed.

## 2. Run the starter

```bash
unzip ark-place-starter.zip && cd ark-place
git init
pnpm install
cp .dev.vars.example .dev.vars
pnpm run db:migrate:local
pnpm run db:seed
pnpm run dev
```

Open http://localhost:4321. You should see "Still Waters", the seeded release. It has no audio, so no Play button yet.

`db:seed` uses `$(cat seed.sql)`, which needs a Unix-style shell (macOS, Linux, Git Bash or WSL).

## 3. Accounts

| Account                    | Who owns it            | Used for                                     |
| -------------------------- | ---------------------- | -------------------------------------------- |
| Cloudflare                 | Client                 | Hosting, database, storage, admin login, DNS |
| Payment card on Cloudflare | Client adds it himself | Required to turn on R2 and Access            |
| YouTube channel            | Client                 | Videos                                       |
| GitHub                     | You, or shared         | Source code and automatic deploys            |

Never ask for the card details. Ask the client to invite your email as a member of the Cloudflare account.

## 4. Local settings

`.dev.vars` holds local secrets and is ignored by Git. The placeholder values are enough, because local uploads go through the Worker rather than R2's S3 API.

Local database and files live in `.cloudflare/state`. Delete that folder to start again, then rerun the migrate and seed commands.

## 5. Production resources

Create these when you are ready to deploy. See [DEPLOYMENT](DEPLOYMENT.md).
