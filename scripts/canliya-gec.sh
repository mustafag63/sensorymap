#!/bin/bash
# Topluluk düzenlemesini veritabanında açar: bağlantıyı dener, yedek alır, üç migration'ı uygular.
# Örnek veriye dokunmaz. Herhangi bir adım hata verirse durur; migration'lar tek işlemde uygulanır
# (biri hata verirse hiçbiri uygulanmaz). Kullanım: bash scripts/canliya-gec.sh
set -uo pipefail
cd "$(dirname "$0")/.." || exit 1
export PATH="/opt/homebrew/opt/libpq/bin:$PATH" PGCONNECT_TIMEOUT=15
dur() { echo; echo "DURDU: $1"; echo "Veritabanında hiçbir şey değişmedi."; exit 1; }
command -v psql >/dev/null && command -v pg_dump >/dev/null || dur "psql bulunamadı."

if [ -z "${DB_URL:-}" ]; then
  echo "Supabase → Connect → Session pooler adresini yapıştır, Enter'a bas (ekranda görünmez):"
  read -rs DB_URL
fi
case "$DB_URL" in
  *'['*|*']'*) dur "Adreste hâlâ [YOUR-PASSWORD] ya da köşeli parantez var; yerine veritabanı şifresini yaz." ;;
  postgres://*|postgresql://*) ;;
  *) dur "Bu bir veritabanı adresi değil; postgresql:// ile başlamalı." ;;
esac
sor() { psql "$DB_URL" -XAtq -v ON_ERROR_STOP=1 -c "$1"; }

echo "1/4 Bağlantı deneniyor…"
n=$(sor "select count(*) from public.mekanlar") || dur "Bağlanılamadı. Adresi ve şifreyi kontrol et."
echo "    Tamam, $n mekân var."

ilk=$(sor "select to_regclass('public.etiket_tanimlari') is not null") || dur "Durum okunamadı."
ikinci=$(sor "select exists (select 1 from pg_proc where proname = 'aralik_kapsar' and pronamespace = 'public'::regnamespace)") || dur "Durum okunamadı."
dosyalar=()
[ "$ilk" = t ] || dosyalar+=(-f supabase/migrations/20261219120000_topluluk.sql)
ucuncu=$(sor "select exists (select 1 from pg_proc where proname = 'alan_kesin' and pronamespace = 'public'::regnamespace)") || dur "Durum okunamadı."
[ "$ikinci" = t ] || dosyalar+=(-f supabase/migrations/20261219180000_aralik_ve_tur.sql)
[ "$ucuncu" = t ] || dosyalar+=(-f supabase/migrations/20261225120000_dogrulamasiz.sql)
if [ ${#dosyalar[@]} -eq 0 ]; then echo "Üç migration da zaten uygulanmış; yapılacak bir şey yok."; exit 0; fi

echo "2/4 Yedek alınıyor…"
klasor="${YEDEK_KLASORU:-$HOME/sensorymap-yedek}"
mkdir -p "$klasor"
yedek="$klasor/yedek-topluluk-oncesi-$(date +%Y%m%d-%H%M%S).sql"
(umask 077; pg_dump "$DB_URL" --schema=public --no-owner -f "$yedek") || dur "Yedek alınamadı."
grep -q "PostgreSQL database dump complete" "$yedek" || dur "Yedek eksik görünüyor."
echo "    Tamam: $yedek"

echo "3/4 Düzenleme açılıyor…"
psql "$DB_URL" -Xq -v ON_ERROR_STOP=1 -1 "${dosyalar[@]}" 2>&1 | grep -E "ERROR|FATAL|pg_cron|connection"
[ "${PIPESTATUS[0]}" -eq 0 ] || dur "Migration hata verdi ve geri alındı. Yukarıdaki satırları Claude'a at."

echo "4/4 Kontrol…"
son=$(sor "select to_regprocedure('public.topluluk_ozeti()') is not null and exists (select 1 from pg_proc where proname = 'aralik_kapsar') and exists (select 1 from pg_proc where proname = 'alan_kesin') and not exists (select 1 from public.alanlar where durum = 'teyitsiz')")
[ "$son" = t ] || { echo "Migration bitti ama kontrol beklenen sonucu vermedi; bu çıktıyı Claude'a at."; exit 1; }
echo
echo "BİTTİ. Siteyi yenile: her satırda \"Düzenle\" görünmeli."
