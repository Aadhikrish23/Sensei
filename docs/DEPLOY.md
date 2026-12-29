# Deploying Sensei

The website runs on Vercel. The backend and the AI service run on Render, from
[`render.yaml`](../render.yaml). You create the accounts and enter every key
yourself; none belongs in the repository.

## Before you start

1. **Stop the old Railway services.** An old AI service left running can spend
   money on your OpenAI account.
2. Create a new OpenAI API key and delete the old one. Set a monthly budget.
3. Have these ready:
   - a **PostgreSQL** database (not Render's free one, which expires after 30 days);
   - a **Cloudflare R2** bucket for resumes;
   - a **Resend** API key, with `sensei-ai.site` verified for email.

Check each provider's current free limits before relying on them.

## Render

1. In Render, choose **New**, then **Blueprint**, and pick this repository.
2. Fill in the values Render asks for:

| Variable | Value |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `AI_SERVICES_URL` | Address of the `sensei-ai` service, `https://...onrender.com` |
| `FRONTEND_URL` | `https://www.sensei-ai.site` |
| `CORS_ALLOWED_ORIGIN` | `https://www.sensei-ai.site,https://sensei-ai.site` |
| `RESEND_API_KEY` | From Resend |
| `R2_ENDPOINT`, `R2_BUCKET`, `R2_ACCESS_KEY`, `R2_SECRET_KEY` | From Cloudflare |
| `SENTRY_DSN` | Optional |
| `AI_DAILY_LIMIT`, `AI_DAILY_TOTAL_LIMIT` | Optional. AI requests a day for one account (300) and for everybody together (3000). The total is the most a day can cost |
| `OPENAI_API_KEY` | On `sensei-ai` only |

   `AI_SERVICE_SECRET` and the token secrets are generated for you.
   `AI_SERVICES_URL` is only known after the first creation: set it, then
   redeploy the backend.

3. On `sensei-backend`, add the custom domain `api.sensei-ai.site` and update
   its DNS record. Remove the domain from any older Render service first.

The website and the API must share a domain (`sensei-ai.site`), because sign-in
uses a cookie.

## Once: interview logs from MongoDB

Older versions kept interview questions, answers and scores in MongoDB. Deploy
first, so the new tables exist, then copy them from your own machine. In
`Backend/`, set `DATABASE_URL` to the live PostgreSQL database and
`LOCAL_URL_Mongo` to the old MongoDB one, then:

```bash
npx tsx scripts/copyMongoInterviews.ts          # what would be copied
npx tsx scripts/copyMongoInterviews.ts --apply  # copy it
```

It only reads MongoDB, and running it again adds nothing. "Orphaned" rows belong
to interviews that no longer exist. Until it has run, older interviews show
without their questions and answers. Keep MongoDB until you have checked a few.

## Vercel

Set `VITE_API_BASE_URL` to `https://api.sensei-ai.site` and redeploy.

## Check it

1. `https://api.sensei-ai.site/health` answers `ok`.
2. The AI service's `/health` answers `ok`, and its `/docs` answers **401**.
3. Sign up, verify the email with your password, try "Forgot your password?", upload a resume, and run a mock interview.

## What to expect on the free plan

- After 15 quiet minutes a service sleeps. Waking takes about a minute, so the
  first AI action may fail once. Try it again.
- Questions are read with the browser's voice. Kokoro needs a larger server:
  install `AI-Service/requirements-voice.txt` there.

## Deploying the workspaces migrations (once)

Before merging:

1. Back up the live database.
2. Look at the live `DATABASE_URL`. The app now connects with `pg`, not Prisma's own engine:
   with no `sslmode` it connects without TLS, and `sslmode=require` now verifies the certificate.
   Use a direct or session-mode connection, not a transaction-mode pooler (for example port 6543
   or a `-pooler` host).

After the deploy:

1. Sign in on the live site. `/health` does not touch the database, so it proves nothing here.
2. In `Backend/`, with `DATABASE_URL` set to the live database, fill in rows the old release wrote
   while the new one was starting:

```powershell
npx prisma db execute --file prisma/repair-workspaces.sql
```

If the workspaces migration fails, nothing of it is kept. Run
`npx prisma migrate resolve --rolled-back 20261228010000_workspaces` before deploying again.
