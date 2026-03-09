# ─────────────────────────────────────────────────────────────────────────────
# Stage 1: base — shared Node + pnpm setup
# ─────────────────────────────────────────────────────────────────────────────
FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@latest --activate
WORKDIR /app

# ─────────────────────────────────────────────────────────────────────────────
# Stage 2: deps — install all dependencies
# ─────────────────────────────────────────────────────────────────────────────
FROM base AS deps
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

# ─────────────────────────────────────────────────────────────────────────────
# Stage 3: builder — build Next.js with standalone output
# ─────────────────────────────────────────────────────────────────────────────
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# BACKEND_URL is needed at build time so next.config.mjs can bake it into
# the static rewrite rules. Override with --build-arg or docker-compose args.
ARG BACKEND_URL=http://backend:3001
ENV BACKEND_URL=${BACKEND_URL}

# NEXT_TELEMETRY_DISABLED keeps the build clean in CI/CD
ENV NEXT_TELEMETRY_DISABLED=1

RUN pnpm build

# ─────────────────────────────────────────────────────────────────────────────
# Stage 4: runner — minimal production image using Next.js standalone output
#   With `output: 'standalone'` Next.js copies only the required server files
#   + a minimal node_modules subset into .next/standalone — no full
#   node_modules needed at runtime.
# ─────────────────────────────────────────────────────────────────────────────
FROM node:22-alpine AS runner

RUN apk add --no-cache dumb-init

WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Non-root user for security
RUN addgroup --system --gid 1001 nodejs \
 && adduser  --system --uid 1001 nextjs

# Static assets
COPY --from=builder /app/public ./public

# Next.js standalone server
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
# Static files served by the standalone server
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "server.js"]
