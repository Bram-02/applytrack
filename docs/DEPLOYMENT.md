# Deployment

ApplyTrack runs on three free services:

| Part | Host | Why |
|---|---|---|
| PostgreSQL | [Neon](https://neon.com) | Managed Postgres, free plan, no card needed |
| API | [Render](https://render.com) | Builds and runs `apps/api/Dockerfile` |
| Web app | [Vercel](https://vercel.com) | Static hosting; `/api/*` is rewritten to Render |

```mermaid
flowchart LR
  user[Browser] --> vercel[Vercel · React build]
  vercel -->|/api rewrite| render[Render · API container]
  render --> neon[(Neon · PostgreSQL)]
  gha[GitHub Actions] -->|1. prisma migrate deploy| neon
  gha -->|2. deploy hook ?ref=sha| render
  gha -->|3. wait for /api/health version| render
```

Free-tier trade-off: the Render service sleeps after 15 minutes without traffic, so the first
request afterwards takes about a minute. The web app shows a "waking up the server" banner
meanwhile and keeps the user signed in.

## Pipeline

1. A push to `main` runs **CI** (API and web tests, Docker stack smoke test).
2. When CI passes, **Deploy** (`.github/workflows/deploy.yml`):
   - applies pending Prisma migrations to Neon,
   - asks Render to deploy that exact commit through its deploy hook,
   - waits until `/api/health` reports the new commit, then checks `/api/health/ready`.
3. Vercel builds and publishes `apps/web` on every push by itself.

Until the secrets below exist, the Deploy workflow skips itself with a notice.

## One-time setup

Never paste connection strings, secrets or hook URLs into issues, chats or commits.

### 1. Database (Neon)

1. Sign up at neon.com (GitHub sign-in works) and create a project named `applytrack`,
   region **AWS Asia Pacific (Singapore)**.
2. In **Connect**, turn **Connection pooling off** and copy the connection string
   (`postgresql://…?sslmode=require`).

### 2. API (Render)

1. render.com → **New → Web Service** → connect the GitHub repository.
2. Settings:
   - Name: `applytrack-api` (the web app's `vercel.json` points to `applytrack-api.onrender.com`;
     if you pick another name, update that file)
   - Region: **Singapore**, Branch: `main`, Language: **Docker**
   - Root Directory: `apps/api`, Dockerfile Path: `./Dockerfile`
   - Instance type: **Free**
   - Health Check Path: `/api/health`
3. Environment variables:

   | Key | Value |
   |---|---|
   | `DATABASE_URL` | Neon connection string |
   | `JWT_SECRET` | output of `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` |
   | `NODE_ENV` | `production` |
   | `PORT` | `4000` |
   | `TRUST_PROXY` | `2` (Vercel, then Render's proxy) |

4. After creation: **Settings → Build & Deploy → Auto-Deploy: Off** (the pipeline deploys after
   migrations), and copy **Settings → Deploy Hook**.

### 3. GitHub

Repository → **Settings → Secrets and variables → Actions**:

- Secrets: `DATABASE_URL` (Neon string), `RENDER_DEPLOY_HOOK_URL` (Render hook)
- Variables: `API_URL` = `https://applytrack-api.onrender.com`

Then **Actions → Deploy → Run workflow** once to create the tables and deploy.

### 4. Web app (Vercel)

1. vercel.com → **Add New → Project** → import the repository.
2. Root Directory: `apps/web` (framework Vite is detected; `vercel.json` sets the rest).
3. Deploy, then open the `*.vercel.app` URL and create an account.

## Checks after a deploy

```bash
curl https://applytrack-api.onrender.com/api/health        # version = deployed commit
curl https://applytrack-api.onrender.com/api/health/ready  # database reachable
curl https://<your-app>.vercel.app/api/health              # same, through the Vercel rewrite
```

## Troubleshooting

| Symptom | Fix |
|---|---|
| Deploy workflow: `P1001 Can't reach database server` | Check the Neon string in the `DATABASE_URL` secret; it must end with `sslmode=require`. A sleeping Neon compute wakes on the first connection, so re-run once. |
| Prisma error mentioning `channel_binding` | Remove `&channel_binding=require` from the Neon string (in GitHub and Render). |
| `Wait until the new version is live` times out | Open the Render dashboard → the service's **Events/Logs**; a failed Docker build or missing env var shows there. |
| Web app shows "Waking up the server" for long | Normal on the first visit after 15 idle minutes; check `/api/health` on Render directly if it lasts over two minutes. |
| `vercel.app/api/...` returns 404 | The Render service name differs from `applytrack-api`; update the destination in `apps/web/vercel.json`. |
