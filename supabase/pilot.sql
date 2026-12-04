-- OTOMATİK ÜRETİLDİ: elle düzenlemeyin. Kaynak: src/data/pilotVeri.js → npm run pilot
-- Pilot verisi: 9 bina, 14 giriş, 15 mekân, 28 alan.
-- Konumlar TAHMİNİDİR; panelden düzeltin.
-- Boş veritabanında bir kez çalıştırılır (Supabase SQL Editor). Kayıt varsa hata verip durur.

begin;

do $$
begin
  if exists (select 1 from public.binalar) or exists (select 1 from public.alanlar) then
    raise exception 'Veritabanında kayıt var; pilot.sql yalnızca boş veritabanına yüklenir.';
  end if;
end;
$$;

alter table public.girisler disable trigger user;
alter table public.mekanlar disable trigger user;

insert into public.binalar (id, ad, enlem, boylam, notlar, olusturma) overriding system value values
  (1, 'Kampüs dış alanı', 38.73685, 35.4722, 'Konum tahmini; panelden düzeltilecek.', '2026-11-27T12:00:00+03:00'),
  (2, 'Laboratuvar Binası', 38.73685, 35.473, 'Konum tahmini; panelden düzeltilecek.', '2026-11-27T12:00:00+03:00'),
  (3, 'Fitness Center', 38.73685, 35.4738, 'Konum tahmini; panelden düzeltilecek.', '2026-11-27T12:00:00+03:00'),
  (4, 'Cumhurbaşkanlığı Müzesi ve Kütüphanesi', 38.7375, 35.4722, 'Konum tahmini; panelden düzeltilecek.', '2026-11-27T12:00:00+03:00'),
  (5, 'The House Cafe', 38.7375, 35.473, 'Konum tahmini; panelden düzeltilecek.', '2026-11-27T12:00:00+03:00'),
  (6, 'Çelik', 38.7375, 35.4738, 'A blok = kütüphane, B blok. Konum tahmini; panelden düzeltilecek.', '2026-11-27T12:00:00+03:00'),
  (7, 'Starbucks', 38.73815, 35.4722, 'Konum tahmini; panelden düzeltilecek.', '2026-11-27T12:00:00+03:00'),
  (8, 'Ana Fabrika', 38.73815, 35.473, 'Konum tahmini; panelden düzeltilecek.', '2026-11-27T12:00:00+03:00'),
  (9, 'Büyük Ambar', 38.73815, 35.4738, 'Konum tahmini; panelden düzeltilecek.', '2026-11-27T12:00:00+03:00');

insert into public.girisler (id, bina_id, ad, enlem, boylam, olusturma) overriding system value values
  (1, 1, 'Erkilet güvenlik girişi', 38.73667, 35.47202, '2026-11-27T12:00:00+03:00'),
  (2, 1, 'Sümer güvenlik girişi', 38.73667, 35.4722, '2026-11-27T12:00:00+03:00'),
  (3, 2, 'Ana giriş', 38.73667, 35.47282, '2026-11-27T12:00:00+03:00'),
  (4, 3, 'Ana giriş', 38.73667, 35.47362, '2026-11-27T12:00:00+03:00'),
  (5, 4, 'Ana giriş', 38.73732, 35.47202, '2026-11-27T12:00:00+03:00'),
  (6, 5, 'Ana giriş (müze tarafı)', 38.73732, 35.47282, '2026-11-27T12:00:00+03:00'),
  (7, 6, 'Ana giriş', 38.73732, 35.47362, '2026-11-27T12:00:00+03:00'),
  (8, 7, 'Ana giriş', 38.73797, 35.47202, '2026-11-27T12:00:00+03:00'),
  (9, 8, 'Orta giriş', 38.73797, 35.47282, '2026-11-27T12:00:00+03:00'),
  (10, 8, 'Mobil Cafe girişi', 38.73797, 35.473, '2026-11-27T12:00:00+03:00'),
  (11, 8, 'Yemekhane girişi (QR turnike)', 38.73797, 35.47318, '2026-11-27T12:00:00+03:00'),
  (12, 9, 'Doğu girişi', 38.73797, 35.47362, '2026-11-27T12:00:00+03:00'),
  (13, 9, 'Güneybatı girişi', 38.73797, 35.4738, '2026-11-27T12:00:00+03:00'),
  (14, 9, 'Yemekhane girişi (çorba istasyonu)', 38.73797, 35.47398, '2026-11-27T12:00:00+03:00');

