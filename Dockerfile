# syntax=docker/dockerfile:1

# ---------------------------------------------------------------
# Cam Crew Manager - Next.js 16 production image
#
# This app is a Next.js server (App Router), not a static SPA, so the
# final image runs `node server.js` from the standalone output.
# MongoDB is external: pass MONGODB_URI at run time.
#
# The listen port comes from PORT in the run time env (your .env file).
# 3000 is only the default when PORT is not set.
#
#   docker build -t cam-crew-manager .
#   docker run -p 3000:3000 --env-file .env.production cam-crew-manager
# With PORT=8080 in the env file, use:  -p 8080:8080 --env-file .env.production
# ---------------------------------------------------------------

# ---- 1. Dependencies -------------------------------------------------
FROM node:22-bookworm-slim AS deps
WORKDIR /app

# Hosts like Coolify can pass NODE_ENV=production as a build env. That makes
# npm skip devDependencies, but the build needs them (@tailwindcss/turbopack,
# typescript). Force development and --include=dev here.
ENV NODE_ENV=development \
    NEXT_TELEMETRY_DISABLED=1

# package-lock.json contains the linux optional binaries (lightningcss,
# tailwind turbopack), so `npm ci` installs the right native packages.
COPY package.json package-lock.json ./
RUN npm ci --include=dev --no-audit --no-fund

# ---- 2. Build --------------------------------------------------------
FROM node:22-bookworm-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# Public URL is inlined into client code, so it must be known at build time.
ARG NEXT_PUBLIC_APP_URL=http://localhost:3000
ENV NEXT_PUBLIC_APP_URL=$NEXT_PUBLIC_APP_URL

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# The build does not need the database. Secrets are read at run time.
RUN npm run build

# ---- 3. Runtime ------------------------------------------------------
FROM node:22-bookworm-slim AS runner
WORKDIR /app

# Default port only. An env var at run time (--env-file or -e PORT=...) wins.
ARG PORT=3000
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=$PORT \
    HOSTNAME=0.0.0.0

RUN groupadd --system --gid 1001 nodejs \
 && useradd --system --uid 1001 --gid nodejs nextjs

# Static assets and the traced server bundle (server.js, node_modules, .next).
COPY --from=build /app/public ./public
COPY --from=build --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=build --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE $PORT

# Reads the same PORT env var as the server, so the check follows the port.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]
