-- GEÇİCİ ÖRNEK VERİ (ORNEK_VERI_2026-12-11): ekip tasarımı dolu haliyle görsün diye 14 pilot
-- mekâna ve girişlerine VARSAYIMSAL değerler. Gerçek ölçüm değildir. Silmek için:
--   psql "$DB_URL" -f supabase/kontrol/ornek-veri-sil.sql
--
-- İşaret: alanlar tablosunda not alanı yok, kaynak yalnızca 'ekip'/'kullanici' alır. Bu yüzden her
-- örnek satırın `guncelleme` değeri aynı ayırt edici zaman damgasıdır:
--   2026-12-11 11:11:11.201211+00  (panel bu sütunu istemciden yazar; başka satırda yoktur)
--
-- Güvenlik:
--  - Panelin yolu kullanılır: authenticated rolü + ekip üyesinin kimliği → RLS ("ekip ekler") ve
--    alan_kontrol trigger'ı devrede. RLS ya da trigger kapatılmaz. Durum panelde "Yerinde
--    doğrulandı" işaretliymiş gibi 'dogrulanmis' ya da işaretsizmiş gibi 'teyitsiz' yazılır.
--  - Yalnızca BOŞ alanlara yazar (on conflict do nothing): mevcut gerçek değerlere dokunmaz.
--  - Tek transaction; damga önceden kullanılmışsa hiçbir şey yazmadan durur.
-- Kullanım: psql "$DB_URL" -v ON_ERROR_STOP=1 [-v ekip=<ekip üyesi uuid>] -f supabase/kontrol/ornek-veri-ekle.sql
\set ON_ERROR_STOP on
\if :{?ekip}
\else
  \set ekip ''
\endif

begin;

do $$
begin
  if exists (select 1 from public.alanlar where guncelleme = '2026-12-11 11:11:11.201211+00') then
    raise exception 'Örnek veri damgası zaten kullanılıyor; önce ornek-veri-sil.sql çalıştırın.';
  end if;
end $$;

-- Panelde giriş yapmış ekip üyesi gibi (auth.uid() → ekip üyesi).
select set_config('request.jwt.claim.sub', coalesce(nullif(:'ekip', ''), (select kullanici_id::text from public.ekip_uyeleri order by eklenme, kullanici_id limit 1)), true) as ekip_uyesi;
select set_config('request.jwt.claims', json_build_object('sub', current_setting('request.jwt.claim.sub'), 'role', 'authenticated')::text, true);
set local role authenticated;

do $$
begin
  if not public.ekip_mi() then
    raise exception 'Kimlik bir ekip üyesi değil; RLS yazmaya izin vermez.';
  end if;
end $$;

