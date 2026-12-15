#!/usr/bin/env bash
# What Vercel runs to build: update the database, optionally create the first admin, then build the app.
# The database is only touched on production builds. Preview builds (pull requests) have no database settings
# and must never change the live database, so they just build the app.
set -euo pipefail
cd "$(dirname "$0")/.."

if [ "${VERCEL_ENV:-production}" = "production" ]; then
  npx tsx scripts/migrate.ts

  # First deploy only: if ADMIN_PASSWORD is set in Vercel, create the admin account (does nothing if it already exists).
  if [ -n "${ADMIN_PASSWORD:-}" ]; then
    npx tsx prisma/seed.ts
  fi
else
  echo "Skipping database steps on a ${VERCEL_ENV} build."
fi

npx next build
