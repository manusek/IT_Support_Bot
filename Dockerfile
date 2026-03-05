# ── Stage 1: install production dependencies ──────────────────────────────────
FROM node:22-alpine AS deps

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev


# ── Stage 2: minimal runtime image ────────────────────────────────────────────
FROM node:22-alpine AS runner

# Drop all root privileges — run as a dedicated non-root user
RUN addgroup --system --gid 1001 nodejs \
 && adduser  --system --uid 1001 --ingroup nodejs --no-create-home botuser

WORKDIR /app

ENV NODE_ENV=production

# Copy only production node_modules from the deps stage
COPY --from=deps --chown=botuser:nodejs /app/node_modules ./node_modules

# Copy application source (no .env, no dev files — excluded by .dockerignore)
COPY --chown=botuser:nodejs app.js      ./
COPY --chown=botuser:nodejs lib/        ./lib/
COPY --chown=botuser:nodejs handlers/   ./handlers/

# Switch to non-root user for all subsequent commands and at runtime
USER botuser

# No EXPOSE — Socket Mode uses outbound WebSocket only; no inbound port needed

CMD ["node", "app.js"]
