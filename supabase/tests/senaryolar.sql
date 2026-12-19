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

-- Yardımcılar: hata mesajı (yoksa null); görünen sürümle düzenle / oy ver; bir alanın "değer/durum"u.
create or replace function pg_temp.hata(sorgu text) returns text language plpgsql as
$$ begin execute sorgu; return null; exception when others then return sqlerrm; end $$;
create or replace function pg_temp.ben(n integer) returns void language sql as
$$ select set_config('request.jwt.claim.sub', format('%s-0000-4000-8000-000000000000', lpad(n::text, 8, '0')), false) $$;
create or replace function pg_temp.surum(t text, i bigint, a text) returns integer language sql as
$$ select coalesce((select surum from alanlar where nesne_turu = t and nesne_id = i and alan_adi = a), 0) $$;
create or replace function pg_temp.duzenle(t text, i bigint, a text, d text) returns text language plpgsql as
$$ begin perform alan_duzenle(t, i, a, d, pg_temp.surum(t, i, a)); return null; exception when others then return sqlerrm; end $$;
create or replace function pg_temp.oy(t text, i bigint, a text, e boolean) returns text language plpgsql as
$$ begin perform oy_ver(t, i, a, pg_temp.surum(t, i, a), e); return null; exception when others then return sqlerrm; end $$;
create or replace function pg_temp.hal(t text, i bigint, a text) returns text language sql as
$$ select deger || '/' || durum from alanlar where nesne_turu = t and nesne_id = i and alan_adi = a $$;

\echo '--- 2. Anonim rol (oturumsuz): okur, hata bildirir, düzenleyemez'
set role anon;
select pg_temp.kontrol('anon binaları okur', (select count(*) from binalar) = 2);
select pg_temp.kontrol('oturumsuz düzenleme ve oy reddedilir',
  pg_temp.duzenle('mekan', 5, 'oturma', 'seyrek') like 'permission denied%' and pg_temp.oy('mekan', 1, 'oturma', true) like 'permission denied%');
insert into hata_bildirimleri (nesne_turu, nesne_id, aciklama) values ('mekan', 1, 'GIZLI-METIN-123');
select pg_temp.kontrol('anon hata bildirimlerini okuyamaz', (select count(*) from hata_bildirimleri) = 0);
reset role;
select pg_temp.kontrol('anon hata bildirimi ekledi', (select count(*) from hata_bildirimleri) = 2);

\echo '--- 3. U1 düzenler → değer hemen görünür, teyitsiz'
set role authenticated;
select pg_temp.ben(1);
select pg_temp.kontrol('boş alan düzenlendi', pg_temp.duzenle('mekan', 5, 'oturma', 'seyrek') is null);
select pg_temp.kontrol('geçersiz değer, olmayan mekân ve kaldırılan alanlar reddedilir',
  pg_temp.duzenle('mekan', 5, 'oturma', 'kalabalik') = 'Geçersiz değer.'
  and pg_temp.duzenle('mekan', 999, 'oturma', 'seyrek') = 'Bildirilen kayıt bulunamadı'
  and pg_temp.duzenle('giris', 4, 'rampa_var', 'gerek_yok') = 'Geçersiz değer.'
  and pg_temp.duzenle('giris', 4, 'rampa_durumu', 'uygun') = 'Geçersiz değer.'
  and pg_temp.duzenle('mekan', 5, 'gun_isigi', 'var') = 'Geçersiz değer.');
select pg_temp.kontrol('sayı ve metin yazılamaz, dB kapalı',
  pg_temp.duzenle('giris', 4, 'esik_cm', '1.3') = 'Geçersiz değer.'
  and pg_temp.duzenle('giris', 4, 'esik_cm', '<=2') = 'Geçersiz değer.'
  and pg_temp.duzenle('giris', 4, 'acik_saatler', '08-22') = 'Geçersiz değer.'
  and pg_temp.duzenle('mekan', 5, 'gurultu_yogun_db', '45') = 'Bu bilgi buradan değiştirilemez.');
\echo '  beklenen hata (istemci alanlar tablosuna yazamaz) ↓'
insert into alanlar (nesne_turu, nesne_id, alan_adi, deger, durum) values ('mekan', 5, 'baskin_isik', 'dogal', 'dogrulanmis');
update alanlar set durum = 'dogrulanmis' where nesne_turu = 'mekan' and nesne_id = 5;
reset role;
select pg_temp.kontrol('mekan5.oturma = seyrek, teyitsiz, kullanici (doğrudan UPDATE etkisiz)',
  pg_temp.hal('mekan', 5, 'oturma') = 'seyrek/teyitsiz' and (select kaynak from alanlar where nesne_turu='mekan' and nesne_id=5 and alan_adi='oturma') = 'kullanici');

\echo '--- 4. Doğrulama: kendi bilgisi olmaz, kişi başına bir oy, 2 bağımsız Evet'
set role authenticated;
select pg_temp.kontrol('kendi düzenlemesini doğrulayamaz',
  pg_temp.oy('mekan', 5, 'oturma', true) = 'Kendi eklediğin bilgiyi doğrulayamazsın; başka biri doğrulamalı.');
