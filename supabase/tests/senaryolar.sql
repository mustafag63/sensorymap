\set ON_ERROR_STOP 0
\set VERBOSITY terse
-- Yardımcı: koşul doğruysa OK, değilse HATA yazdırır.
create or replace function pg_temp.kontrol(ad text, kosul boolean) returns void language plpgsql as
$$ begin raise notice '% %', case when kosul then 'OK  ' else 'HATA' end, ad; end $$;

\echo '--- 1. Seed sonrası sayılar'
select pg_temp.kontrol('2 bina, 4 giriş, 5 mekân',
  (select count(*) from binalar) = 2 and (select count(*) from girisler) = 4 and (select count(*) from mekanlar) = 5);
select pg_temp.kontrol('üç durum da var',
  (select count(distinct durum) from alanlar) = 3);
select pg_temp.kontrol('seed sonrası yeni id çakışmıyor (sequence)', nextval(pg_get_serial_sequence('public.binalar','id')) = 3);

\echo '--- 2. Anonim rol (giriş yapmamış): okur, bildirim ekleyemez'
set role anon;
select pg_temp.kontrol('anon binaları okur', (select count(*) from binalar) = 2);
\echo '  beklenen hata ↓'
insert into bildirimler (nesne_turu, nesne_id, alan_adi, deger) values ('mekan', 5, 'oturma', 'seyrek');
insert into hata_bildirimleri (nesne_turu, nesne_id, aciklama) values ('mekan', 1, 'test');
select pg_temp.kontrol('anon hata bildirimlerini okuyamaz', (select count(*) from hata_bildirimleri) = 0);
reset role;
select pg_temp.kontrol('anon hata bildirimi ekledi', (select count(*) from hata_bildirimleri) = 2);

\echo '--- 3. Kullanıcı U1 bildirim yapar → teyitsiz'
set role authenticated;
set request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
insert into bildirimler (nesne_turu, nesne_id, alan_adi, deger) values ('mekan', 5, 'oturma', 'seyrek');
\echo '  beklenen hata (başkası adına) ↓'
insert into bildirimler (nesne_turu, nesne_id, alan_adi, deger, anonim_id)
  values ('mekan', 5, 'baskin_isik', 'dogal', '22222222-2222-4222-8222-222222222222');
\echo '  beklenen hata (geçersiz değer) ↓'
insert into bildirimler (nesne_turu, nesne_id, alan_adi, deger) values ('mekan', 5, 'oturma', 'kalabalik');
\echo '  beklenen hata (olmayan mekân) ↓'
insert into bildirimler (nesne_turu, nesne_id, alan_adi, deger) values ('mekan', 999, 'oturma', 'seyrek');
\echo '  beklenen hata (istemci alanlar tablosuna yazamaz) ↓'
insert into alanlar (nesne_turu, nesne_id, alan_adi, deger, durum) values ('mekan', 5, 'baskin_isik', 'dogal', 'dogrulanmis');
update alanlar set durum = 'dogrulanmis' where nesne_turu = 'mekan' and nesne_id = 5;
select pg_temp.kontrol('U1 için kendi=true', (select kendi from bekleyen_bildirimler() where nesne_id = 5 and alan_adi = 'oturma'));
reset role;
select pg_temp.kontrol('mekan5.oturma = seyrek, teyitsiz, kullanici',
  exists (select 1 from alanlar where nesne_turu='mekan' and nesne_id=5 and alan_adi='oturma'
          and deger='seyrek' and durum='teyitsiz' and kaynak='kullanici'));

\echo '--- 4. Teyit kuralları'
set role authenticated;
\echo '  beklenen hata (kendi bildirimi) ↓'
insert into teyitler (bildirim_id) select id from bekleyen_bildirimler() where nesne_id = 5 and alan_adi = 'oturma';
set request.jwt.claim.sub = '22222222-2222-4222-8222-222222222222';
insert into teyitler (bildirim_id) select id from bekleyen_bildirimler() where nesne_id = 5 and alan_adi = 'oturma';
\echo '  beklenen hata (aynı kişi ikinci kez) ↓'
insert into teyitler (bildirim_id) select id from bekleyen_bildirimler() where nesne_id = 5 and alan_adi = 'oturma';
select pg_temp.kontrol('U2 teyit_ettim=true, sayı=1',
  (select teyit_ettim and teyit_sayisi = 1 from bekleyen_bildirimler() where nesne_id = 5 and alan_adi = 'oturma'));
