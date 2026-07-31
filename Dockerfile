# Stage 1: Base
FROM node:20-alpine AS base

# Install libc6-compat for compatible native dependencies (like sharp)
RUN apk add --no-cache libc6-compat

WORKDIR /app

# Stage 2: Dependencies (full install, needed for the build stage)
FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

# Stage 2b: Production-only dependencies
# Kept separate from `deps` so devDependencies (drizzle-kit, typescript,
# etc.) never end up in the runtime image, while still guaranteeing that
# packages/subpaths only used by scripts/ (e.g. drizzle-orm/node-postgres/
# migrator) — which Next's standalone output tracer never sees — are
# actually present at runtime.
FROM base AS deps-prod
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# Stage 3: Builder
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Disable telemetry during build
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# Stage 4: Runner
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Create non-root system user and group for security
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copy public assets
COPY --from=builder /app/public ./public

# Set the correct permission for prerender cache
RUN mkdir .next
RUN chown nextjs:nodejs .next

# Automatically leverage output traces to reduce image size
# https://nextjs.org/docs/advanced-features/output-file-tracing
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# Copy database migrations and migration/admin/seed helper scripts
COPY --from=builder --chown=nextjs:nodejs /app/drizzle ./drizzle
COPY --from=builder --chown=nextjs:nodejs /app/scripts ./scripts

# Full production node_modules, layered in AFTER standalone's pruned copy,
# so anything the tracer missed is still present for scripts/ to use.
COPY --from=deps-prod --chown=nextjs:nodejs /app/node_modules ./node_modules

USER nextjs

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Apply database migrations first, then start the Next.js production server
CMD ["sh", "-c", "node scripts/migrate.mjs && node server.js"]