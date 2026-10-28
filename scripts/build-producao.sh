#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
# Build não aplica migrações e não faz seed/conexão ao banco.
npm ci --include=dev --prefix backend
npm ci --include=dev --prefix frontend
(cd backend && npx prisma generate && npm run build)
npm run build --prefix frontend
node scripts/verificar-bundle.cjs