reset role;
select pg_temp.kontrol('1 teyitte hâlâ teyitsiz',
  (select durum from alanlar where nesne_turu='mekan' and nesne_id=5 and alan_adi='oturma') = 'teyitsiz');
set role authenticated;
set request.jwt.claim.sub = '33333333-3333-4333-8333-333333333333';
insert into teyitler (bildirim_id) select id from bekleyen_bildirimler() where nesne_id = 5 and alan_adi = 'oturma';
reset role;
select pg_temp.kontrol('2 bağımsız teyit → dogrulanmis',
  (select durum from alanlar where nesne_turu='mekan' and nesne_id=5 and alan_adi='oturma') = 'dogrulanmis');
select pg_temp.kontrol('bildirim artık bekleyenlerde değil',
  not exists (select 1 from bekleyen_bildirimler() where nesne_id = 5 and alan_adi = 'oturma'));

\echo '--- 5. Seed’deki bildirim 1 (açıkta floresan, 1 teyitli) tek teyitle doğrulanır'
set role authenticated;
insert into teyitler (bildirim_id) values (1);
reset role;
select pg_temp.kontrol('mekan2.acik_floresan dogrulanmis',
  (select durum from alanlar where nesne_turu='mekan' and nesne_id=2 and alan_adi='acik_floresan') = 'dogrulanmis');

\echo '--- 6. Çelişen bildirim doğrulanmış değeri silmez, 2 teyitle yer değiştirir'
select pg_temp.kontrol('mekan4.baskin_isik başta dogal/dogrulanmis (seed itirazı)',
  (select deger || '/' || durum from alanlar where nesne_turu='mekan' and nesne_id=4 and alan_adi='baskin_isik') = 'dogal/dogrulanmis');
set role authenticated;
set request.jwt.claim.sub = '44444444-4444-4444-8444-444444444444';
insert into bildirimler (nesne_turu, nesne_id, alan_adi, deger) values ('mekan', 1, 'baskin_isik', 'led');
reset role;
select pg_temp.kontrol('çelişen bildirim mekan1.baskin_isik değerini değiştirmedi',
  (select deger || '/' || durum from alanlar where nesne_turu='mekan' and nesne_id=1 and alan_adi='baskin_isik') = 'dogal/dogrulanmis');
set role authenticated;
set request.jwt.claim.sub = '55555555-5555-4555-8555-555555555555';
insert into teyitler (bildirim_id) select id from bekleyen_bildirimler() where nesne_id = 1 and alan_adi = 'baskin_isik';
set request.jwt.claim.sub = '66666666-6666-4666-8666-666666666666';
insert into teyitler (bildirim_id) select id from bekleyen_bildirimler() where nesne_id = 1 and alan_adi = 'baskin_isik';
reset role;
select pg_temp.kontrol('2 teyitten sonra mekan1.baskin_isik = led/dogrulanmis',
  (select deger || '/' || durum from alanlar where nesne_turu='mekan' and nesne_id=1 and alan_adi='baskin_isik') = 'led/dogrulanmis');

\echo '--- 7. Doğrulanmış değerle aynı bildirim hemen sonuçlanır'
set role authenticated;
insert into bildirimler (nesne_turu, nesne_id, alan_adi, deger) values ('mekan', 1, 'oturma', 'seyrek');
reset role;
select pg_temp.kontrol('aynı değer → bildirim dogrulandi',
  (select durum from bildirimler where nesne_id = 1 and alan_adi = 'oturma' order by id desc limit 1) = 'dogrulandi');

\echo '--- 8. Gürültü bildirimi ölçüm zamanını kaydeder, cihazı boş bırakır'
set role authenticated;
insert into bildirimler (nesne_turu, nesne_id, alan_adi, deger) values ('mekan', 5, 'gurultu_yogun', 'orta');
reset role;
select pg_temp.kontrol('olcum_zamani dolu, olcum_cihazi boş',
  (select olcum_zamani is not null and olcum_cihazi is null from alanlar where nesne_turu='mekan' and nesne_id=5 and alan_adi='gurultu_yogun'));

