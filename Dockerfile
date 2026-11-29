# Echo web app (Next.js + Prisma/SQLite) for Render. The scoring service is not deployed:
# the app falls back to cached AI suggestions (DEMO_CACHED_SCORING) as designed.
FROM node:22-slim

RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/* \
  && corepack enable && corepack prepare pnpm@10.34.9 --activate

WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 DATABASE_URL="file:./dev.db"

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY prisma ./prisma
RUN pnpm install --frozen-lockfile

COPY . .
# db:seed reads --env-file=.env; real config comes from the service environment
RUN printf 'DATABASE_URL="file:./dev.db"\n' > .env \
  && pnpm exec prisma generate \
  && pnpm exec prisma migrate deploy \
  && pnpm db:seed \
  && pnpm build

ENV PORT=3000
EXPOSE 3000
# fresh deterministic demo data on every boot (the free disk is ephemeral anyway)
CMD ["sh", "-c", "pnpm exec prisma migrate deploy && pnpm db:seed && pnpm exec next start -p ${PORT}"]