select pg_temp.ben(2);
select pg_temp.kontrol('U2 Evet dedi; ikinci Evet sayılmaz', pg_temp.oy('mekan', 5, 'oturma', true) is null and pg_temp.oy('mekan', 5, 'oturma', true) is null);
select pg_temp.kontrol('1 Evet ile hâlâ teyitsiz', pg_temp.hal('mekan', 5, 'oturma') = 'seyrek/teyitsiz');
select pg_temp.kontrol('özet: evet 1, benim true, kendi false',
  (select x ->> 'evet' || (x ->> 'benim') || (x ->> 'kendi') from jsonb_array_elements(topluluk_ozeti() -> 'alanlar') x
    where x ->> 'nesne_turu' = 'mekan' and x ->> 'nesne_id' = '5' and x ->> 'alan_adi' = 'oturma') = '1truefalse');
select pg_temp.ben(3);
select pg_temp.oy('mekan', 5, 'oturma', true);
select pg_temp.kontrol('2 bağımsız Evet → dogrulanmis', pg_temp.hal('mekan', 5, 'oturma') = 'seyrek/dogrulanmis');
reset role;

\echo '--- 5. Taşıma: seed bildirimi 1 (1 teyitli) → düzenleme + 1 Evet; itiraz Hayır oldu, değeri değiştirmedi'
select pg_temp.kontrol('seed itirazı mekan4.baskin_isik değerini değiştirmedi, 1 Hayır oldu',
  pg_temp.hal('mekan', 4, 'baskin_isik') = 'dogal/dogrulanmis'
  and (select count(*) = 1 and bool_and(not evet) from oylar where nesne_turu='mekan' and nesne_id=4 and alan_adi='baskin_isik'));
set role authenticated;
select pg_temp.oy('mekan', 2, 'acik_floresan', true);
reset role;
select pg_temp.kontrol('mekan2.acik_floresan tek Evet daha ile dogrulanmis', pg_temp.hal('mekan', 2, 'acik_floresan') = 'yok/dogrulanmis');

\echo '--- 6. Doğrulanmış değerle çelişen düzenleme hemen görünür, teyitsiz olur; önceki değer saklanır'
set role authenticated;
select pg_temp.ben(4);
select pg_temp.duzenle('mekan', 1, 'baskin_isik', 'led');
reset role;
select pg_temp.kontrol('mekan1.baskin_isik = led/teyitsiz; önceki doğrulanmış = dogal',
  pg_temp.hal('mekan', 1, 'baskin_isik') = 'led/teyitsiz'
  and (select onceki_deger = 'dogal' and onceki_tarih is not null from alanlar where nesne_turu='mekan' and nesne_id=1 and alan_adi='baskin_isik'));
set role authenticated;
select pg_temp.ben(5);
select pg_temp.oy('mekan', 1, 'baskin_isik', true);
select pg_temp.ben(6);
select pg_temp.oy('mekan', 1, 'baskin_isik', true);
reset role;
select pg_temp.kontrol('2 Evet sonrası led/dogrulanmis; önceki bilgi temizlendi',
  pg_temp.hal('mekan', 1, 'baskin_isik') = 'led/dogrulanmis'
  and (select onceki_deger is null from alanlar where nesne_turu='mekan' and nesne_id=1 and alan_adi='baskin_isik'));

\echo '--- 7. Aynı değeri seçmek düzenleme sayılmaz'
set role authenticated;
select pg_temp.kontrol('degisti = false', (alan_duzenle('mekan', 1, 'oturma', 'seyrek', pg_temp.surum('mekan', 1, 'oturma')) ->> 'degisti') = 'false');
reset role;
select pg_temp.kontrol('durum ve geçmiş değişmedi', pg_temp.hal('mekan', 1, 'oturma') = 'seyrek/dogrulanmis'
  and not exists (select 1 from duzenlemeler where nesne_turu='mekan' and nesne_id=1 and alan_adi='oturma'));

\echo '--- 8. Gürültü kategorisi zamanını kaydeder, cihazı boş bırakır; ışık ve giriş alanları'
set role authenticated;
select pg_temp.ben(7);
select pg_temp.duzenle('mekan', 5, 'gurultu_yogun', 'orta'), pg_temp.duzenle('mekan', 5, 'baskin_isik', 'los'),
       pg_temp.duzenle('mekan', 5, 'acik_floresan', 'var'), pg_temp.duzenle('giris', 4, 'rampa_var', 'yok');
reset role;
select pg_temp.kontrol('olcum_zamani dolu, olcum_cihazi boş',
  (select olcum_zamani is not null and olcum_cihazi is null from alanlar where nesne_turu='mekan' and nesne_id=5 and alan_adi='gurultu_yogun'));
select pg_temp.kontrol('los, var, yok teyitsiz kaydedildi', pg_temp.hal('mekan', 5, 'baskin_isik') = 'los/teyitsiz'
  and pg_temp.hal('mekan', 5, 'acik_floresan') = 'var/teyitsiz' and pg_temp.hal('giris', 4, 'rampa_var') = 'yok/teyitsiz');
select pg_temp.kontrol('seed: doğrulanmış rampalı giriş, çalışmayan asansör ve bilgi olarak tekerlekli uygunluğu var',
  exists (select 1 from alanlar where nesne_turu='giris' and alan_adi='rampa_var' and deger='var' and durum='dogrulanmis')
  and exists (select 1 from alanlar where nesne_turu='mekan' and alan_adi='asansor_calisiyor' and deger='hayir')
  and exists (select 1 from alanlar where nesne_turu='mekan' and alan_adi='asansor_tekerlekli' and deger='uygun_degil'));