\echo '--- 8b. Yeni kriterler: ondalık sayı, eski anahtarlar geçersiz'
set role authenticated;
insert into bildirimler (nesne_turu, nesne_id, alan_adi, deger) values ('giris', 4, 'esik_cm', '1.3');
\echo '  beklenen hata (virgüllü sayı) ↓'
insert into bildirimler (nesne_turu, nesne_id, alan_adi, deger) values ('giris', 4, 'esik_cm', '1,3');
\echo '  beklenen hata (eski "isik" anahtarı artık yok) ↓'
insert into bildirimler (nesne_turu, nesne_id, alan_adi, deger) values ('mekan', 4, 'isik', 'dogal');
\echo '  beklenen hata (eski "rampa" anahtarı artık yok) ↓'
insert into bildirimler (nesne_turu, nesne_id, alan_adi, deger) values ('giris', 4, 'rampa', 'uygun');
reset role;
select pg_temp.kontrol('giris4.esik_cm = 1.3 teyitsiz',
  (select deger || '/' || durum from alanlar where nesne_turu='giris' and nesne_id=4 and alan_adi='esik_cm') = '1.3/teyitsiz');
select pg_temp.kontrol('seed: doğrulanmış rampalı giriş, çalışmayan asansör ve bilgi olarak tekerlekli uygunluğu var',
  exists (select 1 from alanlar where nesne_turu='giris' and alan_adi='rampa_var' and deger='var' and durum='dogrulanmis')
  and exists (select 1 from alanlar where nesne_turu='mekan' and alan_adi='asansor_calisiyor' and deger='hayir')
  and exists (select 1 from alanlar where nesne_turu='mekan' and alan_adi='asansor_tekerlekli' and deger='uygun_degil'));
select pg_temp.kontrol('seed: sayısal gürültü ölçümleri iPad + NIOSH ile kaydedilmiş (42 ve 49 dB)',
  (select string_agg(deger, ',' order by nesne_id) from alanlar where alan_adi='gurultu_yogun_db' and olcum_cihazi='ipad_niosh') = '42,49');

\echo '--- 8c. 2026-11-27 kararları: kaldırılan alanlar, yeni ışık alanı, yalnızca ekip ölçümü'
set role authenticated;
set request.jwt.claim.sub = '77777777-7777-4777-8777-777777777777';
\echo '  beklenen hata (rampa yalnızca var/yok) ↓'
insert into bildirimler (nesne_turu, nesne_id, alan_adi, deger) values ('giris', 4, 'rampa_var', 'gerek_yok');
\echo '  beklenen hata (rampa_durumu kaldırıldı) ↓'
insert into bildirimler (nesne_turu, nesne_id, alan_adi, deger) values ('giris', 4, 'rampa_durumu', 'uygun');
\echo '  beklenen hata (gun_isigi kaldırıldı) ↓'
insert into bildirimler (nesne_turu, nesne_id, alan_adi, deger) values ('mekan', 5, 'gun_isigi', 'var');
\echo '  beklenen hata (yapay_isik kaldırıldı) ↓'
insert into bildirimler (nesne_turu, nesne_id, alan_adi, deger) values ('mekan', 5, 'yapay_isik', 'led');
\echo '  beklenen hata (kullanıcı sayısal gürültü ölçümü bildiremez) ↓'
insert into bildirimler (nesne_turu, nesne_id, alan_adi, deger) values ('mekan', 5, 'gurultu_yogun_db', '45');
insert into bildirimler (nesne_turu, nesne_id, alan_adi, deger) values ('mekan', 5, 'baskin_isik', 'los');
insert into bildirimler (nesne_turu, nesne_id, alan_adi, deger) values ('mekan', 5, 'acik_floresan', 'var');
insert into bildirimler (nesne_turu, nesne_id, alan_adi, deger) values ('giris', 4, 'rampa_var', 'yok');
reset role;
select pg_temp.kontrol('kaldırılan alan/değer ve kullanıcı dB bildirimi kaydedilmedi',
  not exists (select 1 from bildirimler where alan_adi in ('rampa_durumu', 'gun_isigi', 'yapay_isik', 'gurultu_yogun_db')
                 or (alan_adi = 'rampa_var' and deger = 'gerek_yok')));
select pg_temp.kontrol('mekan5.baskin_isik = los/teyitsiz',
  (select deger || '/' || durum from alanlar where nesne_turu='mekan' and nesne_id=5 and alan_adi='baskin_isik') = 'los/teyitsiz');
select pg_temp.kontrol('mekan5.acik_floresan = var/teyitsiz (alan aynen kaldı)',
  (select deger || '/' || durum from alanlar where nesne_turu='mekan' and nesne_id=5 and alan_adi='acik_floresan') = 'var/teyitsiz');
