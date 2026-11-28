# LA Program App

Full-stack [Next.js](https://nextjs.org/docs) app deployed to [Cloudflare Workers](https://developers.cloudflare.com/workers/) via the [OpenNext adapter](https://opennext.js.org/cloudflare).

## Getting Started

Install dependencies:

```bash
npm i
```

You may need a copy of the environment variables. Refer to the next section; ask a previous PDT member for a copy of some working ones. 

Run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the app.

To preview on the local Cloudflare Workers runtime (uses Wrangler + Miniflare under the hood, includes D1 and other bindings):

```bash
npm run preview
```

This will open a copy of the app on [http://localhost:8787](http://localhost:8787). Typically, the standard `npm run dev` should work, but you may need to use `preview` if you want to test things like emails. Be careful, as this enhanced functionality may have unintended side effects like sending actual emails to people.

### Testing login locally

When running locally (`dev` or `preview`), login emails are **not** sent. The magic link is printed to the terminal instead:

```
[email] login link for Jane Doe <jane@g.ucla.edu> (not emailed):
http://localhost:3000/api/auth/magic-link/verify?token=...
```

Open that link to log in as that user — handy for testing as any LA without emailing them. To actually send the email (e.g. to check how it looks), set `EMAIL_LOCAL_SEND=true` in `.env` and use `npm run preview`; `npm run dev` cannot send email at all.

### Environment Variables

Copy `.env.example` to `.env` and fill in the values:

- `BETTER_AUTH_SECRET` — secret for signing auth tokens
- `TURNSTILE_SECRET_KEY` — secret for Cloudflare Turnstile (DDOS protection)
- `EMAIL_LOCAL_SEND` — optional; set to `true` to really email login links when running locally with `npm run preview` (see above). Leave blank otherwise.
- `AIRTABLE_API_KEY` — API key for Airtable access as our SOT
- `AIRTABLE_BASE_ID` — This quarter's Airtable base ID; can be retrieved through the URL
- `BETTER_AUTH_URL` — base URL of the app. **Must match the port you're running on:** `http://localhost:3000` for `npm run dev`, `http://localhost:8787` for `npm run preview`. Those two commands should auto-set this environment variable for you but if you are running into weird issues related to the URL while testing locally this is why.
- `NEXT_PUBLIC_BUCKET_URL` — public URL of the R2 bucket (used for avatar images)
- `NEXT_PUBLIC_TURNSTILE_SITE_KEY` — Cloudflare Turnstile site key

## Deploying

To manually deploy, run

```bash
npm run deploy
```

This builds with OpenNext and deploys to Cloudflare Workers. You typically will not need to manually deploy. Merging a PR to main triggers a deployment automatically.

Set production secrets in the Cloudflare UI. Using the CLI is rather flaky.

## Cloudflare Bindings

All Cloudflare resources are declared in `wrangler.jsonc`. Access them in server-side code:

```ts
import { getCloudflareContext } from "@opennextjs/cloudflare";

const { env } = await getCloudflareContext({ async: true });
env.data      // D1 database (auth + app tables)
env.IMAGES    // Cloudflare Images
env.storage   // R2 bucket (avatar storage)
env.EMAIL     // Cloudflare Email Service (not available under `npm run dev`)
```

After editing `wrangler.jsonc`, regenerate TypeScript types:

```bash
npm run cf-typegen
```

## Database (D1)

A single D1 database (`data`) holds all tables:

- **Auth tables** (managed by BetterAuth): `user`, `session`, `account`, `verification`
- **`course`** — maps users to courses with a position (composite key: `userId`, `course_name`, `position`)
- **`feedback`** — feedback submissions from one user to another (stored as JSON)

Migrations live in `migrations/`. Common commands:

```bash
# Create a new migration
npx wrangler d1 migrations create data "description"

# Apply migrations locally
npx wrangler d1 migrations apply data --local

# Apply migrations to production
npx wrangler d1 migrations apply data --remote

# Query production D1
npx wrangler d1 execute data --remote --command "SELECT * FROM user"

# Seed local DB with test data
npx wrangler d1 execute data --local --file scripts/testing.sql
```

### Testing with production data
To get a copy of production data onto your local checkout, run:

```sh
.scripts/fetchremote.sh
```

This wipes your local wrangler D1 database data, downloads the remote `data` database, and replays it into your local copy. 

If you ever need to wipe your local D1 data, run:

```sh
rm -rf .wrangler/state/v3/d1
``` 

in the `laprogram` directory.

## Authentication

Magic link login via BetterAuth. Server config in `lib/auth.ts`, client in `lib/auth-client.ts`.

- Magic links are sent via [Cloudflare Email Service](https://developers.cloudflare.com/email-service/) from `admin@laprogramucla.com` (`lib/email.ts`; templates in `lib/email-templates.ts`). Before sending, the email is checked against the `user` table — if no account exists, nothing is sent.
- Sent emails show up in the Cloudflare dashboard under Compute → Email Service → Email Sending → Activity log. The sending domain is `laprogramucla.com` and has a daily sending quota; request an increase there if a busy login day hits it.
- Pages requiring auth (`/settings`, `/feedback/view`) use a server component wrapper that checks the session and redirects to `/login` if unauthenticated.
- The feedback form is public for students and TAs, but LA-specific feedback types (Head LA, Observation) require login.

## Styling

Use shadcn to add components:

```bash
npx shadcn add <component>
```

Never copy-paste shadcn component source manually — always use the CLI.

## New Quarter

To set up for a new quarter, you will need to:
- Create a SQLite (D1) + bucket (R2) for app data + profile images respectively
  - Go into Cloudflare and create a new D1 database, name it something sensible like data-w25
  - Create a new R2 bucket, name it something sensible like storage-w25
  - You do not need to create a replacement for `db-backups` or `config`
  - Do not delete the old databases/buckets.
- Update the wrangler config to use the new resources for the database/bucket bindings
  - Go into `wrangler.jsonc` and replace the `database_name` and `bucket_name` respectively
  - Push your commit to main to lock in these changes.
- Go into the Cloudflare worker's settings and replace the `AIRTABLE_BASE_ID` with the base ID for this quarter. You can validate this change locally using your own `.env` and dev environment to make sure the ID is the correct one.
- You may need to apply all of the database migrations. Refer above to see the command to run to populate the tables.
  - This will allow you to log into the site using the PDT email in order to access the admin account.
- Update the configs in Admin -> Configuration to match that of the current quarter. Disable all of the observation toggles, etc.
- Run the syncs in Airtable Sync. Verify that this produces good data in the roster. If this does not look OK, there is likely an issue with the Airtable base's columns. You can use Claude to validate it; point it to the code in `app/api/cron`.
- You may need to update stale links. These are not consolidated. The largest offender will likely be the link to the LA Roster in `app/login/Login.tsx`, which NEEDS to be correct so that LAs can look up which email is associated to their account. Fix others as you find them.
