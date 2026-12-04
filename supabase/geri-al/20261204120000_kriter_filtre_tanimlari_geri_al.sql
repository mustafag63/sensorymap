-- GERİ ALMA: migration 20261204120000_kriter_filtre_tanimlari.sql
-- Bu dosya supabase/migrations klasöründe DEĞİLDİR; supabase db push onu çalıştırmaz.
-- Yalnızca migration'ı geri almak gerekirse, TEK TRANSACTION içinde elle çalıştırılır:
--   psql "$DB_URL" --single-transaction -v ON_ERROR_STOP=1 -f supabase/geri-al/20261204120000_kriter_filtre_tanimlari_geri_al.sql
-- (Supabase SQL Editor'da tüm dosyayı tek seferde çalıştırın; editör tek sorguyu tek transaction'da yürütür.)
--
-- Ne yapar:
--  - Kriter doğrulamasını 27 Kasım'daki sabit listeye (20261127120000) döndürür, CHECK kısıtlarını geri ekler.
--  - kriter_tanimlari, filtre_tanimlari ve degisiklik_kaydi tablolarını SİLER.
--    Panelden yapılan tanım değişiklikleri ve değişiklik kaydı kaybolur: önce dışa aktarın
--    (supabase/kontrol/tanim-dokumu.sql ve select * from degisiklik_kaydi).
--  - binalar, girisler, mekanlar, alanlar, bildirimler satırlarına DOKUNMAZ.
-- Panelden eklenen yeni bir kritere ya da seçeneğe ait değer varsa eski kurallar o satırı kabul etmez;
-- bu durumda hiçbir şey değiştirmeden durur ve satırları listeler.

