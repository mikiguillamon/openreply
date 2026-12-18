# OpenReply — self-hosted Docker image
#
# The web app, worker, and scheduler share this image:
#   - web:    `npm run start`  → next start (needs .next + node_modules)
#   - worker: `npm run worker` → tsx worker/dm-worker.ts (runs RAW TypeScript,
#             not a bundled output — needs the generated Prisma client, the
#             full source tree under lib/ and worker/, and tsconfig.json for
#             the `@/*` path alias tsx resolves at runtime)
#   - cron:   `sh scripts/cron.sh` → the scheduler for /api/cron, which nothing
#             runs off Vercel (see docs/deploy-dokploy.md). It needs scripts/
#             in the image and wget on PATH.
#
# Keep the worker's TypeScript sources and configuration in the runtime image.

FROM node:24-bookworm-slim AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# Prisma needs OpenSSL during generation and at runtime. The scheduler uses wget.
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates openssl wget \
 && rm -rf /var/lib/apt/lists/*

FROM base AS build

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
# `npm run build` = `prisma generate && next build` (see package.json) —
# generates app/generated/prisma AND compiles .next/ in one step.
RUN npm run build
# The worker and migration CLI are runtime dependencies; lint and test tools are not.
RUN npm prune --omit=dev --ignore-scripts

FROM base AS runner
ENV NODE_ENV=production

COPY --from=build /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/.next ./.next
COPY --from=build /app/app/generated ./app/generated
COPY --from=build /app/public ./public
COPY --from=build /app/lib ./lib
COPY --from=build /app/worker ./worker
COPY --from=build /app/prisma ./prisma
COPY --from=build /app/scripts ./scripts
COPY --from=build /app/prisma.config.ts ./prisma.config.ts
COPY --from=build /app/next.config.ts ./next.config.ts
COPY --from=build /app/tsconfig.json ./tsconfig.json
COPY --from=build /app/package.json ./package.json

USER node
EXPOSE 3000
# Default to the web process — the worker service overrides this with
# `command: ["npm", "run", "worker"]` in whatever compose/stack file deploys
# it (see openreply-vps.stack.yml in EvolutionAPI/omni-nexus for an example).
CMD ["npm", "run", "start"]