insert into public.mekanlar (id, bina_id, ad, tur, kat, enlem, boylam, foto_url, olusturma) overriding system value values
  (1, 2, 'Lab koridorları / asansör holü', 'diger', 0, 38.73697, 35.47284, null, '2026-11-27T12:00:00+03:00'),
  (2, 3, 'Antrenman salonu', 'diger', 0, 38.73697, 35.47364, null, '2026-11-27T12:00:00+03:00'),
  (3, 4, 'Okuma kütüphanesi', 'kutuphane', 0, 38.73762, 35.47204, null, '2026-11-27T12:00:00+03:00'),
  (4, 5, 'İç salon', 'kafe', 0, 38.73762, 35.47284, null, '2026-11-27T12:00:00+03:00'),
  (5, 5, 'Teras', 'kafe', 0, 38.73762, 35.473, null, '2026-11-27T12:00:00+03:00'),
  (6, 6, 'Kütüphane – okuma salonu (A blok)', 'kutuphane', 0, 38.73762, 35.47364, null, '2026-11-27T12:00:00+03:00'),
  (7, 6, 'Kütüphane – grup çalışma odaları (A blok)', 'calisma_salonu', 1, 38.73762, 35.4738, null, '2026-11-27T12:00:00+03:00'),
  (8, 6, 'Ortak çalışma koridoru (B blok)', 'calisma_salonu', 0, 38.73762, 35.47396, null, '2026-11-27T12:00:00+03:00'),
  (9, 7, 'İç alan', 'kafe', 0, 38.73827, 35.47204, null, '2026-11-27T12:00:00+03:00'),
  (10, 8, 'Koridorlar A–F', 'diger', 0, 38.73827, 35.47284, null, '2026-11-27T12:00:00+03:00'),
  (11, 8, 'Öğrenci çalışma alanı', 'calisma_salonu', 0, 38.73827, 35.473, null, '2026-11-27T12:00:00+03:00'),
  (12, 8, 'Yemekhane', 'yemekhane', 0, 38.73827, 35.47316, null, '2026-11-27T12:00:00+03:00'),
  (13, 9, 'Öğrenci çalışma alanı', 'calisma_salonu', 1, 38.73827, 35.47364, null, '2026-11-27T12:00:00+03:00'),
  (14, 9, 'Gençlik Fabrikası', 'diger', 0, 38.73827, 35.4738, null, '2026-11-27T12:00:00+03:00'),
  (15, 9, 'Yemekhane', 'yemekhane', 0, 38.73827, 35.47396, null, '2026-11-27T12:00:00+03:00');