-- 1. Eski (sabit listeli) doğrulama fonksiyonları — 20261127120000 ile aynı
create or replace function public.gecerli_kriter(p_nesne_turu text, p_alan text, p_deger text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case p_nesne_turu
    when 'giris' then case p_alan
      when 'giris_turu'        then p_deger in ('ana', 'yan', 'erisilebilir_alternatif')
      when 'basamaksiz'        then p_deger in ('var', 'yok')
      when 'esik_cm'           then p_deger ~ '^[0-9]{1,3}(\.[0-9]{1,2})?$'
      when 'kapi_genisligi_cm' then p_deger ~ '^[0-9]{1,3}(\.[0-9]{1,2})?$'
      when 'kapi_tipi'         then p_deger in ('otomatik', 'elle')
      when 'kapi_acilma'       then p_deger in ('kolay', 'agir')
      when 'acik_saatler'      then char_length(btrim(p_deger)) >= 1 and char_length(p_deger) <= 200
      when 'rampa_var'         then p_deger in ('var', 'yok')
      when 'rampa_genislik_cm' then p_deger ~ '^[0-9]{1,3}(\.[0-9]{1,2})?$'
      when 'rampa_egim_yuzde'  then p_deger ~ '^[0-9]{1,3}(\.[0-9]{1,2})?$'
      else false
    end
    when 'mekan' then case p_alan
      when 'asansor_var'         then p_deger in ('var', 'yok', 'gerek_yok')
      when 'asansor_calisiyor'   then p_deger in ('evet', 'hayir')
      when 'asansor_tekerlekli'  then p_deger in ('uygun', 'uygun_degil')
      when 'asansor_kabin'       then char_length(btrim(p_deger)) >= 1 and char_length(p_deger) <= 200
      when 'asansor_kapi_cm'     then p_deger ~ '^[0-9]{1,3}(\.[0-9]{1,2})?$'
      when 'ic_kapi_cm'          then p_deger ~ '^[0-9]{1,3}(\.[0-9]{1,2})?$'
      when 'erisilebilir_wc'     then p_deger in ('var', 'yok')
      when 'gurultu_yogun'       then p_deger in ('sessiz', 'orta', 'gurultulu')
      when 'gurultu_yogun_db'    then p_deger ~ '^[0-9]{1,3}(\.[0-9]{1,2})?$'
      when 'gurultu_sakin'       then p_deger in ('sessiz', 'orta', 'gurultulu')
      when 'muzik'               then p_deger in ('var', 'yok')
      when 'baskin_isik'         then p_deger in ('dogal', 'led', 'floresan', 'los')
      when 'acik_floresan'       then p_deger in ('var', 'yok')
      when 'oturma'              then p_deger in ('seyrek', 'orta', 'sik')
      when 'mobilya_duzeni'      then p_deger in ('acik', 'sik_dizilmis')
      when 'sessiz_alan'         then p_deger in ('var', 'yok')
      when 'alternatif_oturma'   then p_deger in ('var', 'yok')
      else false
    end
    else false
  end;
$$;

create or replace function public.gecerli_kriter_anahtari(p_nesne_turu text, p_alan text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case p_nesne_turu
    when 'giris' then p_alan in ('giris_turu', 'basamaksiz', 'esik_cm', 'kapi_genisligi_cm', 'kapi_tipi', 'kapi_acilma',
                                 'acik_saatler', 'rampa_var', 'rampa_genislik_cm', 'rampa_egim_yuzde')
    when 'mekan' then p_alan in ('asansor_var', 'asansor_calisiyor', 'asansor_tekerlekli', 'asansor_kabin', 'asansor_kapi_cm',
                                 'ic_kapi_cm', 'erisilebilir_wc', 'gurultu_yogun', 'gurultu_yogun_db', 'gurultu_sakin', 'muzik',
                                 'baskin_isik', 'acik_floresan', 'oturma', 'mobilya_duzeni', 'sessiz_alan', 'alternatif_oturma')
    else false
  end;
$$;

-- 2. Ön denetim: eski kurallardan geçmeyen satır varsa dur (transaction geri alınır)
do $$
declare
  hatali text;
begin
  select string_agg(format('  %s #%s: %s.%s = %s', tablo, id, nesne_turu, alan_adi, coalesce(quote_literal(deger), 'null')),
                    E'\n' order by tablo, id)
    into hatali
    from (
      select 'alanlar' as tablo, id, nesne_turu, alan_adi, deger from public.alanlar
      union all
      select 'bildirimler', id, nesne_turu, alan_adi, deger from public.bildirimler
    ) s
   where not public.gecerli_kriter_anahtari(nesne_turu, alan_adi)
      or (deger is not null and not public.gecerli_kriter(nesne_turu, alan_adi, deger))
      or (tablo = 'bildirimler' and alan_adi = 'gurultu_yogun_db');
  if hatali is not null then
    raise exception E'Geri alma durduruldu, hiçbir şey değiştirilmedi. Eski kurallardan geçmeyen satırlar (panelden eklenen kriter/seçenek değerleri):\n%', hatali;
  end if;
end;
$$;

-- 3. Trigger'lar ve fonksiyonlar
drop trigger if exists alan_kontrol on public.alanlar;
drop trigger if exists bildirim_alan_kontrol on public.bildirimler;
drop function if exists public.alan_kontrol();
drop function if exists public.bildirim_alan_kontrol();
drop function if exists public.degisiklik_kaydi_listesi(text, integer);

-- 4. CHECK kısıtları geri gelir (20261106120000 + 20261127120000)
alter table public.alanlar add constraint alanlar_kriter_anahtari_check
  check (public.gecerli_kriter_anahtari(nesne_turu, alan_adi));
alter table public.alanlar add constraint alanlar_kriter_degeri_check
  check (deger is null or public.gecerli_kriter(nesne_turu, alan_adi, deger));
alter table public.bildirimler add constraint bildirimler_kriter_degeri_check
  check (public.gecerli_kriter(nesne_turu, alan_adi, deger));
alter table public.bildirimler add constraint bildirimler_yalniz_ekip_alani_check
  check (alan_adi <> 'gurultu_yogun_db');

-- 5. Tanım tabloları (trigger'ları ve politikaları tabloyla birlikte gider)
drop table if exists public.degisiklik_kaydi;
drop table if exists public.filtre_tanimlari;
drop table if exists public.kriter_tanimlari;
drop function if exists public.kriter_tanim_kontrol();
drop function if exists public.filtre_tanim_kontrol();
drop function if exists public.degisiklik_kaydet();
drop function if exists public.kriteri_kullanan_filtreler(text, text);
drop function if exists public.kriter_deger_sayisi(text, text);
drop function if exists public.sistem_kriteri(text);

-- 6. Supabase CLI'nin migration geçmişi: bu migration uygulanmamış sayılsın
do $$
begin
  if to_regclass('supabase_migrations.schema_migrations') is not null then
    delete from supabase_migrations.schema_migrations where version = '20261204120000';
  end if;
end;
$$;