select pg_temp.kontrol('giris4.rampa_var = yok/teyitsiz',
  (select deger || '/' || durum from alanlar where nesne_turu='giris' and nesne_id=4 and alan_adi='rampa_var') = 'yok/teyitsiz');
select pg_temp.kontrol('seed: ölçüm cihazı kaydedilmiş',
  (select count(*) from alanlar where olcum_cihazi is not null) > 0);

\echo '--- 9. Ekip üyesi yazar, ekip olmayan yazamaz'
insert into auth.users values ('99999999-9999-4999-8999-999999999999');
insert into ekip_uyeleri (kullanici_id) values ('99999999-9999-4999-8999-999999999999');
set role authenticated;
\echo '  beklenen hata (ekip değil) ↓'
insert into binalar (ad, enlem, boylam) values ('Yetkisiz', 38.7, 35.4);
set request.jwt.claim.sub = '99999999-9999-4999-8999-999999999999';
select pg_temp.kontrol('ekip_mi() = true', ekip_mi());
insert into binalar (ad, enlem, boylam) values ('Ekip binası', 38.7, 35.4);
insert into alanlar (nesne_turu, nesne_id, alan_adi, deger, durum, kaynak, olcum_zamani, olcum_cihazi)
  values ('mekan', 5, 'gurultu_sakin', 'sessiz', 'dogrulanmis', 'ekip', now(), 'spl_metre')
  on conflict (nesne_turu, nesne_id, alan_adi) do update set deger = excluded.deger, durum = excluded.durum;
insert into alanlar (nesne_turu, nesne_id, alan_adi, deger, durum, kaynak, olcum_zamani, olcum_cihazi)
  values ('mekan', 5, 'gurultu_yogun_db', '46.5', 'dogrulanmis', 'ekip', now(), 'ipad_niosh');
\echo '  beklenen hata (tanımsız ölçüm cihazı) ↓'
insert into alanlar (nesne_turu, nesne_id, alan_adi, deger, durum, kaynak, olcum_zamani, olcum_cihazi)
  values ('mekan', 4, 'gurultu_yogun_db', '50', 'dogrulanmis', 'ekip', now(), 'baska_cihaz');
select pg_temp.kontrol('ekip hata bildirimlerini okur', (select count(*) from hata_bildirimleri) = 2);
update hata_bildirimleri set cozuldu = true where id = 1;
\echo '  beklenen hata (veri_yok iken değer olamaz) ↓'
insert into alanlar (nesne_turu, nesne_id, alan_adi, deger, durum) values ('mekan', 5, 'sessiz_alan', 'var', 'veri_yok');
reset role;
select pg_temp.kontrol('ekip binası eklendi', exists (select 1 from binalar where ad = 'Ekip binası'));
select pg_temp.kontrol('ekip iPad + NIOSH ile sayısal ölçüm girdi; tanımsız cihaz reddedildi',
  exists (select 1 from alanlar where nesne_turu='mekan' and nesne_id=5 and alan_adi='gurultu_yogun_db' and olcum_cihazi='ipad_niosh')
  and not exists (select 1 from alanlar where olcum_cihazi = 'baska_cihaz'));

\echo '--- 10. Mekân silinince bağlı kayıtlar temizlenir'
delete from mekanlar where id = 5;
select pg_temp.kontrol('mekan5 alan/bildirim kalmadı',
  not exists (select 1 from alanlar where nesne_turu='mekan' and nesne_id=5)
  and not exists (select 1 from bildirimler where nesne_turu='mekan' and nesne_id=5));

-- =====================================================================
-- 11. Kriter ve filtre tanımları (migration 20261204120000): bozulma koruması
--     Mesajlar src/lib/tanimKorumasi.js / sabitler.js (METIN.koruma) ile birebir aynı olmalı.
-- =====================================================================
-- Yardımcı: sorgu hata verirse hata mesajını, vermezse null döndürür.
create or replace function pg_temp.hata(sorgu text) returns text language plpgsql as
$$ begin execute sorgu; return null; exception when others then return sqlerrm; end $$;

\echo '--- 11a. Başlangıç tanımları ve okuma'
select pg_temp.kontrol('27 kriter, 8 filtre, tümü aktif; değişiklik kaydı boş',
  (select count(*) from kriter_tanimlari where aktif) = 27 and (select count(*) from filtre_tanimlari where aktif) = 8
  and (select count(*) from degisiklik_kaydi) = 0);