select pg_temp.kontrol('seed: sayısal gürültü ölçümleri iPad + NIOSH ile kaydedilmiş (42 ve 49 dB)',
  (select string_agg(deger, ',' order by nesne_id) from alanlar where alan_adi='gurultu_yogun_db' and olcum_cihazi='ipad_niosh') = '42,49');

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
select pg_temp.kontrol('mekan5 alan/bildirim/düzenleme/oy kalmadı',
  not exists (select 1 from alanlar where nesne_turu='mekan' and nesne_id=5)
  and not exists (select 1 from duzenlemeler where nesne_turu='mekan' and nesne_id=5)
  and not exists (select 1 from oylar where nesne_turu='mekan' and nesne_id=5)
  and not exists (select 1 from bildirimler where nesne_turu='mekan' and nesne_id=5));

-- =====================================================================
-- 11. Kriter ve filtre tanımları (migration 20261204120000): bozulma koruması
--     Mesajlar src/lib/tanimKorumasi.js / sabitler.js (METIN.koruma) ile birebir aynı olmalı.
-- =====================================================================

\echo '--- 11a. Başlangıç tanımları ve okuma'
select pg_temp.kontrol('28 kriter, 8 filtre, tümü aktif; değişiklik kaydı boş',
  (select count(*) from kriter_tanimlari where aktif) = 28 and (select count(*) from filtre_tanimlari where aktif) = 8
  and (select count(*) from degisiklik_kaydi) = 0);
select pg_temp.kontrol('Sessiz ve Orta gürültü ölçüm kuralları taşındı (< 47, ≤ 70)',
  (select olcum from filtre_tanimlari where anahtar = 'sessiz') = '{"alan": "gurultu_yogun_db", "en_fazla": 47, "kapsayici": false}'::jsonb
  and (select olcum from filtre_tanimlari where anahtar = 'orta_gurultu') = '{"alan": "gurultu_yogun_db", "en_fazla": 70, "kapsayici": true}'::jsonb);
set role anon;
select pg_temp.kontrol('anon tanımları okur', (select count(*) from kriter_tanimlari) = 28 and (select count(*) from filtre_tanimlari) = 8);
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
select pg_temp.kontrol('arşivdeki kriteri kullanıcı düzenleyemez', pg_temp.duzenle('giris', 2, 'kapi_tutamagi', 'yok') = 'Geçersiz değer.');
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

-- =====================================================================
-- 12. Topluluk düzenlemesi (migration 20261219120000)
-- =====================================================================
\echo '--- 12a. RLS: kullanıcı kayıtları okuyamaz, değiştiremez; kimlik ve hata metni dışarı çıkmaz'
set role authenticated;
select pg_temp.ben(20);
select pg_temp.duzenle('mekan', 3, 'muzik', 'var');
select oy_ver('mekan', 1, 'baskin_isik', pg_temp.surum('mekan', 1, 'baskin_isik'), true, 'ziyaret', 1);
select etiket_sec('cok_kalabalikti', 'mekan', 1, 1, true), anlik_oy_ver(1, 'kalabalik', 'cok');
insert into hata_bildirimleri (nesne_turu, nesne_id, aciklama) values ('mekan', 3, 'GIZLI-METIN-456');
select pg_temp.kontrol('oturum tablolarının hiçbirini okuyamaz (kendi kaydı dahil)',
  (select count(*) from duzenlemeler) + (select count(*) from oylar) + (select count(*) from oy_gecmisi) + (select count(*) from anlik_oylar)
  + (select count(*) from etiket_kayitlari) + (select count(*) from oturum_guven) + (select count(*) from hata_bildirimleri)
  + (select count(*) from bildirimler) + (select count(*) from teyitler) = 0);
select pg_temp.kontrol('doğrudan ekleme reddedilir (6 tablo)',
  pg_temp.hata($$insert into duzenlemeler (nesne_turu, nesne_id, alan_adi, islem) values ('mekan', 1, 'muzik', 'duzenle')$$) like '%row-level security%'
  and pg_temp.hata($$insert into oylar (nesne_turu, nesne_id, alan_adi, surum, evet, anonim_id) values ('mekan', 1, 'muzik', 1, true, auth.uid())$$) like '%row-level security%'
  and pg_temp.hata($$insert into anlik_oylar (mekan_id, tur, deger) values (1, 'gurultu', 'orta')$$) like '%row-level security%'
  and pg_temp.hata($$insert into etiket_tanimlari (anahtar, etiket, nesne) values ('deneme', 'D', 'mekan')$$) like '%row-level security%'
  and pg_temp.hata($$insert into bildirimler (nesne_turu, nesne_id, alan_adi, deger) values ('mekan', 1, 'muzik', 'var')$$) like '%row-level security%'
  and pg_temp.hata($$insert into teyitler (bildirim_id) values (1)$$) like '%row-level security%');
