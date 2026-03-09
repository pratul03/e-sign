# ══════════════════════════════════════════════════════════════════════════════
# E-Sign Backend — Multi-stage Dockerfile
#
# Stages:
#   builder  — installs all deps, generates Prisma client, compiles TypeScript
#   production — lean runtime image with only prod deps + compiled output
# ══════════════════════════════════════════════════════════════════════════════

# ── Stage 1: Builder ─────────────────────────────────────────────────────────
FROM node:22-alpine AS builder
WORKDIR /app

RUN corepack enable

# Install ALL dependencies (dev required for nest build + prisma generate)
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

# Copy Prisma schema and config, then generate the client.
# DATABASE_URL is not needed for `generate` (no DB connection), but prisma.config.ts
# reads it via dotenv and Prisma 7 errors out when it resolves to undefined.
COPY prisma ./prisma/
COPY prisma.config.ts ./
RUN DATABASE_URL="postgresql://dummy:dummy@localhost:5432/dummy" pnpm exec prisma generate

# Copy TypeScript sources and compile with NestJS
COPY tsconfig.json tsconfig.build.json nest-cli.json ./
COPY src ./src/
RUN pnpm build

# ── Stage 2: Production Runner ──────────────────────────────────────────────
FROM node:22-alpine AS production
WORKDIR /app

RUN corepack enable

# Add dumb-init for proper PID 1 signal handling
RUN apk add --no-cache dumb-init

# Security: run as non-root user
RUN addgroup -S esign && adduser -S esign -G esign

# Copy manifests, install prod deps only, then generate Prisma client in-place
COPY package.json pnpm-lock.yaml ./
COPY prisma ./prisma/
COPY prisma.config.ts ./
RUN pnpm install --frozen-lockfile --prod && \
    DATABASE_URL="postgresql://dummy:dummy@localhost:5432/dummy" pnpm exec prisma generate && \
    # Strip non-Linux engine binaries to save space
    find node_modules/prisma node_modules/@prisma -type f \( \
      -name "*.dll" -o -name "*.dylib" -o -name "*darwin*" -o -name "*windows*" \
    \) -delete 2>/dev/null; true

# Compiled NestJS output
COPY --from=builder /app/dist ./dist

# Entrypoint script
COPY --chmod=755 docker-entrypoint.sh ./docker-entrypoint.sh

# Own everything by non-root user
RUN chown -R esign:esign /app

USER esign

EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD wget -qO- http://localhost:3001/api/v1/health || exit 1

ENTRYPOINT ["dumb-init", "--"]
CMD ["./docker-entrypoint.sh"]