select pg_temp.kontrol('Sessiz ve Orta gürültü ölçüm kuralları taşındı (< 47, ≤ 70)',
  (select olcum from filtre_tanimlari where anahtar = 'sessiz') = '{"alan": "gurultu_yogun_db", "en_fazla": 47, "kapsayici": false}'::jsonb
  and (select olcum from filtre_tanimlari where anahtar = 'orta_gurultu') = '{"alan": "gurultu_yogun_db", "en_fazla": 70, "kapsayici": true}'::jsonb);
set role anon;
select pg_temp.kontrol('anon tanımları okur', (select count(*) from kriter_tanimlari) = 27 and (select count(*) from filtre_tanimlari) = 8);
select pg_temp.kontrol('anon değişiklik kaydını okuyamaz', (select count(*) from degisiklik_kaydi) = 0);
reset role;
set role authenticated;
set request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
select pg_temp.kontrol('ekip olmayan kriter ekleyemez (RLS)',
  pg_temp.hata($$insert into kriter_tanimlari (anahtar, nesne, grup, etiket, tip) values ('deneme', 'mekan', 'fiziksel', 'Deneme', 'metin')$$) like '%row-level security%');
select pg_temp.kontrol('ekip olmayan kriter güncelleyemez (0 satır)',
  pg_temp.hata($$update kriter_tanimlari set etiket = 'X' where anahtar = 'muzik'$$) is null
  and (select etiket from kriter_tanimlari where anahtar = 'muzik') = 'Arka plan müziği');
select pg_temp.kontrol('ekip olmayan değişiklik listesini alamaz',
  pg_temp.hata($$select * from degisiklik_kaydi_listesi()$$) = 'Bu işlem için yetkiniz yok.');
reset role;

\echo '--- 11b. Ekip yeni kriter ekler; anahtar benzersiz ve değişmez'
update auth.users set email = 'ekip@ornek.test' where id = '99999999-9999-4999-8999-999999999999';
set role authenticated;
set request.jwt.claim.sub = '99999999-9999-4999-8999-999999999999';
insert into kriter_tanimlari (anahtar, nesne, grup, etiket, tip, secenekler, sira)
  values ('kapi_tutamagi', 'giris', 'fiziksel', 'Kapı tutamağı', 'secim', '[{"deger":"var","etiket":"Var"},{"deger":"yok","etiket":"Yok"}]', 105);
select pg_temp.kontrol('yeni kriter eklendi; kayıt "ekle", kim = ekip üyesi',
  exists (select 1 from kriter_tanimlari where anahtar = 'kapi_tutamagi')
  and (select islem || '/' || kullanici_id from degisiklik_kaydi order by id desc limit 1) = 'ekle/99999999-9999-4999-8999-999999999999');
select pg_temp.kontrol('aynı anahtar ikinci kez eklenemez',
  pg_temp.hata($$insert into kriter_tanimlari (anahtar, nesne, grup, etiket, tip) values ('kapi_tutamagi', 'giris', 'fiziksel', 'Y', 'metin')$$)
  = '“kapi_tutamagi” anahtarı zaten kullanılıyor (arşivdekiler dahil). Farklı bir ad deneyin.');
select pg_temp.kontrol('anahtar değiştirilemez',
  pg_temp.hata($$update kriter_tanimlari set anahtar = 'tutamak' where anahtar = 'kapi_tutamagi'$$)
  = 'Anahtar değiştirilemez: kayıtlı değerler bu anahtarla bağlı.');
select pg_temp.kontrol('geçersiz anahtar biçimi',
  pg_temp.hata($$insert into kriter_tanimlari (anahtar, nesne, grup, etiket, tip) values ('Kapı', 'giris', 'fiziksel', 'Y', 'metin')$$)
  = 'Anahtar küçük harf, rakam ve alt çizgiden oluşmalı, harfle başlamalı (2–50 karakter).');
select pg_temp.kontrol('seçenekli kriterde tekrar eden değer',
  pg_temp.hata($$insert into kriter_tanimlari (anahtar, nesne, grup, etiket, tip, secenekler) values ('tekrar', 'mekan', 'duyusal', 'T', 'secim', '[{"deger":"a","etiket":"A"},{"deger":"a","etiket":"B"}]')$$)
  = '“a” seçenek değeri birden fazla kez geçiyor.');