update duzenlemeler set anonim_id = null; delete from oylar; update oturum_guven set puan = 100; update etiket_tanimlari set etiket = 'X';
update hata_bildirimleri set aciklama = 'X'; delete from hata_bildirimleri;
select pg_temp.kontrol('iç fonksiyonlar çağrılamaz',
  pg_temp.hata($$select alan_yaz('mekan', 1, 'muzik', '{"deger":"var","durum":"dogrulanmis"}', 9, 'ekip', null, true, null)$$) like 'permission denied%'
  and pg_temp.hata($$select oy_yaz('mekan', 1, 'muzik', 1, true, 'dogru_mu', null, auth.uid())$$) like 'permission denied%'
  and pg_temp.hata($$select oylari_degerlendir('mekan', 1, 'muzik', 'evet', auth.uid())$$) like 'permission denied%'
  and pg_temp.hata($$select guven_degistir(auth.uid(), 5)$$) like 'permission denied%'
  and pg_temp.hata($$select oturum_kodu(auth.uid())$$) like 'permission denied%'
  and pg_temp.hata($$select eski_bildirimleri_tasi()$$) like 'permission denied%');
select pg_temp.kontrol('ekip fonksiyonları kullanıcıya kapalı',
  pg_temp.hata($$select * from topluluk_kaydi_listesi()$$) = 'Bu işlem için yetkiniz yok.'
  and pg_temp.hata($$select topluluk_geri_al('oy', 1)$$) = 'Bu işlem için yetkiniz yok.'
  and pg_temp.hata($$select oturumu_geri_al('abc')$$) = 'Bu işlem için yetkiniz yok.');
set role anon;
select pg_temp.kontrol('herkese açık çıktılarda oturum kimliği ve hata metni yok',
  (topluluk_ozeti()::text || (select coalesce(string_agg(a::text, ''), '') from alanlar a) || (select coalesce(string_agg(b::text, ''), '') from bekleyen_bildirimler() b)
   || (select string_agg(e::text, '') from etiket_tanimlari e)) !~ '(-[0-9a-f]{4}-[0-9a-f]{12}|GIZLI-METIN)');
select pg_temp.kontrol('anon hiçbir kayıt tablosunu okuyamaz',
  (select count(*) from duzenlemeler) + (select count(*) from oylar) + (select count(*) from anlik_oylar) + (select count(*) from etiket_kayitlari)
  + (select count(*) from oturum_guven) + (select count(*) from hata_bildirimleri) = 0);
reset role;
select pg_temp.kontrol('kullanıcının UPDATE / DELETE denemeleri etkisiz',
  exists (select 1 from duzenlemeler where anonim_id is not null) and exists (select 1 from oylar)
  and not exists (select 1 from etiket_tanimlari where etiket = 'X')
  and (select count(*) from hata_bildirimleri where aciklama like 'GIZLI-METIN%') = 2);
set role authenticated;
set request.jwt.claim.sub = '99999999-9999-4999-8999-999999999999';
select pg_temp.kontrol('ekip hata metinlerini okur', (select count(*) from hata_bildirimleri where aciklama like 'GIZLI-METIN%') = 2);

\echo '--- 12b. 2 Hayır: doğrulanmış bilgi düşer, kayıtta "dustu"; itiraz geri çekilince döner'
select pg_temp.ben(21);
select pg_temp.oy('mekan', 1, 'oturma', false);
select pg_temp.kontrol('1 Hayır değiştirmez', pg_temp.hal('mekan', 1, 'oturma') = 'seyrek/dogrulanmis');
select pg_temp.ben(22);
select pg_temp.oy('mekan', 1, 'oturma', false);
select pg_temp.kontrol('2 Hayır → teyitsiz (değer aynı)', pg_temp.hal('mekan', 1, 'oturma') = 'seyrek/teyitsiz');
set request.jwt.claim.sub = '99999999-9999-4999-8999-999999999999';
select pg_temp.kontrol('düşüş panelde ayrı işlem olarak görünür',
  (select islem from topluluk_kaydi_listesi('mekan', 1) where tur = 'duzenleme' and alan_adi = 'oturma' order by id desc limit 1) = 'dustu');
select pg_temp.ben(22);
select pg_temp.oy('mekan', 1, 'oturma', true);
select pg_temp.kontrol('oyunu değiştirince doğrulanmışlık döner', pg_temp.hal('mekan', 1, 'oturma') = 'seyrek/dogrulanmis');
select pg_temp.oy('mekan', 1, 'oturma', false);
select pg_temp.ben(23);
select pg_temp.oy('mekan', 1, 'oturma', true);
select pg_temp.ben(24);
select pg_temp.oy('mekan', 1, 'oturma', true);
select pg_temp.kontrol('tartışmalıyken 2 Evet yetmez (2–2)', pg_temp.hal('mekan', 1, 'oturma') = 'seyrek/teyitsiz');
select pg_temp.ben(25);
select pg_temp.oy('mekan', 1, 'oturma', true);
select pg_temp.kontrol('Evet > Hayır olunca doğrulanır (3–2)', pg_temp.hal('mekan', 1, 'oturma') = 'seyrek/dogrulanmis');

\echo '--- 12c. Geri al: eski değer, durum ve oylar döner'
select pg_temp.ben(26);
select pg_temp.duzenle('mekan', 1, 'oturma', 'sik');
reset role;
select id as duzenleme_id from duzenlemeler where islem = 'duzenle' order by id desc limit 1 \gset
set role authenticated;
select pg_temp.ben(27);
select pg_temp.kontrol('başkasının düzenlemesi geri alınamaz', pg_temp.hata(format('select duzenleme_geri_al(%s)', :duzenleme_id)) like 'Bu değişiklik artık%');
select pg_temp.ben(26);
select duzenleme_geri_al(:duzenleme_id);
select pg_temp.kontrol('seyrek/dogrulanmis döndü, önceki bilgi satırı yok', pg_temp.hal('mekan', 1, 'oturma') = 'seyrek/dogrulanmis'
  and (select onceki_deger is null from alanlar where nesne_turu='mekan' and nesne_id=1 and alan_adi='oturma'));
