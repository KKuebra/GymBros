# syntax=docker/dockerfile:1
# Production image of the GymBro API. Build from the repository root:
#   docker build -f apps/api/Dockerfile -t gymbro-api .
# The same image runs migrations: `npx prisma migrate deploy` (infra/).

FROM node:26-bookworm-slim AS build
WORKDIR /repo
COPY . .
RUN npm ci --workspace @gymbro/api --include-workspace-root \
  && npm run build --workspace @gymbro/api

FROM node:26-bookworm-slim AS production-dependencies
WORKDIR /repo
COPY . .
# `prisma` is a runtime dependency: the image also runs `prisma migrate deploy`.
# Install scripts stay on so Prisma can fetch its engines.
RUN npm ci --omit=dev --workspace @gymbro/api \
  && mkdir -p apps/api/node_modules

FROM node:26-bookworm-slim AS runtime
ENV NODE_ENV=production
WORKDIR /repo
COPY --from=production-dependencies /repo/node_modules ./node_modules
COPY --from=production-dependencies /repo/apps/api/node_modules ./apps/api/node_modules
COPY --from=build /repo/apps/api/package.json /repo/apps/api/prisma.config.ts ./apps/api/
COPY --from=build /repo/apps/api/src/database/schema.prisma ./apps/api/src/database/
COPY --from=build /repo/apps/api/src/database/migrations ./apps/api/src/database/migrations
COPY --from=build /repo/apps/api/dist ./apps/api/dist
WORKDIR /repo/apps/api
USER node
EXPOSE 3000
CMD ["node", "dist/main.js"]
