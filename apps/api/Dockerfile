# syntax=docker/dockerfile:1

# ---------- Base: Node + OpenSSL (needed by Prisma) ----------
FROM node:22-bookworm-slim AS base
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app

# ---------- All dependencies (including the Prisma CLI) ----------
FROM base AS deps
COPY package*.json ./
RUN npm ci
COPY prisma ./prisma
RUN npx prisma generate

# ---------- Migrations: run once before the API starts ----------
# docker compose runs this target as a one-off "migrate" service.
FROM deps AS migrate
USER node
CMD ["npx", "prisma", "migrate", "deploy"]

# ---------- Build: compile TypeScript, keep production deps only ----------
FROM deps AS build
COPY tsconfig.json tsconfig.build.json ./
COPY src ./src
RUN npm run build \
  && npm prune --omit=dev

# ---------- Runtime ----------
FROM base AS runtime
ENV NODE_ENV=production \
    PORT=4000

COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --chown=node:node prisma ./prisma
COPY --chown=node:node package.json ./

# Never run as root inside the container
USER node
EXPOSE 4000

HEALTHCHECK --interval=15s --timeout=3s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://localhost:' + (process.env.PORT || 4000) + '/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "dist/server.js"]