select pg_temp.kontrol('oylar da döndü (3 Evet, 2 Hayır)',
  (select x ->> 'evet' || (x ->> 'hayir') from jsonb_array_elements(topluluk_ozeti() -> 'alanlar') x
    where x ->> 'nesne_turu' = 'mekan' and x ->> 'nesne_id' = '1' and x ->> 'alan_adi' = 'oturma') = '32');
select pg_temp.kontrol('ikinci kez geri alınamaz', pg_temp.hata(format('select duzenleme_geri_al(%s)', :duzenleme_id)) like 'Bu değişiklik artık%');
select pg_temp.duzenle('mekan', 1, 'oturma', 'sik');
reset role;
update duzenlemeler set tarih = now() - interval '31 seconds' where id = (select max(id) from duzenlemeler);
select max(id) as duzenleme_id from duzenlemeler \gset
set role authenticated;
select pg_temp.kontrol('30 saniyeden sonra geri alınamaz', pg_temp.hata(format('select duzenleme_geri_al(%s)', :duzenleme_id)) like 'Bu değişiklik artık%');
select pg_temp.kontrol('eski sürümle gelen düzenleme ve oy reddedilir',
  pg_temp.hata($$select alan_duzenle('mekan', 1, 'oturma', 'orta', 1)$$) like 'Bu bilgi az önce değişti%'
  and pg_temp.hata($$select oy_ver('mekan', 1, 'oturma', 1, true)$$) like 'Bu bilgi az önce değişti%');
select pg_temp.ben(28);
select pg_temp.duzenle('mekan', 1, 'oturma', 'seyrek');
select pg_temp.kontrol('biri eski doğrulanmış değere çevirse de teyitsiz kalır', pg_temp.hal('mekan', 1, 'oturma') = 'seyrek/teyitsiz');

\echo '--- 12d. Ekip: geri al önceki değer ve durumu geri yükler, kayda geçer; toplu geri al'
set request.jwt.claim.sub = '99999999-9999-4999-8999-999999999999';
select pg_temp.kontrol('üzerine yazılmış eski düzenleme önce geri alınamaz',
  pg_temp.hata(format('select topluluk_geri_al(''duzenleme'', %s)', :duzenleme_id)) like 'Bu bilgi sonradan%');
select topluluk_geri_al('duzenleme', (select max(id) from topluluk_kaydi_listesi('mekan', 1) where islem = 'duzenle' and alan_adi = 'oturma'));
select topluluk_geri_al('duzenleme', :duzenleme_id);
select pg_temp.kontrol('seyrek/dogrulanmis geri geldi', pg_temp.hal('mekan', 1, 'oturma') = 'seyrek/dogrulanmis');
select pg_temp.kontrol('geri alma kendisi kayda geçti', (select islem from topluluk_kaydi_listesi('mekan', 1) where alan_adi = 'oturma' order by tarih desc, id desc limit 1) = 'ekip_geri_al');
select pg_temp.kontrol('listede uuid yok, 8 haneli kod var; oturuma göre süzülür',
  (select bool_and(l::text !~ '-[0-9a-f]{4}-[0-9a-f]{12}') from topluluk_kaydi_listesi() l)
  and (select bool_and(oturum ~ '^[0-9a-f]{8}$') from topluluk_kaydi_listesi() where oturum is not null)
  and (select count(distinct l.oturum) from topluluk_kaydi_listesi(null, null, (select oturum from topluluk_kaydi_listesi() where oturum is not null limit 1)) l) = 1);
select pg_temp.ben(30);
select pg_temp.duzenle('mekan', 2, 'sessiz_alan', case when pg_temp.hal('mekan', 2, 'sessiz_alan') like 'var%' then 'yok' else 'var' end),
       pg_temp.duzenle('mekan', 2, 'mobilya_duzeni', case when pg_temp.hal('mekan', 2, 'mobilya_duzeni') like 'acik%' then 'sik_dizilmis' else 'acik' end),
       pg_temp.oy('mekan', 1, 'oturma', false), etiket_sec('cok_gurultuluydu', 'mekan', 2, 2, true);
reset role;
select oturum_kodu(auth.uid()) as kod \gset
select coalesce(eski ->> 'deger', '') as eski_sessiz, eski ->> 'durum' as eski_sessiz_durum from duzenlemeler where alan_adi = 'sessiz_alan' and islem = 'duzenle' order by id desc limit 1 \gset
set role authenticated;
set request.jwt.claim.sub = '99999999-9999-4999-8999-999999999999';
select pg_temp.kontrol('oturumun hepsi geri alındı: 2 düzenleme, 1 oy, 1 etiket', oturumu_geri_al(:'kod') = '{"duzenleme": 2, "atlanan": 0, "oy": 1, "etiket": 1}'::jsonb);
select pg_temp.kontrol('önceki değer ve durum döndü',
  (select coalesce(deger, '') || '/' || durum from alanlar where nesne_turu='mekan' and nesne_id=2 and alan_adi='sessiz_alan') = :'eski_sessiz' || '/' || :'eski_sessiz_durum');