with yeni (nesne_turu, nesne_id, alan_adi, deger, durum) as (
  values
    -- Laboratuvar Binası, Ana giriş (3): rampa var, basamaksız bilgisi YOK (veri yok örneği)
    ('giris', 3, 'giris_turu', 'ana', 'dogrulanmis'),
    ('giris', 3, 'rampa_var', 'var', 'dogrulanmis'),
    ('giris', 3, 'kapi_genisligi_cm', '110', 'dogrulanmis'),
    ('giris', 3, 'kapi_tipi', 'otomatik', 'dogrulanmis'),
    -- Müze ve Kütüphanesi, Ana giriş (5): doğrulanmış basamaksız
    ('giris', 5, 'giris_turu', 'ana', 'dogrulanmis'),
    ('giris', 5, 'basamaksiz', 'var', 'dogrulanmis'),
    ('giris', 5, 'esik_cm', '0.5', 'dogrulanmis'),
    ('giris', 5, 'kapi_genisligi_cm', '140', 'dogrulanmis'),
    ('giris', 5, 'rampa_var', 'yok', 'dogrulanmis'),
    ('giris', 5, 'kapi_tipi', 'otomatik', 'dogrulanmis'),
    -- The House Cafe, Ana giriş (6): basamaksız TEYİTSİZ, dar kapı (uyarı örneği)
    ('giris', 6, 'giris_turu', 'ana', 'dogrulanmis'),
    ('giris', 6, 'basamaksiz', 'var', 'teyitsiz'),
    ('giris', 6, 'kapi_genisligi_cm', '85', 'dogrulanmis'),
    ('giris', 6, 'kapi_tipi', 'elle', 'teyitsiz'),
    -- Starbucks, Ana giriş (8): doğrulanmış basamaksız
    ('giris', 8, 'giris_turu', 'ana', 'dogrulanmis'),
    ('giris', 8, 'basamaksiz', 'var', 'dogrulanmis'),
    ('giris', 8, 'esik_cm', '1', 'dogrulanmis'),
    ('giris', 8, 'kapi_genisligi_cm', '95', 'dogrulanmis'),
    ('giris', 8, 'kapi_tipi', 'elle', 'dogrulanmis'),
    ('giris', 8, 'kapi_acilma', 'agir', 'teyitsiz'),
    -- Ana Fabrika, Orta giriş (9) ve Yemekhane girişi (11): basamaksız teyitsiz / yok
    ('giris', 9, 'giris_turu', 'ana', 'dogrulanmis'),
    ('giris', 9, 'basamaksiz', 'var', 'teyitsiz'),
    ('giris', 9, 'kapi_genisligi_cm', '180', 'dogrulanmis'),
    ('giris', 11, 'giris_turu', 'yan', 'dogrulanmis'),
    ('giris', 11, 'basamaksiz', 'yok', 'dogrulanmis'),
    -- Büyük Ambar (12, 13, 14): hiçbir giriş basamaksız değil (uygun değil örneği); 13'te rampa var
    ('giris', 12, 'giris_turu', 'ana', 'dogrulanmis'),
    ('giris', 12, 'basamaksiz', 'yok', 'dogrulanmis'),
    ('giris', 12, 'rampa_var', 'yok', 'dogrulanmis'),
    ('giris', 13, 'giris_turu', 'yan', 'dogrulanmis'),
    ('giris', 13, 'basamaksiz', 'yok', 'dogrulanmis'),
    ('giris', 13, 'rampa_var', 'var', 'dogrulanmis'),
    ('giris', 13, 'rampa_genislik_cm', '90', 'dogrulanmis'),
    ('giris', 13, 'rampa_egim_yuzde', '9.5', 'dogrulanmis'),
    ('giris', 14, 'giris_turu', 'yan', 'dogrulanmis'),
    ('giris', 14, 'basamaksiz', 'yok', 'dogrulanmis'),

    -- 1 Lab koridorları / asansör holü
    ('mekan', 1, 'asansor_var', 'gerek_yok', 'dogrulanmis'),
    ('mekan', 1, 'gurultu_yogun', 'orta', 'dogrulanmis'),
    ('mekan', 1, 'baskin_isik', 'led', 'dogrulanmis'),
    ('mekan', 1, 'acik_floresan', 'var', 'dogrulanmis'),
    ('mekan', 1, 'oturma', 'orta', 'teyitsiz'),
    -- 2 Antrenman salonu: HİÇ VERİ YOK (Fitness Center girişi de boş)
    -- 3 Müze okuma kütüphanesi (gerçek gürültü değerine dokunulmaz)
    ('mekan', 3, 'asansor_var', 'gerek_yok', 'dogrulanmis'),
    ('mekan', 3, 'baskin_isik', 'dogal', 'dogrulanmis'),
    ('mekan', 3, 'acik_floresan', 'yok', 'dogrulanmis'),
    ('mekan', 3, 'oturma', 'seyrek', 'dogrulanmis'),
    ('mekan', 3, 'gurultu_sakin', 'sessiz', 'dogrulanmis'),
    -- 4 House Cafe iç salon
    ('mekan', 4, 'gurultu_yogun', 'orta', 'dogrulanmis'),
    ('mekan', 4, 'baskin_isik', 'led', 'dogrulanmis'),
    ('mekan', 4, 'oturma', 'sik', 'dogrulanmis'),
    ('mekan', 4, 'muzik', 'var', 'dogrulanmis'),
    ('mekan', 4, 'acik_floresan', 'yok', 'teyitsiz'),
    -- 5 House Cafe teras
    ('mekan', 5, 'gurultu_yogun', 'sessiz', 'teyitsiz'),
    ('mekan', 5, 'baskin_isik', 'dogal', 'dogrulanmis'),
    ('mekan', 5, 'oturma', 'seyrek', 'teyitsiz'),
    -- 7 Çelik grup çalışma odaları (1. kat): çalışan asansör; 49,5 dB "sınıra yakın" örneği
    ('mekan', 7, 'asansor_var', 'var', 'dogrulanmis'),
    ('mekan', 7, 'asansor_calisiyor', 'evet', 'dogrulanmis'),
    ('mekan', 7, 'gurultu_yogun', 'sessiz', 'dogrulanmis'),
    ('mekan', 7, 'gurultu_yogun_db', '49.5', 'dogrulanmis'),
    ('mekan', 7, 'baskin_isik', 'led', 'dogrulanmis'),
    ('mekan', 7, 'acik_floresan', 'yok', 'dogrulanmis'),
    ('mekan', 7, 'oturma', 'orta', 'dogrulanmis'),
    -- 8 Çelik B blok koridor (gerçek gürültü değerine dokunulmaz)
    ('mekan', 8, 'baskin_isik', 'dogal', 'teyitsiz'),
    ('mekan', 8, 'oturma', 'orta', 'dogrulanmis'),
    -- 9 Starbucks iç alan
    ('mekan', 9, 'asansor_var', 'gerek_yok', 'dogrulanmis'),
    ('mekan', 9, 'gurultu_yogun', 'orta', 'dogrulanmis'),
    ('mekan', 9, 'baskin_isik', 'los', 'dogrulanmis'),
    ('mekan', 9, 'acik_floresan', 'yok', 'dogrulanmis'),
    ('mekan', 9, 'oturma', 'sik', 'dogrulanmis'),
    ('mekan', 9, 'muzik', 'var', 'dogrulanmis'),
    -- 10 Ana Fabrika koridorlar (gerçek gürültü değerine dokunulmaz)
    ('mekan', 10, 'baskin_isik', 'floresan', 'dogrulanmis'),
    ('mekan', 10, 'acik_floresan', 'var', 'dogrulanmis'),
    -- 11 Ana Fabrika öğrenci çalışma alanı: gürültü bilgisi YOK
    ('mekan', 11, 'baskin_isik', 'dogal', 'dogrulanmis'),
    ('mekan', 11, 'oturma', 'orta', 'dogrulanmis'),
    ('mekan', 11, 'acik_floresan', 'yok', 'teyitsiz'),
    -- 12 Ana Fabrika yemekhane: gürültülü
    ('mekan', 12, 'gurultu_yogun', 'gurultulu', 'dogrulanmis'),
    ('mekan', 12, 'gurultu_yogun_db', '74', 'dogrulanmis'),
    ('mekan', 12, 'baskin_isik', 'floresan', 'dogrulanmis'),
    ('mekan', 12, 'oturma', 'sik', 'dogrulanmis'),
    -- 13 Büyük Ambar öğrenci çalışma alanı (1. kat): asansör çalışmıyor
    ('mekan', 13, 'asansor_var', 'var', 'dogrulanmis'),
    ('mekan', 13, 'asansor_calisiyor', 'hayir', 'dogrulanmis'),
    ('mekan', 13, 'gurultu_yogun', 'sessiz', 'dogrulanmis'),
    ('mekan', 13, 'baskin_isik', 'dogal', 'dogrulanmis'),
    ('mekan', 13, 'oturma', 'seyrek', 'dogrulanmis'),
    -- 14 Gençlik Fabrikası
    ('mekan', 14, 'gurultu_yogun', 'orta', 'teyitsiz'),
    ('mekan', 14, 'baskin_isik', 'led', 'dogrulanmis'),
    ('mekan', 14, 'oturma', 'orta', 'dogrulanmis'),
    -- 15 Büyük Ambar yemekhane
    ('mekan', 15, 'gurultu_yogun', 'gurultulu', 'dogrulanmis'),
    ('mekan', 15, 'baskin_isik', 'floresan', 'dogrulanmis'),
    ('mekan', 15, 'oturma', 'sik', 'dogrulanmis')
),
eklenen as (
  insert into public.alanlar (nesne_turu, nesne_id, alan_adi, deger, durum, kaynak, guncelleme)
  select nesne_turu, nesne_id, alan_adi, deger, durum, 'ekip', '2026-12-11 11:11:11.201211+00' from yeni
  on conflict (nesne_turu, nesne_id, alan_adi) do nothing
  returning 1
)
select (select count(*) from yeni) as istenen, (select count(*) from eklenen) as eklenen;

commit;
