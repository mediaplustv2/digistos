#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────
#  Voltkey — one-shot local setup
#  Run from the project root:   bash setup.sh
#
#  It will:
#   1. create .env from .env.example (if missing)
#   2. generate AUTH_SECRET / ENCRYPTION_KEY / CRON_SECRET
#   3. install dependencies
#   4. start the Postgres database via Docker
#   5. create tables + seed demo data
#
#  Then you just run:  npm run dev
# ─────────────────────────────────────────────────────────────
set -e

cyan() { printf "\033[36m%s\033[0m\n" "$1"; }
green() { printf "\033[32m%s\033[0m\n" "$1"; }
yellow() { printf "\033[33m%s\033[0m\n" "$1"; }

cyan "⚡ Voltkey setup starting..."

# 1 + 2 — settings file & secrets
if [ ! -f .env ]; then
  cp .env.example .env
  green "Created .env from .env.example"

  AUTH_SECRET=$(openssl rand -base64 32)
  ENCRYPTION_KEY=$(openssl rand -base64 32)
  CRON_SECRET=$(openssl rand -base64 32)

  # portable in-place edit (works on macOS + Linux)
  sed -i.bak "s|^AUTH_SECRET=.*|AUTH_SECRET=${AUTH_SECRET}|" .env
  sed -i.bak "s|^ENCRYPTION_KEY=.*|ENCRYPTION_KEY=${ENCRYPTION_KEY}|" .env
  sed -i.bak "s|^CRON_SECRET=.*|CRON_SECRET=${CRON_SECRET}|" .env
  rm -f .env.bak

  green "Generated AUTH_SECRET, ENCRYPTION_KEY, and CRON_SECRET"
  yellow "→ Open .env and set ADMIN_EMAIL and ADMIN_PASSWORD before seeding (optional but recommended)."
else
  yellow ".env already exists — leaving it untouched."
fi

# 3 — dependencies
cyan "Installing dependencies (npm install)..."
npm install

# 4 — database
cyan "Starting PostgreSQL via Docker..."
docker compose up -d

# give Postgres a moment to accept connections
sleep 4

# 5 — schema + seed
cyan "Creating database tables..."
npx prisma migrate dev --name init

cyan "Seeding demo data..."
npm run db:seed

green "✅ Done!  Now run:  npm run dev"
green "   Store:  http://localhost:3000"
green "   Admin:  http://localhost:3000/admin"
