#!/bin/bash
# Migration 20261204120000'i YEREL ve geçici bir PostgreSQL 15 sunucusunda dener:
#  1. Eski 4 migration + pilot.sql → döküm → yeni migration → döküm → 8 filtre karşılaştırması
#  2. Geri alma: veri birebir aynı kalır; migration yeniden uygulanabilir
#  3. Tüm migration'lar + seed.sql + senaryolar.sql (OK / HATA sayımı)
# Kullanım: PGPORT=5433 supabase/tests/yerel-dene.sh   (PGHOST varsayılan 127.0.0.1, PGUSER postgres)
# GÜVENLİK: yalnızca localhost'a bağlanır; sm_pilot ve sm_test veritabanlarını silip yeniden kurar.
set -euo pipefail
export PGHOST="${PGHOST:-127.0.0.1}" PGUSER="${PGUSER:-postgres}" PGPORT="${PGPORT:-5432}"
case "$PGHOST" in 127.0.0.1|localhost|::1) ;; *) echo "Yalnızca yerel sunucuda çalışır (PGHOST=$PGHOST)"; exit 2 ;; esac
cd "$(dirname "$0")/../.."
GECICI="$(mktemp -d)"
P() { psql -v ON_ERROR_STOP=1 -q "$@"; }
ESKI=(supabase/migrations/20261106120000_sema.sql supabase/migrations/20261106120100_durum_fonksiyonlari.sql
      supabase/migrations/20261106120200_rls.sql supabase/migrations/20261127120000_kriter_kararlari.sql)
MIG=supabase/migrations/20261204120000_kriter_filtre_tanimlari.sql
GERI=supabase/geri-al/20261204120000_kriter_filtre_tanimlari_geri_al.sql

echo "== 1. Pilot verisiyle migration"
dropdb --if-exists sm_pilot && createdb sm_pilot
P -d sm_pilot -f supabase/tests/supabase-iskelet.sql
for f in "${ESKI[@]}"; do P -d sm_pilot -1 -f "$f"; done
P -d sm_pilot -f supabase/pilot.sql > /dev/null
P -d sm_pilot -Atf supabase/kontrol/veri-dokumu.sql > "$GECICI/once.json"
P -d sm_pilot -1 -f "$MIG"
P -d sm_pilot -Atf supabase/kontrol/veri-dokumu.sql > "$GECICI/sonra.json"
P -d sm_pilot -Atf supabase/kontrol/tanim-dokumu.sql > "$GECICI/tanim.json"
node scripts/filtre-karsilastir.mjs "$GECICI/once.json" "$GECICI/sonra.json" "$GECICI/tanim.json"

echo "== 2. Geri alma ve yeniden uygulama"
P -d sm_pilot -1 -f "$GERI"
P -d sm_pilot -Atf supabase/kontrol/veri-dokumu.sql > "$GECICI/geri.json"
cmp -s "$GECICI/once.json" "$GECICI/geri.json" && echo "Geri alma sonrası veri birebir aynı." || { echo "FARK: geri alma veriyi değiştirdi"; exit 1; }
P -d sm_pilot -1 -f "$MIG"
P -d sm_pilot -Atf supabase/kontrol/veri-dokumu.sql > "$GECICI/sonra2.json"
node scripts/filtre-karsilastir.mjs "$GECICI/once.json" "$GECICI/sonra2.json" "$GECICI/tanim.json" | tail -1

echo "== 3. Senaryolar"
dropdb --if-exists sm_test && createdb sm_test
P -d sm_test -f supabase/tests/supabase-iskelet.sql
for f in supabase/migrations/*.sql; do P -d sm_test -1 -f "$f"; done
P -d sm_test -f supabase/seed.sql > /dev/null
psql -q -d sm_test -f supabase/tests/senaryolar.sql > "$GECICI/senaryo.txt" 2>&1 || true
OK=$(grep -c 'OK  ' "$GECICI/senaryo.txt" || true); HATA=$(grep -c 'HATA' "$GECICI/senaryo.txt" || true)
BEKLENEN=$(grep -c 'beklenen hata' "$GECICI/senaryo.txt" || true); ERR=$(grep -c 'ERROR' "$GECICI/senaryo.txt" || true)
echo "Senaryolar: $OK OK, $HATA HATA; beklenen hata $BEKLENEN, oluşan $ERR"
[ "$HATA" = 0 ] && [ "$BEKLENEN" = "$ERR" ] || { cat "$GECICI/senaryo.txt"; exit 1; }
rm -rf "$GECICI"
echo "Tamam."
