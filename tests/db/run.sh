#!/usr/bin/env bash
# Menguji migrasi pada PostgreSQL sementara. Butuh PostgreSQL 14+ (initdb, pg_ctl, psql).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
BIN="${PG_BIN:-$(dirname "$(command -v pg_ctl || ls /usr/lib/postgresql/*/bin/pg_ctl | tail -1)")}"
TMP="$(mktemp -d)"
cp "$ROOT/supabase/migrations/0001_init.sql" "$ROOT/tests/db/stub.sql" "$ROOT/tests/db/test.sql" "$TMP/"
AS=()
if [ "$(id -u)" = 0 ]; then chown -R postgres "$TMP"; AS=(runuser -u postgres --); fi
"${AS[@]}" "$BIN/initdb" -D "$TMP/data" -U postgres >/dev/null
"${AS[@]}" "$BIN/pg_ctl" -D "$TMP/data" -o "-k $TMP -c listen_addresses=''" -l "$TMP/log" -w start >/dev/null
trap '"${AS[@]}" "$BIN/pg_ctl" -D "$TMP/data" -w stop >/dev/null; rm -rf "$TMP"' EXIT
P=("${AS[@]}" "$BIN/psql" -h "$TMP" -U postgres -d postgres -X -q -v ON_ERROR_STOP=1)
"${P[@]}" -f "$TMP/stub.sql" -f "$TMP/0001_init.sql" >/dev/null
"${P[@]}" -f "$TMP/test.sql" 2>&1 >/dev/null | sed 's/^.*NOTICE:  //'

# Uji konkurensi: 30 mahasiswa mengambil nomor secara bersamaan.
"${P[@]}" -c "insert into auth.users select gen_random_uuid(), 'c'||i||'@t.id', '{}' from generate_series(1,30) i" >/dev/null
for id in $("${P[@]}" -At -c "select id from auth.users where email like 'c%'"); do
  "${P[@]}" -c "set test.uid='$id'" -c "set role authenticated" -c "select take_ticket(2)" >/dev/null &
done
wait
RESULT=$("${P[@]}" -At -c "select count(*)||'/'||count(distinct seq)||'/'||max(seq) from tickets where service_id=2")
if [ "$RESULT" = "30/30/30" ]; then echo "OK   30 pengambilan bersamaan: nomor unik dan berurutan";
else echo "GAGAL konkurensi: $RESULT"; exit 1; fi
