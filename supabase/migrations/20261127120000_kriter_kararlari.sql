-- Ekibin kriter kararları (2026-11-27). Ayrıntı: docs/KARARLAR.md "2026-11-27".
--  - Rampa yalnızca var / yok; rampa_durumu kaldırıldı.
--  - Işık: gun_isigi, yapay_isik, dogal_aydinlik_alan yerine baskin_isik (dogal / led / floresan / los);
--    acik_floresan (var / yok) aynen kalır.
--  - Gürültü: yoğun saat için sayısal ölçüm gurultu_yogun_db (dB). Yalnızca ekip girer.
--  - Ölçüm cihazına ipad_niosh (iPad + NIOSH SLM, kalibrasyon referansı) eklendi.
-- src/data/kriterler.js ile aynı liste; değişince ikisi birlikte güncellenir
-- (src/lib/kriterler.test.js her fonksiyonun SON tanımını karşılaştırır).

-- ---------------------------------------------------------------
-- 1. Kaldırılan alan ve değerlere ait kayıtlar. Önce bunlar silinir,
--    yoksa yeni doğrulama fonksiyonları eski satırlarla çelişir.
--    Teyitler bildirimlerle birlikte silinir (on delete cascade).
-- ---------------------------------------------------------------
delete from public.bildirimler
 where alan_adi in ('rampa_durumu', 'gun_isigi', 'yapay_isik', 'dogal_aydinlik_alan')
    or (alan_adi = 'rampa_var' and deger = 'gerek_yok');

delete from public.alanlar
 where alan_adi in ('rampa_durumu', 'gun_isigi', 'yapay_isik', 'dogal_aydinlik_alan')
    or (alan_adi = 'rampa_var' and deger = 'gerek_yok');

-- ---------------------------------------------------------------
-- 2. Kriter doğrulaması (yeni liste)
-- ---------------------------------------------------------------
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

-- ---------------------------------------------------------------
-- 3. Ölçüm cihazı: iPad + NIOSH SLM (kalibrasyon referansı) eklendi
-- ---------------------------------------------------------------
alter table public.alanlar drop constraint if exists alanlar_olcum_cihazi_check;
alter table public.alanlar add constraint alanlar_olcum_cihazi_check
  check (olcum_cihazi in ('ses_modulu', 'spl_metre', 'ipad_niosh'));

-- ---------------------------------------------------------------
-- 4. Sayısal gürültü ölçümünü yalnızca ekip girer; kullanıcı bildirimi kabul edilmez.
-- ---------------------------------------------------------------
alter table public.bildirimler add constraint bildirimler_yalniz_ekip_alani_check
  check (alan_adi <> 'gurultu_yogun_db');
