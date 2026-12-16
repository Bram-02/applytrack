# ApplyTrack Roadmap

Goal: a production-style full-stack app, finished and deployed before the internship starts (early February 2027).
Every item below is sized to be one or two focused commits.

## Phase 0 — Foundation (26 Nov 2026) ✅

- [x] Monorepo layout, README, license, editor config
- [x] Express 5 + TypeScript API skeleton with config validation (Zod)
- [x] Health (liveness) and readiness endpoints
- [x] PostgreSQL schema with Prisma (users, applications, status history)
- [x] Docker Compose for local PostgreSQL
- [x] Automated tests (Vitest + Supertest)
- [x] GitHub Actions CI (typecheck, test, build, Docker image build)
- [x] Multi-stage Dockerfile for the API
- [x] Lockfile and LF line endings (.gitattributes)

## Phase 1 — Backend core (12 – 21 Dec)

- [ ] Initial database migration + seed script with demo data
- [x] Auth: register, login, `GET /me` (bcrypt + JWT), auth middleware
- [x] Applications CRUD (`/api/applications`) with Zod validation
- [x] Ownership checks (users only see their own applications)
- [x] Filtering by status, search by company/position, sorting, pagination
- [x] Status change endpoint that records history (timeline)
- [x] Stats endpoint: totals per stage, response rate, upcoming deadlines
- [ ] Integration tests against a real PostgreSQL service in CI
- [ ] OpenAPI (Swagger) documentation at `/api/docs`
- [x] Rate limiting (login/register) and structured logging (pino)
- [x] Dependency audit: Zod 4, Vitest 4
- [ ] Upgrade to Prisma 7 (clears remaining CLI-only audit advisories)

## Phase 2 — Frontend (22 Dec – 10 Jan)

- [x] React + Vite + TypeScript + Tailwind CSS app in `apps/web`
- [x] Routing and layout
- [ ] Dark theme
- [x] Login & register pages, protected routes
- [x] Applications table with filters and search
- [x] Add / edit application form with validation
- [x] Kanban board with drag & drop between stages (dnd-kit)
- [x] Dashboard: pipeline, key numbers, deadline board
- [ ] Weekly activity chart
- [ ] Application detail page with status timeline
- [x] Responsive / mobile layout, loading and empty states

## Phase 3 — DevOps (11 – 20 Jan)

- [x] Web app in CI (typecheck, test, build)
- [x] Frontend Dockerfile (Nginx) and full-stack Docker Compose
- [x] Full-stack smoke test in CI
- [ ] Push images to GitHub Container Registry from CI
- [x] Deploy pipeline: migrations on Neon, API on Render (deploy hook per commit), web on Vercel
- [ ] First live deployment and demo link in README
- [x] Prometheus metrics endpoint + Grafana dashboard
- [ ] Kubernetes manifests (Deployment, Service, Ingress, Secret) tested on kind
- [x] Database migration step before the API starts (compose `migrate` service)

## Phase 4 — Polish (21 – 31 Jan)

- [ ] End-to-end tests with Playwright
- [ ] Demo account and live demo link in README
- [ ] Screenshots / GIF and architecture diagram in README
- [ ] CSV export of applications
- [ ] Final review: security headers, error handling, accessibility