\echo '--- 12e. Hız sınırı: 10 düzenleme, 30 oy; güven puanı düşükse 3 ve 10'
select pg_temp.ben(40);
select pg_temp.kontrol('ilk 10 düzenleme geçer, 11. reddedilir',
  (select count(*) filter (where h is null) = 10 and max(h) = 'Çok hızlı gidiyorsun, biraz sonra tekrar dene.' from (
     select pg_temp.duzenle('mekan', 4, 'muzik', case when pg_temp.hal('mekan', 4, 'muzik') like 'var%' then 'yok' else 'var' end) as h from generate_series(1, 11)) x));
select pg_temp.ben(41);
select pg_temp.kontrol('30 anlık oy geçer (yenisi eskisinin yerine), 31. reddedilir',
  (select count(*) filter (where h is null) = 30 and max(h) like 'Çok hızlı%' from (
     select pg_temp.hata(format('select anlik_oy_ver(1, ''gurultu'', %L)', (array['sessiz','orta'])[1 + i % 2])) as h from generate_series(1, 31) i) x));
select pg_temp.kontrol('yerine geçen oy bir kişi sayılır',
  (select sum((x ->> 'kisi')::int) from jsonb_array_elements(topluluk_ozeti() -> 'anlik') x where x ->> 'mekan_id' = '1' and x ->> 'tur' = 'gurultu') = 1);
select pg_temp.ben(30);
select pg_temp.kontrol('geri alınan oturumda sınır sıkılaşır (puan −4)',
  pg_temp.duzenle('mekan', 2, 'sessiz_alan', case when pg_temp.hal('mekan', 2, 'sessiz_alan') like 'var%' then 'yok' else 'var' end) is null
  and pg_temp.duzenle('mekan', 2, 'sessiz_alan', case when pg_temp.hal('mekan', 2, 'sessiz_alan') like 'var%' then 'yok' else 'var' end) like 'Çok hızlı%');

\echo '--- 12f. Ekip ölçümü olan mekânda yoğun saat gürültüsü kapalı; "Şu an nasıl?" açık ve alanlara dokunmaz'
select pg_temp.ben(50);
select nesne_id as olculu from alanlar where alan_adi = 'gurultu_yogun_db' and deger is not null order by nesne_id limit 1 \gset
select pg_temp.kontrol('kategori düzenlenemez ve oylanamaz',
  pg_temp.duzenle('mekan', :olculu, 'gurultu_yogun', 'gurultulu') like 'Bu mekânın gürültüsünü ekip ölçtü%'
  and pg_temp.oy('mekan', :olculu, 'gurultu_yogun', false) like 'Bu mekânın gürültüsünü ekip ölçtü%'
  and pg_temp.oy('mekan', :olculu, 'gurultu_yogun_db', false) like 'Bu mekânın gürültüsünü ekip ölçtü%');
select md5(string_agg(a::text, '' order by id)) as once from alanlar a \gset
select anlik_oy_ver(:olculu, 'gurultu', 'gurultulu', 'ses_olcumu'), anlik_oy_ver(:olculu, 'kalabalik', 'cok');
select pg_temp.kontrol('anlık oy kaydedildi, alanlar tablosu değişmedi',
  (select md5(string_agg(a::text, '' order by id)) from alanlar a) = :'once'
  and exists (select 1 from jsonb_array_elements(topluluk_ozeti() -> 'anlik') x where x ->> 'mekan_id' = :'olculu' and x ->> 'deger' = 'gurultulu' and x ->> 'benim' = 'true'));
select pg_temp.kontrol('dB ya da serbest değer kabul edilmez',
  pg_temp.hata(format('select anlik_oy_ver(%s, ''gurultu'', ''62'')', :olculu)) like '%check constraint%');

\echo '--- 12g. Anlık oy: 2 saatten eskisi görünmez; kimlik 24 saat sonra silinir'
reset role;
update anlik_oylar set tarih = now() - interval '3 hours' where mekan_id = :olculu and tur = 'gurultu';
update anlik_oylar set tarih = now() - interval '25 hours' where mekan_id = :olculu and tur = 'kalabalik';
set role anon;
select pg_temp.kontrol('eski oylar özette yok', not exists (select 1 from jsonb_array_elements(topluluk_ozeti() -> 'anlik') x where x ->> 'mekan_id' = :'olculu'));
reset role;
select pg_temp.kontrol('25 saatlik oyun kimliği silindi, oy duruyor; 3 saatlik oyun kimliği duruyor',
  (select bool_and(anonim_id is null) from anlik_oylar where mekan_id = :olculu and tur = 'kalabalik')
  and (select bool_and(anonim_id is not null) from anlik_oylar where mekan_id = :olculu and tur = 'gurultu'));

\echo '--- 12h. Etiketler: bağlı kritere Hayır; 24 saatte bir; vazgeçme; 7 gün; ekip yönetir, silinmez'
select nesne_id as asansorlu from alanlar where alan_adi = 'asansor_calisiyor' and deger = 'evet' and durum = 'dogrulanmis' order by nesne_id limit 1 \gset
set role authenticated;
select pg_temp.ben(60);
select etiket_sec('asansor_calismiyordu', 'mekan', :asansorlu, :asansorlu, true), etiket_sec('asansor_calismiyordu', 'mekan', :asansorlu, :asansorlu, true);
select pg_temp.kontrol('tek etiket sayılır, 1 Hayır oyu oluştu',
  (select x ->> 'kisi' from jsonb_array_elements(topluluk_ozeti() -> 'etiketler') x where x ->> 'etiket' = 'asansor_calismiyordu' and x ->> 'nesne_id' = :'asansorlu') = '1'
  and (select x ->> 'hayir' from jsonb_array_elements(topluluk_ozeti() -> 'alanlar') x where x ->> 'alan_adi' = 'asansor_calisiyor' and x ->> 'nesne_id' = :'asansorlu') = '1');