select pg_temp.kontrol('bağlı alan başka nesnede olamaz',
  pg_temp.hata($$insert into kriter_tanimlari (anahtar, nesne, grup, etiket, tip, bagli_alan, bagli_degerler) values ('bagli_x', 'mekan', 'fiziksel', 'B', 'metin', 'rampa_var', '["var"]')$$)
  = 'Bağlı olduğu alan aynı nesnede, aktif ve seçenekli bir kriter olmalı; istenen değerler onun seçeneklerinden olmalı.');

\echo '--- 11c. Sistem kriterleri ve filtrede kullanılan kriterler'
select pg_temp.kontrol('sistem kriteri arşivlenemez',
  pg_temp.hata($$update kriter_tanimlari set aktif = false where anahtar = 'basamaksiz'$$) = '“Basamaksız giriş” bir sistem kriteri; arşivlenemez.');
select pg_temp.kontrol('sistem kriterinin tipi değişmez',
  pg_temp.hata($$update kriter_tanimlari set tip = 'metin' where anahtar = 'gurultu_yogun_db'$$)
  = '“Gürültü ölçümü (yoğun saat)” bir sistem kriteri; nesnesi ve tipi değiştirilemez.');
select pg_temp.kontrol('aktif filtrede kullanılan kriter arşivlenemez; mesaj filtreyi söyler',
  pg_temp.hata($$update kriter_tanimlari set aktif = false where anahtar = 'baskin_isik'$$)
  = '“Baskın ışık” şu aktif filtrelerde kullanılıyor: “Doğal ışık”. Önce bu filtreleri düzenleyin ya da arşivleyin.');
select pg_temp.kontrol('aktif filtrede kullanılan kriterin nesnesi değişmez',
  pg_temp.hata($$update kriter_tanimlari set nesne = 'giris' where anahtar = 'oturma'$$)
  = '“Oturma yoğunluğu” şu aktif filtrelerde kullanılıyor: “Seyrek oturma”. Nesnesi ve tipi değiştirilemez.');
select pg_temp.kontrol('filtrede kullanılan seçenek değeri kaldırılamaz',
  pg_temp.hata($$update kriter_tanimlari set secenekler = '[{"deger":"led","etiket":"LED"},{"deger":"floresan","etiket":"Floresan"},{"deger":"los","etiket":"Loş"}]' where anahtar = 'baskin_isik'$$)
  = '“dogal” seçeneği şu filtrelerde kullanılıyor: “Doğal ışık”. Kaldırılamaz (etiketini değiştirebilirsiniz).');
select pg_temp.kontrol('kayıtlarda kullanılan seçenek değeri kaldırılamaz; mesaj kaç kayıtta olduğunu söyler',
  pg_temp.hata($$update kriter_tanimlari set secenekler = '[{"deger":"dogal","etiket":"Ağırlıklı doğal"},{"deger":"floresan","etiket":"Floresan"},{"deger":"los","etiket":"Loş"}]' where anahtar = 'baskin_isik'$$)
  ~ '^“led” seçeneği [0-9]+ kayıtta kullanılıyor\. Kaldırılamaz \(etiketini değiştirebilirsiniz\)\.$');
select pg_temp.kontrol('bağlı kriterlerin kullandığı seçenek kaldırılamaz',
  pg_temp.hata($$update kriter_tanimlari set secenekler = '[{"deger":"yok","etiket":"Yok"},{"deger":"gerek_yok","etiket":"Gerek yok (giriş katı)"}]' where anahtar = 'asansor_var'$$)
  like '“var” seçeneği %');
update kriter_tanimlari set secenekler = '[{"deger":"dogal","etiket":"Gün ışığı ağırlıklı"},{"deger":"led","etiket":"LED"},{"deger":"floresan","etiket":"Floresan"},{"deger":"los","etiket":"Loş"}]'
 where anahtar = 'baskin_isik';
select pg_temp.kontrol('seçenek ETİKETİ değişebilir; kayıt "guncelle"',
  (select secenekler -> 0 ->> 'etiket' from kriter_tanimlari where anahtar = 'baskin_isik') = 'Gün ışığı ağırlıklı'
  and (select islem from degisiklik_kaydi where anahtar = 'baskin_isik' order by id desc limit 1) = 'guncelle');

