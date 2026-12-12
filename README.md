# ApplyTrack

> A full-stack job & internship application tracker — built with TypeScript, PostgreSQL, Docker, and a CI/CD pipeline.

ApplyTrack helps job seekers keep every application in one place: which company, which position, current stage (applied → test → interview → offer), deadlines, and notes. It started from a real problem: tracking many internship applications across email, job portals, and spreadsheets.

[![CI](https://github.com/Bram-02/applytrack/actions/workflows/ci.yml/badge.svg)](https://github.com/Bram-02/applytrack/actions/workflows/ci.yml)
![status](https://img.shields.io/badge/status-in%20development-orange)

![Dashboard with the next deadlines shown as a departure board](docs/screenshots/dashboard.png)
![license](https://img.shields.io/badge/license-MIT-blue)

## Features

**Available now**
- REST API with Express 5 + TypeScript
- JWT authentication: register, login, current user (bcrypt password hashing)
- Applications API: CRUD, filter by stage, search, sort, pagination
- Stage changes recorded as a timeline; dashboard stats (response rate, upcoming deadlines)
- Web app: sign-in, dashboard with a departures-board of deadlines, Kanban board with drag and
  drop (mouse and keyboard), searchable applications table with add/edit dialog
- Liveness and readiness endpoints for monitoring and container orchestration
- PostgreSQL schema (Prisma ORM): users, applications, status history
- Docker Compose for PostgreSQL + API, multi-stage non-root Docker image
- Automated tests (Vitest + Supertest) and GitHub Actions CI (test + image build)

**Planned** — see [docs/ROADMAP.md](docs/ROADMAP.md)
- Containerized deployment, monitoring (Prometheus + Grafana), Kubernetes manifests

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Node.js 22, Express 5, TypeScript, Zod 4, JWT, bcrypt |
| Database | PostgreSQL 16, Prisma ORM |
| Frontend | React 19, Vite, TypeScript, Tailwind CSS 4, TanStack Query, React Router, dnd-kit |
| Testing | Vitest 4, Supertest, Testing Library |
| DevOps | Docker, Docker Compose, GitHub Actions |

## Project Structure

```
applytrack/
├── apps/
│   ├── web/                # Web app (React + Vite)
│   │   └── src/            # auth, dashboard, board, applications, components, lib
│   └── api/                # REST API (Express + TypeScript)
│       ├── prisma/         # Database schema & migrations
│       ├── src/
│       │   ├── lib/        # Prisma client
│       │   ├── middleware/ # Error handling, 404, requireAuth
│       │   ├── modules/    # Feature modules (auth, users, applications)
│       │   ├── routes/     # Health routes
│       │   ├── utils/      # HttpError
│       │   ├── app.ts      # Express app (no listen, testable)
│       │   ├── config.ts   # Environment config (Zod)
│       │   └── server.ts   # Entry point, graceful shutdown
│       ├── tests/          # Vitest + Supertest
│       └── Dockerfile
├── docs/
├── docker-compose.yml
└── .github/workflows/      # CI pipeline
```

## Getting Started

### Prerequisites
- Node.js 22+
- Docker & Docker Compose

### Run locally

```bash
# 1. Start PostgreSQL
docker compose up -d db

# 2. Install API dependencies
cd apps/api
cp .env.example .env
npm install

# 3. Apply database migrations
npx prisma migrate dev

# 4. Start the API in watch mode
npm run dev
```

Check that it works:

```bash
curl http://localhost:4000/api/health
```

### Run the web app

In a second terminal, with the API running:

```bash
cd apps/web
npm install
npm run dev
```

Open http://localhost:5173. Requests to `/api` are forwarded to the API on port 4000.

### Run everything with Docker

```bash
docker compose up --build
curl http://localhost:4000/api/health/ready
```

### Run tests

```bash
cd apps/api && npm test   # API
cd apps/web && npm test   # web app
```

## Screenshots

| Board | Applications |
|---|---|
| ![Kanban board](docs/screenshots/board.png) | ![Applications table](docs/screenshots/applications.png) |

Screenshots use fictional companies.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Liveness: the API process is up |
| GET | `/api/health/ready` | Readiness: the database is reachable (503 if not) |
| POST | `/api/auth/register` | Create an account → `{ user, token }` |
| POST | `/api/auth/login` | Log in → `{ user, token }` |
| GET | `/api/auth/me` | Current user (requires `Authorization: Bearer <token>`) |
| GET | `/api/applications` | List: `?status=APPLIED,INTERVIEW&q=intern&sort=deadline&order=asc&page=1&pageSize=20` |
| POST | `/api/applications` | Create an application |
| GET | `/api/applications/stats` | Dashboard numbers: per-stage counts, response rate, deadlines in the next `?days=14` |
| GET | `/api/applications/:id` | Read one application |
| PATCH | `/api/applications/:id` | Update fields (`null` clears an optional field) |
| PATCH | `/api/applications/:id/status` | Move to another stage (recorded in history) |
| GET | `/api/applications/:id/history` | Stage timeline, oldest first |
| DELETE | `/api/applications/:id` | Delete (204) |

All `/api/applications` routes require a bearer token. Users only ever see their own applications;
another user's id returns `404`.

Stages: `WISHLIST → APPLIED → ASSESSMENT → INTERVIEW → OFFER → ACCEPTED`, or `REJECTED` / `WITHDRAWN`.

### Example

```bash
curl -X POST http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Bram","email":"bram@example.com","password":"s3cure-pass"}'

curl http://localhost:4000/api/auth/me -H "Authorization: Bearer <token>"

curl -X POST http://localhost:4000/api/applications \
  -H "Authorization: Bearer <token>" -H "Content-Type: application/json" \
  -d '{"company":"GDP Labs","position":"SDE Intern","deadline":"2026-12-20"}'
```

Errors always have the shape `{ "error": { "message": "...", "details": { ... } } }`.

## Author

**Bram Modestus Naibaho** — Computer Technology student, Institut Teknologi Del

- LinkedIn: [bram-modestus-naibaho](https://www.linkedin.com/in/bram-modestus-naibaho-95866b387)
- Portfolio: [bram-modestus-naibaho.vercel.app](https://bram-modestus-naibaho.vercel.app)

## License

[MIT](LICENSE)