select pg_temp.ben(61);
select etiket_sec('asansor_calismiyordu', 'mekan', :asansorlu, :asansorlu, true);
select pg_temp.kontrol('2 kişi etiketleyince asansör bilgisi doğrulanmışlıktan düşer', pg_temp.hal('mekan', :asansorlu, 'asansor_calisiyor') = 'evet/teyitsiz');
select etiket_sec('asansor_calismiyordu', 'mekan', :asansorlu, :asansorlu, false);
select pg_temp.kontrol('vazgeçince geri gelir', pg_temp.hal('mekan', :asansorlu, 'asansor_calisiyor') = 'evet/dogrulanmis');
select pg_temp.kontrol('başka binanın girişine etiket verilemez',
  pg_temp.hata($$select etiket_sec('kapi_agirdi', 'giris', 1, (select id from mekanlar where bina_id = 2 limit 1), true)$$) = 'Bildirilen kayıt bulunamadı');
select pg_temp.kontrol('30 günde geri bildirim veren kişi sayısı döner',
  (select (x ->> 'kisi')::int >= 1 from jsonb_array_elements(topluluk_ozeti() -> 'geri_bildirim') x where x ->> 'mekan_id' = :'asansorlu'));
reset role;
update etiket_kayitlari set tarih = now() - interval '8 days' where etiket = 'asansor_calismiyordu';
select pg_temp.kontrol('8 günlük etiket özette yok, kayıtta var',
  not exists (select 1 from jsonb_array_elements(topluluk_ozeti() -> 'etiketler') x where x ->> 'etiket' = 'asansor_calismiyordu')
  and exists (select 1 from etiket_kayitlari where etiket = 'asansor_calismiyordu'));
set role authenticated;
set request.jwt.claim.sub = '99999999-9999-4999-8999-999999999999';
insert into etiket_tanimlari (anahtar, etiket, nesne, sira) values ('koku_vardi', 'Keskin koku vardı', 'mekan', 80);
update etiket_tanimlari set aktif = false where anahtar = 'koku_vardi';
select pg_temp.kontrol('ekip etiketi ekledi ve arşivledi; değişiklik kaydına düştü',
  (select string_agg(islem, ',' order by id) from degisiklik_kaydi where tablo = 'etiket_tanimlari') = 'ekle,arsivle');
select pg_temp.kontrol('itiraz edilen değer seçeneklerde olmalı',
  pg_temp.hata($$insert into etiket_tanimlari (anahtar, etiket, nesne, bagli_alan, itiraz_deger) values ('x1', 'X', 'giris', 'kapi_acilma', 'zor')$$) like 'İtiraz edilen bilgi%');
reset role;
select pg_temp.kontrol('etiket silinemez', pg_temp.hata($$delete from etiket_tanimlari where anahtar = 'koku_vardi'$$) = 'Tanımlar silinmez; arşivleyin.');

\echo '--- 12i. Panel: ekip yazınca doğrulanır, eski oylar geçersiz; bayrak panelden yönetilir'
set role authenticated;
select pg_temp.ben(70);
select pg_temp.duzenle('mekan', 1, 'sessiz_alan', case when pg_temp.hal('mekan', 1, 'sessiz_alan') like 'var%' then 'yok' else 'var' end);
set request.jwt.claim.sub = '99999999-9999-4999-8999-999999999999';
update alanlar set deger = 'var', durum = 'dogrulanmis', kaynak = 'ekip' where nesne_turu='mekan' and nesne_id=1 and alan_adi='sessiz_alan';
select pg_temp.kontrol('ekip yazması geçmişte "ekip", sürüm arttı, önceki bilgi temiz',
  (select islem from topluluk_kaydi_listesi('mekan', 1) where alan_adi = 'sessiz_alan' order by id desc limit 1) = 'ekip'
  and (select surum >= 2 and onceki_deger is null from alanlar where nesne_turu='mekan' and nesne_id=1 and alan_adi='sessiz_alan'));
update kriter_tanimlari set kullanici_duzenleyebilir = false where anahtar = 'muzik';
select pg_temp.kontrol('dB ve hazır seçeneksiz sayı düzenlemeye açılamaz; hatalı seçenek reddedilir',
  pg_temp.hata($$update kriter_tanimlari set kullanici_duzenleyebilir = true where anahtar = 'gurultu_yogun_db'$$) like '%kriter_duzenleme_check%'
  and pg_temp.hata($$update kriter_tanimlari set hazir_secenekler = null where anahtar = 'esik_cm'$$) like '%kriter_duzenleme_check%'
  and pg_temp.hata($$update kriter_tanimlari set hazir_secenekler = '["az","çok"]' where anahtar = 'esik_cm'$$) like '%kriter_hazir_check%'
  and pg_temp.hata($$update kriter_tanimlari set hazir_secenekler = '[">1.3"]' where anahtar = 'esik_cm'$$) like '%kriter_hazir_check%'
  and pg_temp.hata($$update kriter_tanimlari set hazir_secenekler = '["a","b"]' where anahtar = 'muzik'$$) like '%kriter_hazir_check%');