\echo '--- 11d. Değeri olan kriter: tip kilitli; arşivleme değerleri saklar ve gizler'
insert into alanlar (nesne_turu, nesne_id, alan_adi, deger, durum, kaynak) values ('giris', 1, 'kapi_tutamagi', 'var', 'dogrulanmis', 'ekip');
select pg_temp.kontrol('değeri olan kriterin tipi değişmez',
  pg_temp.hata($$update kriter_tanimlari set tip = 'metin', secenekler = null where anahtar = 'kapi_tutamagi'$$)
  = '“Kapı tutamağı” kriterinin 1 kayıtta değeri var; nesnesi ve tipi değiştirilemez.');
update kriter_tanimlari set aktif = false where anahtar = 'kapi_tutamagi';
select pg_temp.kontrol('kullanılmayan kriter arşivlendi; kayıt "arsivle"; değer duruyor',
  (select islem from degisiklik_kaydi where anahtar = 'kapi_tutamagi' order by id desc limit 1) = 'arsivle'
  and exists (select 1 from alanlar where alan_adi = 'kapi_tutamagi' and deger = 'var'));
select pg_temp.kontrol('arşivdeki kritere yeni değer yazılamaz',
  pg_temp.hata($$insert into alanlar (nesne_turu, nesne_id, alan_adi, deger, durum, kaynak) values ('giris', 2, 'kapi_tutamagi', 'yok', 'teyitsiz', 'ekip')$$)
  = '“Kapı tutamağı” kriteri arşivde; yeni değer yazılamaz.');
reset role;
set role authenticated;
set request.jwt.claim.sub = '12121212-1212-4212-8212-121212121212';
select pg_temp.kontrol('arşivdeki kritere kullanıcı bildirimi yapılamaz',
  pg_temp.hata($$insert into bildirimler (nesne_turu, nesne_id, alan_adi, deger) values ('giris', 2, 'kapi_tutamagi', 'yok')$$)
  = '“Kapı tutamağı” kriteri arşivde; yeni değer yazılamaz.');
select pg_temp.kontrol('yalnızca ekibin girdiği alan bildirilemez (yalniz_ekip)',
  pg_temp.hata($$insert into bildirimler (nesne_turu, nesne_id, alan_adi, deger) values ('mekan', 1, 'gurultu_yogun_db', '45')$$) = 'Geçersiz değer.');
reset role;
set role authenticated;
set request.jwt.claim.sub = '99999999-9999-4999-8999-999999999999';
update kriter_tanimlari set aktif = true where anahtar = 'kapi_tutamagi';
select pg_temp.kontrol('geri alındı; kayıt "geri_al"; değer yeniden görünür',
  (select islem from degisiklik_kaydi where anahtar = 'kapi_tutamagi' order by id desc limit 1) = 'geri_al'
  and gecerli_kriter('giris', 'kapi_tutamagi', 'var'));

\echo '--- 11e. Filtre koşulları yalnızca aktif kriterlere ve geçerli seçeneklere başvurur'
select pg_temp.kontrol('giriş kriteri mekân filtresinde kullanılamaz',
  pg_temp.hata($$insert into filtre_tanimlari (anahtar, etiket, seviye, kosullar) values ('f1', 'F', 'mekan', '[[{"alan":"basamaksiz","degerler":["var"]}]]')$$)
  = '“Basamaksız giriş” bu seviyede kullanılamaz (filtre mekân seviyesinde).');
select pg_temp.kontrol('seçeneklerde olmayan değer',
  pg_temp.hata($$insert into filtre_tanimlari (anahtar, etiket, seviye, kosullar) values ('f1', 'F', 'mekan', '[[{"alan":"muzik","degerler":["az"]}]]')$$)
  = '“az” değeri “Arka plan müziği” kriterinde yok.');
select pg_temp.kontrol('sayısal kriter koşulda kullanılamaz',
  pg_temp.hata($$insert into filtre_tanimlari (anahtar, etiket, seviye, kosullar) values ('f1', 'F', 'mekan', '[[{"alan":"ic_kapi_cm","degerler":["90"]}]]')$$)
  = '“Mekân kapısı net genişliği” seçenekli bir kriter değil; koşullarda yalnızca seçenekli kriterler kullanılır.');
select pg_temp.kontrol('boş alternatif olamaz',
  pg_temp.hata($$insert into filtre_tanimlari (anahtar, etiket, seviye, kosullar) values ('f1', 'F', 'mekan', '[[]]')$$)
  = 'Filtrede en az bir koşul olmalı; boş alternatif olamaz.');
select pg_temp.kontrol('kriter seçilmemiş koşul',
  pg_temp.hata($$insert into filtre_tanimlari (anahtar, etiket, seviye, kosullar) values ('f1', 'F', 'mekan', '[[{"alan":"","degerler":[]}]]')$$)
  = 'Her koşul için bir kriter seçin.');