insert into public.alanlar (id, nesne_turu, nesne_id, alan_adi, deger, durum, kaynak, olcum_zamani, olcum_cihazi, guncelleme) overriding system value values
  (1, 'giris', 7, 'giris_turu', 'ana', 'dogrulanmis', 'ekip', null, null, '2026-11-27T12:00:00+03:00'),
  (2, 'giris', 7, 'basamaksiz', 'var', 'dogrulanmis', 'ekip', null, null, '2026-11-27T12:00:00+03:00'),
  (3, 'giris', 7, 'esik_cm', '0.8', 'dogrulanmis', 'ekip', null, null, '2026-11-27T12:00:00+03:00'),
  (4, 'giris', 7, 'kapi_genisligi_cm', '120', 'dogrulanmis', 'ekip', null, null, '2026-11-27T12:00:00+03:00'),
  (5, 'giris', 7, 'kapi_tipi', 'otomatik', 'dogrulanmis', 'ekip', null, null, '2026-11-27T12:00:00+03:00'),
  (6, 'giris', 7, 'kapi_acilma', 'kolay', 'dogrulanmis', 'ekip', null, null, '2026-11-27T12:00:00+03:00'),
  (7, 'giris', 7, 'acik_saatler', 'Hafta içi 08:00–22:00', 'dogrulanmis', 'ekip', null, null, '2026-11-27T12:00:00+03:00'),
  (8, 'giris', 7, 'rampa_var', 'var', 'dogrulanmis', 'ekip', null, null, '2026-11-27T12:00:00+03:00'),
  (9, 'giris', 7, 'rampa_genislik_cm', '130', 'dogrulanmis', 'ekip', null, null, '2026-11-27T12:00:00+03:00'),
  (10, 'giris', 7, 'rampa_egim_yuzde', '6', 'dogrulanmis', 'ekip', null, null, '2026-11-27T12:00:00+03:00'),
  (11, 'mekan', 6, 'asansor_var', 'gerek_yok', 'dogrulanmis', 'ekip', null, null, '2026-11-27T12:00:00+03:00'),
  (12, 'mekan', 6, 'gurultu_sakin', 'sessiz', 'dogrulanmis', 'ekip', null, null, '2026-11-27T12:00:00+03:00'),
  (13, 'mekan', 6, 'muzik', 'yok', 'dogrulanmis', 'ekip', null, null, '2026-11-27T12:00:00+03:00'),
  (14, 'mekan', 6, 'baskin_isik', 'dogal', 'dogrulanmis', 'ekip', null, null, '2026-11-27T12:00:00+03:00'),
  (15, 'mekan', 6, 'acik_floresan', 'yok', 'dogrulanmis', 'ekip', null, null, '2026-11-27T12:00:00+03:00'),
  (16, 'mekan', 6, 'oturma', 'seyrek', 'dogrulanmis', 'ekip', null, null, '2026-11-27T12:00:00+03:00'),
  (17, 'mekan', 6, 'mobilya_duzeni', 'acik', 'dogrulanmis', 'ekip', null, null, '2026-11-27T12:00:00+03:00'),
  (18, 'mekan', 6, 'sessiz_alan', 'var', 'dogrulanmis', 'ekip', null, null, '2026-11-27T12:00:00+03:00'),
  (19, 'mekan', 6, 'alternatif_oturma', 'var', 'dogrulanmis', 'ekip', null, null, '2026-11-27T12:00:00+03:00'),
  (20, 'mekan', 6, 'erisilebilir_wc', 'var', 'dogrulanmis', 'ekip', null, null, '2026-11-27T12:00:00+03:00'),
  (21, 'mekan', 6, 'gurultu_yogun', 'sessiz', 'dogrulanmis', 'ekip', '2026-11-25T12:30:00+03:00', 'ipad_niosh', '2026-11-27T12:00:00+03:00'),
  (22, 'mekan', 6, 'gurultu_yogun_db', '46.1', 'dogrulanmis', 'ekip', '2026-11-25T12:30:00+03:00', 'ipad_niosh', '2026-11-27T12:00:00+03:00'),
  (23, 'mekan', 8, 'gurultu_yogun', 'orta', 'dogrulanmis', 'ekip', '2026-11-25T12:30:00+03:00', 'ipad_niosh', '2026-11-27T12:00:00+03:00'),
  (24, 'mekan', 8, 'gurultu_yogun_db', '67.9', 'dogrulanmis', 'ekip', '2026-11-25T12:30:00+03:00', 'ipad_niosh', '2026-11-27T12:00:00+03:00'),
  (25, 'mekan', 10, 'gurultu_yogun', 'orta', 'dogrulanmis', 'ekip', '2026-11-25T12:30:00+03:00', 'ipad_niosh', '2026-11-27T12:00:00+03:00'),
  (26, 'mekan', 10, 'gurultu_yogun_db', '68.2', 'dogrulanmis', 'ekip', '2026-11-25T12:30:00+03:00', 'ipad_niosh', '2026-11-27T12:00:00+03:00'),
  (27, 'mekan', 3, 'gurultu_yogun', 'sessiz', 'dogrulanmis', 'ekip', null, 'ipad_niosh', '2026-11-27T12:00:00+03:00'),
  (28, 'mekan', 3, 'gurultu_yogun_db', '44.2', 'dogrulanmis', 'ekip', null, 'ipad_niosh', '2026-11-27T12:00:00+03:00');

alter table public.girisler enable trigger user;
alter table public.mekanlar enable trigger user;

select setval(pg_get_serial_sequence('public.binalar', 'id'), coalesce((select max(id) from public.binalar), 0) + 1, false);
select setval(pg_get_serial_sequence('public.girisler', 'id'), coalesce((select max(id) from public.girisler), 0) + 1, false);
select setval(pg_get_serial_sequence('public.mekanlar', 'id'), coalesce((select max(id) from public.mekanlar), 0) + 1, false);
select setval(pg_get_serial_sequence('public.alanlar', 'id'), coalesce((select max(id) from public.alanlar), 0) + 1, false);

-- Kontrol: 9 / 14 / 15 beklenir.
select (select count(*) from public.binalar) as bina, (select count(*) from public.girisler) as giris,
       (select count(*) from public.mekanlar) as mekan, (select count(*) from public.alanlar) as alan;

commit;