select pg_temp.ben(71);
select pg_temp.kontrol('kapatılan kriter düzenlenemez', pg_temp.duzenle('mekan', 1, 'muzik', 'var') = 'Bu bilgi buradan değiştirilemez.');
reset role;
select pg_temp.kontrol('teyitsiz ya da oylanmış hiçbir değer 2 Evet ya da ekip olmadan dogrulanmis olmadı',
  not exists (select 1 from duzenlemeler where islem = 'duzenle' and yeni ->> 'durum' <> 'teyitsiz'));

-- =====================================================================
-- 13. Aralıklar ve mekân türü (migration 20261219180000)
-- =====================================================================
\echo '--- 13. Aralık seçimi, kesin sayının korunması, mekân türü'
select pg_temp.kontrol('aralik_kapsar sınırları',
  aralik_kapsar('<=1.3', '1.3') and not aralik_kapsar('>1.3', '1.3') and aralik_kapsar('>1.3', '1.31')
  and aralik_kapsar('>=90', '90') and not aralik_kapsar('<90', '90') and aralik_kapsar('<90', '89.99')
  and not aralik_kapsar('<=1.3', '>1.3') and aralik_kapsar('0', '0') and not aralik_kapsar('0', '0.5'));
select pg_temp.kontrol('dB dışında her kriter açık',
  (select string_agg(anahtar, ',') from kriter_tanimlari where aktif and not kullanici_duzenleyebilir and anahtar not in ('muzik', 'kapi_tutamagi')) = 'gurultu_yogun_db');
set role authenticated;
select pg_temp.ben(80);
select pg_temp.kontrol('kesin sayı seçilen aralıktaysa değişmez', pg_temp.duzenle('giris', 1, 'esik_cm', '<=1.3') is null and pg_temp.hal('giris', 1, 'esik_cm') = '1/dogrulanmis');
select pg_temp.duzenle('giris', 1, 'esik_cm', '>1.3');
select pg_temp.kontrol('farklı aralık → teyitsiz, önceki doğrulanmış sayı saklanır', pg_temp.hal('giris', 1, 'esik_cm') = '>1.3/teyitsiz' and (select onceki_deger from alanlar where nesne_turu='giris' and nesne_id=1 and alan_adi='esik_cm') = '1');
select pg_temp.kontrol('giriş türü, saat ve kabin seçilir', pg_temp.duzenle('giris', 4, 'giris_turu', 'ana') is null
  and pg_temp.duzenle('giris', 4, 'acik_saatler', 'Hafta içi ve hafta sonu') is null and pg_temp.duzenle('mekan', 2, 'asansor_kabin', '110 × 140 cm’den küçük') is null);
select pg_temp.duzenle('mekan', 4, 'mekan_turu', 'kafe');
select pg_temp.kontrol('tür aynıysa değişmez', pg_temp.hal('mekan', 4, 'mekan_turu') is null);
select pg_temp.duzenle('mekan', 4, 'mekan_turu', 'spor');
select pg_temp.kontrol('tür farklıysa mekanlar.tur önceki bilgi olur', pg_temp.hal('mekan', 4, 'mekan_turu') = 'spor/teyitsiz'
  and (select onceki_deger from alanlar where nesne_turu='mekan' and nesne_id=4 and alan_adi='mekan_turu') = 'kafe');
select pg_temp.ben(81);
select pg_temp.oy('giris', 1, 'esik_cm', true);
select pg_temp.kontrol('1 Evet ile aralık hâlâ teyitsiz', pg_temp.hal('giris', 1, 'esik_cm') = '>1.3/teyitsiz');
select pg_temp.ben(82);
select pg_temp.oy('giris', 1, 'esik_cm', true);
select pg_temp.kontrol('2 Evet → aralık doğrulandı', pg_temp.hal('giris', 1, 'esik_cm') = '>1.3/dogrulanmis');
set request.jwt.claim.sub = '99999999-9999-4999-8999-999999999999';
select topluluk_geri_al('duzenleme', (select id from topluluk_kaydi_listesi('mekan', 4) where islem = 'duzenle' and alan_adi = 'mekan_turu' limit 1));
select pg_temp.kontrol('ekip türü geri alır: satır boş, mekanlar.tur geçerli', (select deger is null and durum = 'veri_yok' from alanlar where nesne_turu='mekan' and nesne_id=4 and alan_adi='mekan_turu'));
update alanlar set deger = '2', durum = 'dogrulanmis', kaynak = 'ekip' where nesne_turu='giris' and nesne_id=1 and alan_adi='esik_cm';
select pg_temp.kontrol('ekip kesin sayıyı aralığın yerine yazar', pg_temp.hal('giris', 1, 'esik_cm') = '2/dogrulanmis');
select pg_temp.kontrol('dB alanına aralık yazılamaz', pg_temp.hata($$insert into alanlar (nesne_turu, nesne_id, alan_adi, deger, durum) values ('mekan', 2, 'gurultu_yogun_db', '<47', 'teyitsiz')
  on conflict (nesne_turu, nesne_id, alan_adi) do update set deger = excluded.deger$$) = 'Geçersiz değer.');
select pg_temp.kontrol('mekan_turu arşivlenemez', pg_temp.hata($$update kriter_tanimlari set aktif = false where anahtar = 'mekan_turu'$$) like '%sistem kriteri; arşivlenemez.');
reset role;
