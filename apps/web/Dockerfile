# syntax=docker/dockerfile:1

# ---------- Build the static site ----------
FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# ---------- Serve with Nginx (runs as a non-root user on port 8080) ----------
FROM nginxinc/nginx-unprivileged:1.27-alpine AS runtime

# Where /api requests are forwarded. The default matches the "api" service in docker-compose.
ENV API_UPSTREAM=http://api:4000

# The official image renders templates/*.template with environment variables at start-up
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 8080

HEALTHCHECK --interval=15s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1
