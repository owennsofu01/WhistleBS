# syntax=docker/dockerfile:1

# --- build ------------------------------------------------------------------
FROM node:20-alpine AS build
WORKDIR /app

# argon2 has a native component; alpine needs a toolchain to build it.
RUN apk add --no-cache python3 make g++

COPY package*.json tsconfig.json ./
RUN npm ci

COPY src ./src
RUN npm run build

# Reinstall as production-only so the runtime image carries no dev tooling.
RUN npm ci --omit=dev && npm cache clean --force

# --- runtime ----------------------------------------------------------------
FROM node:20-alpine
WORKDIR /app

# dumb-init reaps zombies and forwards SIGTERM, which the graceful-shutdown
# handler in server.ts depends on.
RUN apk add --no-cache dumb-init

ENV NODE_ENV=production

COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --chown=node:node package.json ./

# Evidence lives on a volume, owned by the unprivileged user, mode 700.
RUN mkdir -p /app/storage/evidence && chown -R node:node /app/storage && chmod 700 /app/storage/evidence

# Never run as root: a container escape should not start from uid 0.
USER node

EXPOSE 5000

HEALTHCHECK --interval=30s --timeout=3s --start-period=15s --retries=3 \
  CMD node -e "require('http').get('http://127.0.0.1:5000/api/health',r=>process.exit(r.statusCode===200?0:1)).on('error',()=>process.exit(1))"

ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "dist/server.js"]
