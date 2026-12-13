#!/usr/bin/env bash
# Menguji migrasi dan logika antrian pada PostgreSQL sementara. Butuh Docker.
set -euo pipefail
cd "$(dirname "$0")/../.."

# Zona waktu server sengaja bukan UTC agar salah konversi waktu ketahuan.
ID="$(docker run -d --rm -e POSTGRES_PASSWORD=test -p 127.0.0.1::5432 postgres:17-alpine -c timezone=America/New_York)"
trap 'docker stop "$ID" >/dev/null' EXIT
for _ in $(seq 60); do
  docker exec "$ID" pg_isready -q -h 127.0.0.1 -U postgres && break
  read -rt 1 <> <(:) || true
done
PORT="$(docker port "$ID" 5432/tcp | head -1 | sed 's/.*://')"

# Menimpa nilai dari .env.local: tes tidak boleh menyentuh database sungguhan.
export DIRECT_URL="postgresql://postgres:test@127.0.0.1:$PORT/postgres"
export DATABASE_URL="$DIRECT_URL"
export BETTER_AUTH_SECRET="rahasia-khusus-pengujian-0123456789abcdef"
export BETTER_AUTH_URL="http://localhost:3000"

npx prisma generate >/dev/null
npx prisma migrate deploy >/dev/null
npx vitest run -c vitest.integration.config.ts