select pg_temp.kontrol('kat koşulu giriş filtresinde olamaz',
  pg_temp.hata($$insert into filtre_tanimlari (anahtar, etiket, seviye, kosullar) values ('f1', 'F', 'giris', '[[{"alan":"kat","degerler":[0]}]]')$$)
  = 'Kat koşulu yalnızca mekân filtresinde ve -5 ile 50 arasındaki tam sayılarla kullanılır.');
select pg_temp.kontrol('ölçüm kuralı sayısal kriter ister',
  pg_temp.hata($$insert into filtre_tanimlari (anahtar, etiket, seviye, kosullar, olcum) values ('f1', 'F', 'mekan', '[[{"alan":"muzik","degerler":["yok"]}]]', '{"alan":"muzik","en_fazla":3,"kapsayici":true}')$$)
  = 'Ölçüm kuralı yalnızca mekân filtresinde, aktif ve sayısal bir mekân kriteriyle, 0–999 arası bir sınırla kullanılır.');
insert into filtre_tanimlari (anahtar, etiket, seviye, kosullar, sira)
  values ('muziksiz', 'Müzik yok', 'mekan', '[[{"alan":"muzik","degerler":["yok"]}]]', 90);
select pg_temp.kontrol('geçerli yeni filtre eklendi', exists (select 1 from filtre_tanimlari where anahtar = 'muziksiz' and aktif));

\echo '--- 11f. Önce filtre arşivlenir, sonra kriter; arşivdeki kritere başvuran filtre geri açılamaz'
update filtre_tanimlari set aktif = false where anahtar = 'dogal_isik';
update kriter_tanimlari set aktif = false where anahtar = 'baskin_isik';
select pg_temp.kontrol('filtre arşivlenince kriter arşivlenebildi',
  (select not aktif from kriter_tanimlari where anahtar = 'baskin_isik'));
select pg_temp.kontrol('arşivdeki kritere başvuran filtre geri açılamaz',
  pg_temp.hata($$update filtre_tanimlari set aktif = true where anahtar = 'dogal_isik'$$) = 'Koşuldaki “baskin_isik” kriteri yok ya da arşivde.');
update kriter_tanimlari set aktif = true where anahtar = 'baskin_isik';
update filtre_tanimlari set aktif = true where anahtar = 'dogal_isik';
select pg_temp.kontrol('kriter ve filtre geri alındı', (select aktif from filtre_tanimlari where anahtar = 'dogal_isik'));

\echo '--- 11g. Tanımlar silinmez'
delete from kriter_tanimlari where anahtar = 'kapi_tutamagi';
select pg_temp.kontrol('ekip silme politikası yok: satır duruyor', exists (select 1 from kriter_tanimlari where anahtar = 'kapi_tutamagi'));
reset role;
select pg_temp.kontrol('yönetici bile silemez (trigger)',
  pg_temp.hata($$delete from filtre_tanimlari where anahtar = 'muziksiz'$$) = 'Tanımlar silinmez; arşivleyin.'
  and pg_temp.hata($$delete from kriter_tanimlari where anahtar = 'kapi_tutamagi'$$) = 'Tanımlar silinmez; arşivleyin.');

\echo '--- 11h. Son değişiklikler: e-posta yalnızca ekibe'
set role authenticated;
set request.jwt.claim.sub = '99999999-9999-4999-8999-999999999999';
select pg_temp.kontrol('ekip değişiklik listesini e-postayla alır',
  (select count(*) from degisiklik_kaydi_listesi(null, 200) where eposta = 'ekip@ornek.test') = (select count(*) from degisiklik_kaydi)
  and (select count(*) from degisiklik_kaydi) >= 8);
select pg_temp.kontrol('liste tabloya göre süzülür',
  not exists (select 1 from degisiklik_kaydi_listesi('filtre_tanimlari', 50) where tablo <> 'filtre_tanimlari'));
select pg_temp.kontrol('değişmeyen güncelleme kayda düşmez',
  (select count(*) from degisiklik_kaydi) = (select count(*) from degisiklik_kaydi where true)
  and pg_temp.hata($$update kriter_tanimlari set etiket = etiket where anahtar = 'muzik'$$) is null
  and not exists (select 1 from degisiklik_kaydi where anahtar = 'muzik'));
reset role;
