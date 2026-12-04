-- Kriter ve filtre tanımları veritabanına taşınır (2026-12-04).
-- Ekip, kriterleri ve filtreleri panelden yönetir: ekleme, düzenleme, sıralama, arşivleme.
-- Hiçbir tanım silinmez; siteyi bozacak değişiklikleri trigger'lar engeller.
--
-- Bu migration MEVCUT VERİYE DOKUNMAZ: binalar, girisler, mekanlar, alanlar, bildirimler,
-- teyitler ve hata_bildirimleri satırları aynen kalır. Önce mevcut satırların yeni kurallardan
-- geçtiği denetlenir; geçmeyen varsa hiçbir şey değiştirilmeden durur.
--
-- Tek transaction içinde çalıştırın (supabase db push zaten öyle yapar; psql'de --single-transaction).
-- Geri alma: supabase/geri-al/20261204120000_kriter_filtre_tanimlari_geri_al.sql
-- Başlangıç tanımları src/data/kriterler.js'ten üretilir (npm run tanim-sql); JS tarafındaki
-- aynı kurallar src/lib/tanimKorumasi.js içindedir, mesajlar birebir aynıdır.

-- ===============================================================
-- 0. ÖN DENETİM: mevcut alanlar ve bildirimler yeni kurallardan geçiyor mu?
--    Geçmeyen satır varsa hiçbir şey değiştirmeden durur ve satırları listeler.
-- ===============================================================
do $$
declare
  hatali text;
begin
  with tanim (anahtar, nesne, tip, izinli, yalniz_ekip) as (
    values
-- >>> OTOMATİK: ON_DENETIM (npm run tanim-sql; elle düzenlemeyin)
      ('giris_turu', 'giris', 'secim', array['ana', 'yan', 'erisilebilir_alternatif'], false),
      ('basamaksiz', 'giris', 'secim', array['var', 'yok'], false),
      ('esik_cm', 'giris', 'sayi', null::text[], false),
      ('kapi_genisligi_cm', 'giris', 'sayi', null::text[], false),
      ('kapi_tipi', 'giris', 'secim', array['otomatik', 'elle'], false),
      ('kapi_acilma', 'giris', 'secim', array['kolay', 'agir'], false),
      ('acik_saatler', 'giris', 'metin', null::text[], false),
      ('rampa_var', 'giris', 'secim', array['var', 'yok'], false),
      ('rampa_genislik_cm', 'giris', 'sayi', null::text[], false),
      ('rampa_egim_yuzde', 'giris', 'sayi', null::text[], false),
      ('asansor_var', 'mekan', 'secim', array['var', 'yok', 'gerek_yok'], false),
      ('asansor_calisiyor', 'mekan', 'secim', array['evet', 'hayir'], false),
      ('asansor_tekerlekli', 'mekan', 'secim', array['uygun', 'uygun_degil'], false),
      ('asansor_kabin', 'mekan', 'metin', null::text[], false),
      ('asansor_kapi_cm', 'mekan', 'sayi', null::text[], false),
      ('ic_kapi_cm', 'mekan', 'sayi', null::text[], false),
      ('erisilebilir_wc', 'mekan', 'secim', array['var', 'yok'], false),
      ('gurultu_yogun', 'mekan', 'secim', array['sessiz', 'orta', 'gurultulu'], false),
      ('gurultu_yogun_db', 'mekan', 'sayi', null::text[], true),
      ('gurultu_sakin', 'mekan', 'secim', array['sessiz', 'orta', 'gurultulu'], false),
      ('muzik', 'mekan', 'secim', array['var', 'yok'], false),
      ('baskin_isik', 'mekan', 'secim', array['dogal', 'led', 'floresan', 'los'], false),
      ('acik_floresan', 'mekan', 'secim', array['var', 'yok'], false),
      ('oturma', 'mekan', 'secim', array['seyrek', 'orta', 'sik'], false),
      ('mobilya_duzeni', 'mekan', 'secim', array['acik', 'sik_dizilmis'], false),
      ('sessiz_alan', 'mekan', 'secim', array['var', 'yok'], false),
      ('alternatif_oturma', 'mekan', 'secim', array['var', 'yok'], false)
-- <<< OTOMATİK: ON_DENETIM
  ),
  satirlar as (
    select 'alanlar' as tablo, id, nesne_turu, alan_adi, deger from public.alanlar
    union all
    select 'bildirimler', id, nesne_turu, alan_adi, deger from public.bildirimler
  )
  select string_agg(format('  %s #%s: %s.%s = %s', s.tablo, s.id, s.nesne_turu, s.alan_adi, coalesce(quote_literal(s.deger), 'null')),
                    E'\n' order by s.tablo, s.id)
    into hatali
    from satirlar s
    left join tanim t on t.anahtar = s.alan_adi
   where t.anahtar is null
      or t.nesne <> s.nesne_turu
      or (s.tablo = 'bildirimler' and t.yalniz_ekip)
      or (s.deger is not null and not case t.tip
            when 'secim' then s.deger = any (t.izinli)
            when 'sayi'  then s.deger ~ '^[0-9]{1,3}(\.[0-9]{1,2})?$'
            else char_length(btrim(s.deger)) >= 1 and char_length(s.deger) <= 200
          end);

  if hatali is not null then
    raise exception E'Migration durduruldu, hiçbir şey değiştirilmedi. Yeni kurallardan geçmeyen satırlar:\n%', hatali;
  end if;
end;
$$;

-- ===============================================================
-- 1. Tablolar
-- ===============================================================
create table public.kriter_tanimlari (
  anahtar        text primary key check (anahtar ~ '^[a-z][a-z0-9_]{1,49}$'),
  nesne          text not null check (nesne in ('giris', 'mekan')),
  grup           text not null check (grup in ('fiziksel', 'duyusal')),
  etiket         text not null check (char_length(btrim(etiket)) between 1 and 120),
  aciklama       text check (char_length(aciklama) <= 1000),
  tip            text not null check (tip in ('secim', 'sayi', 'metin')),
  secenekler     jsonb,          -- [{ "deger": "var", "etiket": "Var" }], yalnızca tip = secim
  birim          text check (char_length(birim) <= 20),
  uygun_en_az    numeric,        -- önerilen sınır (kartta uyarı), yalnızca tip = sayi
  uygun_en_fazla numeric,
  bagli_alan     text,           -- üst alan (ör. rampa_var); bu değerlerden biri değilse alan gizlenir
  bagli_degerler jsonb,          -- ["var"]
  olcum          boolean not null default false,  -- ölçüm zamanı ve cihazı tutulur (gürültü)
  yalniz_ekip    boolean not null default false,  -- kullanıcı bildirimi kabul edilmez (ör. dB)
  kartta         boolean not null default true,   -- false: kartta satır olarak gösterilmez
  temel          boolean not null default false,  -- panelde ve kartta önce gösterilir
  aktif          boolean not null default true,   -- false: arşivde (değerler durur, gizlenir)
  sira           integer not null default 0,
  guncelleme     timestamptz not null default now(),
  check ((tip = 'secim') = (secenekler is not null)),
  check (secenekler is null or jsonb_typeof(secenekler) = 'array'),
  check ((bagli_alan is null) = (bagli_degerler is null)),
  check (bagli_degerler is null or jsonb_typeof(bagli_degerler) = 'array')
);

-- kosullar: alternatifler (VEYA), her alternatif koşullar (VE): [[{ "alan": "rampa_var", "degerler": ["var"] }]]
-- 'kat' alanı mekanlar.kat sütunudur. olcum: { "alan", "en_fazla", "kapsayici" } — ölçüm doğrulanmışsa
-- karar kategoriye değil ölçüme göre verilir (src/lib/eslesme.js).
create table public.filtre_tanimlari (
  anahtar    text primary key check (anahtar ~ '^[a-z][a-z0-9_]{1,49}$'),
  etiket     text not null check (char_length(btrim(etiket)) between 1 and 120),
  aciklama   text check (char_length(aciklama) <= 1000),
  seviye     text not null check (seviye in ('giris', 'mekan')),
  kosullar   jsonb not null check (jsonb_typeof(kosullar) = 'array'),
  olcum      jsonb check (olcum is null or jsonb_typeof(olcum) = 'object'),
  aktif      boolean not null default true,
  sira       integer not null default 0,
  guncelleme timestamptz not null default now()
);

-- Tanımlardaki her değişiklik (trigger yazar; istemci yazamaz, yalnızca ekip okur).
create table public.degisiklik_kaydi (
  id           bigint generated by default as identity primary key,
  tablo        text not null check (tablo in ('kriter_tanimlari', 'filtre_tanimlari')),
  anahtar      text not null,
  islem        text not null check (islem in ('ekle', 'guncelle', 'arsivle', 'geri_al')),
  eski         jsonb,
  yeni         jsonb,
  kullanici_id uuid references auth.users (id) on delete set null,
  tarih        timestamptz not null default now()
);
create index degisiklik_kaydi_tarih_idx on public.degisiklik_kaydi (tarih desc);

-- ===============================================================
-- 2. Başlangıç tanımları: src/data/kriterler.js ile birebir (27 kriter, 8 filtre)
-- ===============================================================
-- >>> OTOMATİK: BASLANGIC (npm run tanim-sql; elle düzenlemeyin)
insert into public.kriter_tanimlari (anahtar, nesne, grup, etiket, aciklama, tip, secenekler, birim, uygun_en_az, uygun_en_fazla, bagli_alan, bagli_degerler, olcum, yalniz_ekip, kartta, temel, aktif, sira) values
  ('giris_turu', 'giris', 'fiziksel', 'Giriş türü', null, 'secim', '[{"deger":"ana","etiket":"Ana giriş"},{"deger":"yan","etiket":"Yan giriş"},{"deger":"erisilebilir_alternatif","etiket":"Erişilebilir alternatif giriş"}]'::jsonb, null, null, null, null, null, false, false, true, true, true, 10),
  ('basamaksiz', 'giris', 'fiziksel', 'Basamaksız giriş', 'Kapıya kadar basamak yok ve eşik en fazla 1,3 cm.', 'secim', '[{"deger":"var","etiket":"Var"},{"deger":"yok","etiket":"Yok"}]'::jsonb, null, null, null, null, null, false, false, true, true, true, 20),
  ('esik_cm', 'giris', 'fiziksel', 'Eşik yüksekliği', null, 'sayi', null, 'cm', null, 1.3, null, null, false, false, true, true, true, 30),
  ('kapi_genisligi_cm', 'giris', 'fiziksel', 'Kapı net genişliği', null, 'sayi', null, 'cm', 90, null, null, null, false, false, true, true, true, 40),
  ('kapi_tipi', 'giris', 'fiziksel', 'Kapı tipi', null, 'secim', '[{"deger":"otomatik","etiket":"Otomatik"},{"deger":"elle","etiket":"Elle açılan"}]'::jsonb, null, null, null, null, null, false, false, true, false, true, 50),
  ('kapi_acilma', 'giris', 'fiziksel', 'Kapının açılması', null, 'secim', '[{"deger":"kolay","etiket":"Kolay"},{"deger":"agir","etiket":"Ağır"}]'::jsonb, null, null, null, null, null, false, false, true, false, true, 60),
  ('acik_saatler', 'giris', 'fiziksel', 'Açık olduğu saatler', null, 'metin', null, null, null, null, null, null, false, false, true, false, true, 70),
  ('rampa_var', 'giris', 'fiziksel', 'Rampa', null, 'secim', '[{"deger":"var","etiket":"Var"},{"deger":"yok","etiket":"Yok"}]'::jsonb, null, null, null, null, null, false, false, true, true, true, 80),
  ('rampa_genislik_cm', 'giris', 'fiziksel', 'Rampa genişliği', null, 'sayi', null, 'cm', 100, null, 'rampa_var', '["var"]'::jsonb, false, false, true, false, true, 90),
  ('rampa_egim_yuzde', 'giris', 'fiziksel', 'Rampa eğimi', 'Yükseklik 15 cm’e kadar en fazla %8; daha yüksekte %7–%5.', 'sayi', null, '%', null, null, 'rampa_var', '["var"]'::jsonb, false, false, true, false, true, 100),
  ('asansor_var', 'mekan', 'fiziksel', 'Asansör', null, 'secim', '[{"deger":"var","etiket":"Var"},{"deger":"yok","etiket":"Yok"},{"deger":"gerek_yok","etiket":"Gerek yok (giriş katı)"}]'::jsonb, null, null, null, null, null, false, false, true, true, true, 110),
  ('asansor_calisiyor', 'mekan', 'fiziksel', 'Asansör çalışıyor mu', null, 'secim', '[{"deger":"evet","etiket":"Evet"},{"deger":"hayir","etiket":"Hayır"}]'::jsonb, null, null, null, 'asansor_var', '["var"]'::jsonb, false, false, true, true, true, 120),
  ('asansor_tekerlekli', 'mekan', 'fiziksel', 'Asansör tekerlekli sandalyeye', 'Uygun: kabin en az 110 × 140 cm, kapı en az 90 cm (TS EN 81-70).', 'secim', '[{"deger":"uygun","etiket":"Uygun"},{"deger":"uygun_degil","etiket":"Uygun değil"}]'::jsonb, null, null, null, 'asansor_var', '["var"]'::jsonb, false, false, true, false, true, 130),
  ('asansor_kabin', 'mekan', 'fiziksel', 'Asansör kabin ölçüsü (cm)', null, 'metin', null, null, null, null, 'asansor_var', '["var"]'::jsonb, false, false, true, false, true, 140),
  ('asansor_kapi_cm', 'mekan', 'fiziksel', 'Asansör kapı genişliği', null, 'sayi', null, 'cm', 90, null, 'asansor_var', '["var"]'::jsonb, false, false, true, false, true, 150),
  ('ic_kapi_cm', 'mekan', 'fiziksel', 'Mekân kapısı net genişliği', null, 'sayi', null, 'cm', 90, null, null, null, false, false, true, false, true, 160),
  ('erisilebilir_wc', 'mekan', 'fiziksel', 'Erişilebilir tuvalet (aynı katta)', null, 'secim', '[{"deger":"var","etiket":"Var"},{"deger":"yok","etiket":"Yok"}]'::jsonb, null, null, null, null, null, false, false, true, false, true, 170),
  ('gurultu_yogun', 'mekan', 'duyusal', 'Gürültü (yoğun saat)', null, 'secim', '[{"deger":"sessiz","etiket":"Sessiz"},{"deger":"orta","etiket":"Orta"},{"deger":"gurultulu","etiket":"Gürültülü"}]'::jsonb, null, null, null, null, null, true, false, true, true, true, 180),
  ('gurultu_yogun_db', 'mekan', 'duyusal', 'Gürültü ölçümü (yoğun saat)', 'Yoğun saatte ölçülen ortalama ses düzeyi (dB). Referans cihaz: iPad + NIOSH SLM. 47–53 dB “sınıra yakın” sayılır; “Sessiz” filtresi için ölçüm 47 dB’in altında olmalı.', 'sayi', null, 'dB', null, null, null, null, true, true, false, true, true, 190),
  ('gurultu_sakin', 'mekan', 'duyusal', 'Gürültü (sakin saat)', null, 'secim', '[{"deger":"sessiz","etiket":"Sessiz"},{"deger":"orta","etiket":"Orta"},{"deger":"gurultulu","etiket":"Gürültülü"}]'::jsonb, null, null, null, null, null, true, false, true, false, true, 200),
  ('muzik', 'mekan', 'duyusal', 'Arka plan müziği', null, 'secim', '[{"deger":"var","etiket":"Var"},{"deger":"yok","etiket":"Yok"}]'::jsonb, null, null, null, null, null, false, false, true, false, true, 210),
  ('baskin_isik', 'mekan', 'duyusal', 'Baskın ışık', 'Ana oturma alanındaki baskın ışık kaynağı; gün ışığı ve lamba eşitse lamba türü yazılır.', 'secim', '[{"deger":"dogal","etiket":"Ağırlıklı doğal"},{"deger":"led","etiket":"LED"},{"deger":"floresan","etiket":"Floresan"},{"deger":"los","etiket":"Loş"}]'::jsonb, null, null, null, null, null, false, false, true, true, true, 220),
  ('acik_floresan', 'mekan', 'duyusal', 'Açıkta floresan tüp', null, 'secim', '[{"deger":"var","etiket":"Var"},{"deger":"yok","etiket":"Yok"}]'::jsonb, null, null, null, null, null, false, false, true, true, true, 230),
  ('oturma', 'mekan', 'duyusal', 'Oturma yoğunluğu', 'Masalar arası tipik geçiş genişliği (TS 9111): Sık < 90 cm ya da sandalyeler birbirine değiyor; Orta ≥ 90 cm; Seyrek ≥ 150 cm.', 'secim', '[{"deger":"seyrek","etiket":"Seyrek"},{"deger":"orta","etiket":"Orta"},{"deger":"sik","etiket":"Sık"}]'::jsonb, null, null, null, null, null, false, false, true, true, true, 240),
  ('mobilya_duzeni', 'mekan', 'duyusal', 'Mobilya düzeni', null, 'secim', '[{"deger":"acik","etiket":"Açık"},{"deger":"sik_dizilmis","etiket":"Sık dizilmiş"}]'::jsonb, null, null, null, null, null, false, false, true, false, true, 250),
  ('sessiz_alan', 'mekan', 'duyusal', 'Ayrı sessiz köşe/oda', null, 'secim', '[{"deger":"var","etiket":"Var"},{"deger":"yok","etiket":"Yok"}]'::jsonb, null, null, null, null, null, false, false, true, false, true, 260),
  ('alternatif_oturma', 'mekan', 'duyusal', 'Alternatif oturma alanı', null, 'secim', '[{"deger":"var","etiket":"Var"},{"deger":"yok","etiket":"Yok"}]'::jsonb, null, null, null, null, null, false, false, true, false, true, 270);

insert into public.filtre_tanimlari (anahtar, etiket, aciklama, seviye, kosullar, olcum, aktif, sira) values
  ('basamaksiz', 'Basamaksız giriş', null, 'giris', '[[{"alan":"basamaksiz","degerler":["var"]}]]'::jsonb, null, true, 10),
  ('rampa', 'Rampa var', null, 'giris', '[[{"alan":"rampa_var","degerler":["var"]}],[{"alan":"basamaksiz","degerler":["var"]}]]'::jsonb, null, true, 20),
  ('asansor', 'Asansörle ulaşılabilir', null, 'mekan', '[[{"alan":"kat","degerler":[0]}],[{"alan":"asansor_var","degerler":["var"]},{"alan":"asansor_calisiyor","degerler":["evet"]}]]'::jsonb, null, true, 30),
  ('sessiz', 'Sessiz', null, 'mekan', '[[{"alan":"gurultu_yogun","degerler":["sessiz"]}]]'::jsonb, '{"alan":"gurultu_yogun_db","en_fazla":47,"kapsayici":false}'::jsonb, true, 40),
  ('orta_gurultu', 'Orta gürültü', null, 'mekan', '[[{"alan":"gurultu_yogun","degerler":["sessiz","orta"]}]]'::jsonb, '{"alan":"gurultu_yogun_db","en_fazla":70,"kapsayici":true}'::jsonb, true, 50),
  ('dogal_isik', 'Doğal ışık', null, 'mekan', '[[{"alan":"baskin_isik","degerler":["dogal"]}]]'::jsonb, null, true, 60),
  ('floresan_yok', 'Açıkta floresan yok', null, 'mekan', '[[{"alan":"acik_floresan","degerler":["yok"]}]]'::jsonb, null, true, 70),
  ('seyrek_oturma', 'Seyrek oturma', null, 'mekan', '[[{"alan":"oturma","degerler":["seyrek"]}]]'::jsonb, null, true, 80);
-- <<< OTOMATİK: BASLANGIC

-- ===============================================================
-- 3. Değer doğrulaması tablodan okunur. CHECK kısıtları immutable fonksiyon ister;
--    tablo okuyan fonksiyonla CHECK olmaz. Aynı denetim BEFORE trigger'larına taşınır.
-- ===============================================================
do $$
declare
  r record;
begin
  for r in
    select conrelid::regclass as tablo, conname
      from pg_constraint
     where contype = 'c'
       and conrelid in ('public.alanlar'::regclass, 'public.bildirimler'::regclass)
       and pg_get_constraintdef(oid) ~ 'gecerli_kriter'
  loop
    execute format('alter table %s drop constraint %I', r.tablo, r.conname);
  end loop;
end;
$$;
-- Yerini bildirim_alan_kontrol() alır (yalniz_ekip sütunu).
alter table public.bildirimler drop constraint if exists bildirimler_yalniz_ekip_alani_check;

create or replace function public.gecerli_kriter(p_nesne_turu text, p_alan text, p_deger text)
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce((
    select case k.tip
             when 'secim' then exists (select 1 from jsonb_array_elements(k.secenekler) s where s ->> 'deger' = p_deger)
             when 'sayi'  then p_deger ~ '^[0-9]{1,3}(\.[0-9]{1,2})?$'
             else char_length(btrim(p_deger)) >= 1 and char_length(p_deger) <= 200
           end
      from public.kriter_tanimlari k
     where k.anahtar = p_alan and k.nesne = p_nesne_turu and k.aktif
  ), false);
$$;

create or replace function public.gecerli_kriter_anahtari(p_nesne_turu text, p_alan text)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (select 1 from public.kriter_tanimlari where anahtar = p_alan and nesne = p_nesne_turu and aktif);
$$;

-- alanlar: kriter tanımlı, nesnesi doğru, aktif; değer geçerli.
create function public.alan_kontrol()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  k public.kriter_tanimlari%rowtype;
begin
  select * into k from public.kriter_tanimlari where anahtar = new.alan_adi;
  if not found or k.nesne <> new.nesne_turu then
    raise exception 'Geçersiz değer.' using errcode = 'check_violation', detail = format('Tanımsız kriter: %s.%s', new.nesne_turu, new.alan_adi);
  end if;
  if not k.aktif then
    raise exception '“%” kriteri arşivde; yeni değer yazılamaz.', k.etiket using errcode = 'check_violation';
  end if;
  if new.deger is not null and not public.gecerli_kriter(new.nesne_turu, new.alan_adi, new.deger) then
    raise exception 'Geçersiz değer.' using errcode = 'check_violation', detail = format('%s = %s', new.alan_adi, new.deger);
  end if;
  return new;
end;
$$;

create trigger alan_kontrol
  before insert or update on public.alanlar
  for each row execute function public.alan_kontrol();

-- bildirimler: aynı denetim + yalnızca ekibin girdiği alanlar (yalniz_ekip) kullanıcıdan alınmaz.
create function public.bildirim_alan_kontrol()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  k public.kriter_tanimlari%rowtype;
begin
  select * into k from public.kriter_tanimlari where anahtar = new.alan_adi;
  if found and not k.aktif then
    raise exception '“%” kriteri arşivde; yeni değer yazılamaz.', k.etiket using errcode = 'check_violation';
  end if;
  if not found or k.yalniz_ekip or not public.gecerli_kriter(new.nesne_turu, new.alan_adi, new.deger) then
    raise exception 'Geçersiz değer.' using errcode = 'check_violation', detail = format('%s.%s = %s', new.nesne_turu, new.alan_adi, new.deger);
  end if;
  return new;
end;
$$;

-- Ad sırası: bildirim_alan_kontrol, bildirim_hazirla'dan önce çalışır (aynı olayda alfabetik).
create trigger bildirim_alan_kontrol
  before insert or update of nesne_turu, alan_adi, deger on public.bildirimler
  for each row execute function public.bildirim_alan_kontrol();

-- ===============================================================
-- 4. Bozulma koruması (src/lib/tanimKorumasi.js ile aynı kurallar ve mesajlar)
-- ===============================================================

-- Kodun adıyla kullandığı kriterler: arşivlenemez; anahtar, nesne ve tip değişmez.
create function public.sistem_kriteri(p_anahtar text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_anahtar in ('basamaksiz', 'rampa_var', 'asansor_var', 'asansor_calisiyor', 'gurultu_yogun', 'gurultu_yogun_db');
$$;

-- Bir kriteri koşullarında ya da ölçüm kuralında kullanan aktif filtrelerin adları ('“A”, “B”').
create function public.kriteri_kullanan_filtreler(p_anahtar text, p_deger text default null)
returns text
language sql
stable
set search_path = ''
as $$
  select string_agg(format('“%s”', f.etiket), ', ' order by f.sira, f.anahtar collate "C")
    from public.filtre_tanimlari f
   where f.aktif
     and (
       (p_deger is null and f.olcum ->> 'alan' = p_anahtar)
       or exists (
         select 1
           from jsonb_array_elements(f.kosullar) alt, jsonb_array_elements(alt) k
          where k ->> 'alan' = p_anahtar
            and (p_deger is null or k -> 'degerler' ? p_deger)
       )
     );
$$;

-- Bir kriterin (ya da bir değerinin) kaç kayıtta kullanıldığı: alanlar + bildirimler.
create function public.kriter_deger_sayisi(p_anahtar text, p_deger text default null)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select (select count(*) from public.alanlar
           where alan_adi = p_anahtar and deger is not null and (p_deger is null or deger = p_deger))::integer
       + (select count(*) from public.bildirimler
           where alan_adi = p_anahtar and (p_deger is null or deger = p_deger))::integer;
$$;

create function public.kriter_tanim_kontrol()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  ust public.kriter_tanimlari%rowtype;
  s jsonb;
  gorulen text[] := '{}';
  kullanan text;
  cocuklar text;
  sayi integer;
  eski_deger text;
begin
  if tg_op = 'DELETE' then
    raise exception 'Tanımlar silinmez; arşivleyin.' using errcode = 'restrict_violation';
  end if;
  new.guncelleme := now();

  if char_length(btrim(coalesce(new.etiket, ''))) not between 1 and 120 then
    raise exception 'Etiket 1 ile 120 karakter arasında olmalı.' using errcode = 'check_violation';
  end if;
  if tg_op = 'INSERT' then
    if new.anahtar is null or new.anahtar !~ '^[a-z][a-z0-9_]{1,49}$' then
      raise exception 'Anahtar küçük harf, rakam ve alt çizgiden oluşmalı, harfle başlamalı (2–50 karakter).' using errcode = 'check_violation';
    end if;
    if exists (select 1 from public.kriter_tanimlari where anahtar = new.anahtar) then
      raise exception '“%” anahtarı zaten kullanılıyor (arşivdekiler dahil). Farklı bir ad deneyin.', new.anahtar using errcode = 'unique_violation';
    end if;
  elsif new.anahtar <> old.anahtar then
    raise exception 'Anahtar değiştirilemez: kayıtlı değerler bu anahtarla bağlı.' using errcode = 'check_violation';
  end if;
  if new.nesne not in ('giris', 'mekan') or new.grup not in ('fiziksel', 'duyusal') or new.tip not in ('secim', 'sayi', 'metin') then
    raise exception 'Nesne, grup ya da tip geçersiz.' using errcode = 'check_violation';
  end if;

  -- Seçenekler
  if new.tip = 'secim' then
    if new.secenekler is null or jsonb_typeof(new.secenekler) <> 'array' or jsonb_array_length(new.secenekler) = 0 then
      raise exception 'Seçenekli kriterde en az bir seçenek olmalı.' using errcode = 'check_violation';
    end if;
    for s in select value from jsonb_array_elements(new.secenekler) loop
      if coalesce(s ->> 'deger', '') !~ '^[a-z0-9_]{1,50}$' then
        raise exception '“%” seçenek değeri küçük harf, rakam ve alt çizgiden oluşmalı.', coalesce(s ->> 'deger', '') using errcode = 'check_violation';
      end if;
      if char_length(btrim(coalesce(s ->> 'etiket', ''))) not between 1 and 120 then
        raise exception 'Her seçeneğin 1–120 karakterlik bir etiketi olmalı.' using errcode = 'check_violation';
      end if;
      if (s ->> 'deger') = any (gorulen) then
        raise exception '“%” seçenek değeri birden fazla kez geçiyor.', s ->> 'deger' using errcode = 'check_violation';
      end if;
      gorulen := gorulen || (s ->> 'deger');
    end loop;
  end if;

  -- Önerilen sınır
  if new.uygun_en_az is not null or new.uygun_en_fazla is not null then
    if new.tip <> 'sayi' then
      raise exception 'Önerilen sınır yalnızca sayısal kriterde kullanılabilir.' using errcode = 'check_violation';
    end if;
    if new.uygun_en_az > new.uygun_en_fazla then
      raise exception 'Önerilen en az, önerilen en fazladan büyük olamaz.' using errcode = 'check_violation';
    end if;
  end if;

  -- Bağlı alan
  if new.bagli_alan is not null and new.aktif then
    select * into ust from public.kriter_tanimlari where anahtar = new.bagli_alan;
    if not found or ust.anahtar = new.anahtar or not ust.aktif or ust.nesne <> new.nesne or ust.tip <> 'secim'
       or jsonb_typeof(new.bagli_degerler) <> 'array' or jsonb_array_length(new.bagli_degerler) = 0
       or exists (
         select 1 from jsonb_array_elements_text(new.bagli_degerler) d
          where not exists (select 1 from jsonb_array_elements(ust.secenekler) x where x ->> 'deger' = d)
       ) then
      raise exception 'Bağlı olduğu alan aynı nesnede, aktif ve seçenekli bir kriter olmalı; istenen değerler onun seçeneklerinden olmalı.' using errcode = 'check_violation';
    end if;
  end if;

  if tg_op = 'INSERT' then
    return new;
  end if;

  -- Güncelleme: kilitler
  kullanan := public.kriteri_kullanan_filtreler(old.anahtar);
  sayi := public.kriter_deger_sayisi(old.anahtar);

  if old.aktif and not new.aktif then
    if public.sistem_kriteri(old.anahtar) then
      raise exception '“%” bir sistem kriteri; arşivlenemez.', old.etiket using errcode = 'check_violation';
    end if;
    if kullanan is not null then
      raise exception '“%” şu aktif filtrelerde kullanılıyor: %. Önce bu filtreleri düzenleyin ya da arşivleyin.', old.etiket, kullanan using errcode = 'check_violation';
    end if;
    select string_agg(format('“%s”', c.etiket), ', ' order by c.sira, c.anahtar collate "C") into cocuklar
      from public.kriter_tanimlari c where c.aktif and c.bagli_alan = old.anahtar;
    if cocuklar is not null then
      raise exception 'Şu kriterler “%” kriterine bağlı: %. Önce onların bağlantısını kaldırın ya da arşivleyin.', old.etiket, cocuklar using errcode = 'check_violation';
    end if;
  end if;

  if new.nesne <> old.nesne or new.tip <> old.tip then
    if public.sistem_kriteri(old.anahtar) then
      raise exception '“%” bir sistem kriteri; nesnesi ve tipi değiştirilemez.', old.etiket using errcode = 'check_violation';
    end if;
    if kullanan is not null then
      raise exception '“%” şu aktif filtrelerde kullanılıyor: %. Nesnesi ve tipi değiştirilemez.', old.etiket, kullanan using errcode = 'check_violation';
    end if;
    if sayi > 0 then
      raise exception '“%” kriterinin % kayıtta değeri var; nesnesi ve tipi değiştirilemez.', old.etiket, sayi using errcode = 'check_violation';
    end if;
  end if;

  -- Kaldırılan seçenek değerleri (etiket değişebilir)
  if old.tip = 'secim' and new.tip = 'secim' then
    for eski_deger in select x ->> 'deger' from jsonb_array_elements(old.secenekler) x loop
      continue when exists (select 1 from jsonb_array_elements(new.secenekler) y where y ->> 'deger' = eski_deger);
      kullanan := public.kriteri_kullanan_filtreler(old.anahtar, eski_deger);
      if kullanan is not null then
        raise exception '“%” seçeneği şu filtrelerde kullanılıyor: %. Kaldırılamaz (etiketini değiştirebilirsiniz).', eski_deger, kullanan using errcode = 'check_violation';
      end if;
      sayi := public.kriter_deger_sayisi(old.anahtar, eski_deger);
      if sayi > 0 then
        raise exception '“%” seçeneği % kayıtta kullanılıyor. Kaldırılamaz (etiketini değiştirebilirsiniz).', eski_deger, sayi using errcode = 'check_violation';
      end if;
      select string_agg(format('“%s”', c.etiket), ', ' order by c.sira, c.anahtar collate "C") into cocuklar
        from public.kriter_tanimlari c
       where c.aktif and c.bagli_alan = old.anahtar and c.bagli_degerler ? eski_deger;
      if cocuklar is not null then
        raise exception '“%” seçeneğine şu kriterler bağlı: %. Kaldırılamaz.', eski_deger, cocuklar using errcode = 'check_violation';
      end if;
    end loop;
  end if;

  return new;
end;
$$;

create trigger kriter_tanim_kontrol
  before insert or update or delete on public.kriter_tanimlari
  for each row execute function public.kriter_tanim_kontrol();

create function public.filtre_tanim_kontrol()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  alt jsonb;
  kosul jsonb;
  k public.kriter_tanimlari%rowtype;
  yanlis text;
begin
  if tg_op = 'DELETE' then
    raise exception 'Tanımlar silinmez; arşivleyin.' using errcode = 'restrict_violation';
  end if;
  new.guncelleme := now();

  if char_length(btrim(coalesce(new.etiket, ''))) not between 1 and 120 then
    raise exception 'Etiket 1 ile 120 karakter arasında olmalı.' using errcode = 'check_violation';
  end if;
  if tg_op = 'INSERT' then
    if new.anahtar is null or new.anahtar !~ '^[a-z][a-z0-9_]{1,49}$' then
      raise exception 'Anahtar küçük harf, rakam ve alt çizgiden oluşmalı, harfle başlamalı (2–50 karakter).' using errcode = 'check_violation';
    end if;
    if exists (select 1 from public.filtre_tanimlari where anahtar = new.anahtar) then
      raise exception '“%” anahtarı zaten kullanılıyor (arşivdekiler dahil). Farklı bir ad deneyin.', new.anahtar using errcode = 'unique_violation';
    end if;
  elsif new.anahtar <> old.anahtar then
    raise exception 'Anahtar değiştirilemez: kayıtlı değerler bu anahtarla bağlı.' using errcode = 'check_violation';
  end if;
  if new.seviye not in ('giris', 'mekan') then
    raise exception 'Filtre seviyesi geçersiz.' using errcode = 'check_violation';
  end if;
  if not new.aktif then
    return new;  -- arşivlenen filtrenin koşulları denetlenmez
  end if;

  if jsonb_typeof(new.kosullar) <> 'array' or jsonb_array_length(new.kosullar) = 0
     or exists (select 1 from jsonb_array_elements(new.kosullar) a where jsonb_typeof(a) <> 'array' or jsonb_array_length(a) = 0) then
    raise exception 'Filtrede en az bir koşul olmalı; boş alternatif olamaz.' using errcode = 'check_violation';
  end if;

  for alt in select value from jsonb_array_elements(new.kosullar) loop
    for kosul in select value from jsonb_array_elements(alt) loop
      if coalesce(kosul ->> 'alan', '') = '' then
        raise exception 'Her koşul için bir kriter seçin.' using errcode = 'check_violation';
      end if;
      if kosul ->> 'alan' = 'kat' then
        if new.seviye <> 'mekan' or jsonb_typeof(kosul -> 'degerler') is distinct from 'array'
           or jsonb_array_length(kosul -> 'degerler') = 0
           or exists (
             select 1 from jsonb_array_elements(kosul -> 'degerler') d
              where jsonb_typeof(d) <> 'number' or (d::text)::numeric <> trunc((d::text)::numeric)
                 or (d::text)::numeric not between -5 and 50
           ) then
          raise exception 'Kat koşulu yalnızca mekân filtresinde ve -5 ile 50 arasındaki tam sayılarla kullanılır.' using errcode = 'check_violation';
        end if;
        continue;
      end if;

      select * into k from public.kriter_tanimlari where anahtar = kosul ->> 'alan' and aktif;
      if not found then
        raise exception 'Koşuldaki “%” kriteri yok ya da arşivde.', coalesce(kosul ->> 'alan', '') using errcode = 'check_violation';
      end if;
      if k.nesne <> new.seviye then
        raise exception '“%” bu seviyede kullanılamaz (filtre % seviyesinde).', k.etiket,
          case new.seviye when 'giris' then 'giriş' else 'mekân' end using errcode = 'check_violation';
      end if;
      if k.tip <> 'secim' then
        raise exception '“%” seçenekli bir kriter değil; koşullarda yalnızca seçenekli kriterler kullanılır.', k.etiket using errcode = 'check_violation';
      end if;
      if jsonb_typeof(kosul -> 'degerler') is distinct from 'array' or jsonb_array_length(kosul -> 'degerler') = 0 then
        raise exception '“%” koşulunda en az bir değer seçin.', k.etiket using errcode = 'check_violation';
      end if;
      select d into yanlis
        from jsonb_array_elements_text(kosul -> 'degerler') with ordinality as x (d, n)
       where not exists (select 1 from jsonb_array_elements(k.secenekler) s where s ->> 'deger' = x.d)
       order by n
       limit 1;
      if yanlis is not null then
        raise exception '“%” değeri “%” kriterinde yok.', yanlis, k.etiket using errcode = 'check_violation';
      end if;
    end loop;
  end loop;

  if new.olcum is not null then
    select * into k from public.kriter_tanimlari where anahtar = new.olcum ->> 'alan' and aktif;
    if new.seviye <> 'mekan' or not found or k.nesne <> 'mekan' or k.tip <> 'sayi'
       or jsonb_typeof(new.olcum -> 'en_fazla') is distinct from 'number'
       or (new.olcum ->> 'en_fazla')::numeric not between 0 and 999 then
      raise exception 'Ölçüm kuralı yalnızca mekân filtresinde, aktif ve sayısal bir mekân kriteriyle, 0–999 arası bir sınırla kullanılır.' using errcode = 'check_violation';
    end if;
  end if;

  return new;
end;
$$;

create trigger filtre_tanim_kontrol
  before insert or update or delete on public.filtre_tanimlari
  for each row execute function public.filtre_tanim_kontrol();

-- ===============================================================
-- 5. Değişiklik kaydı (başlangıç tanımlarından SONRA kurulur; 35 ilk satır kayda düşmez)
-- ===============================================================
create function public.degisiklik_kaydet()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and (to_jsonb(old) - 'guncelleme') = (to_jsonb(new) - 'guncelleme') then
    return null;  -- gerçek değişiklik yok
  end if;
  insert into public.degisiklik_kaydi (tablo, anahtar, islem, eski, yeni, kullanici_id)
  values (
    tg_table_name,
    new.anahtar,
    case
      when tg_op = 'INSERT' then 'ekle'
      when old.aktif and not new.aktif then 'arsivle'
      when not old.aktif and new.aktif then 'geri_al'
      else 'guncelle'
    end,
    case when tg_op = 'UPDATE' then to_jsonb(old) - 'guncelleme' end,
    to_jsonb(new) - 'guncelleme',
    auth.uid()
  );
  return null;
end;
$$;

create trigger kriter_degisiklik_kaydi
  after insert or update on public.kriter_tanimlari
  for each row execute function public.degisiklik_kaydet();
create trigger filtre_degisiklik_kaydi
  after insert or update on public.filtre_tanimlari
  for each row execute function public.degisiklik_kaydet();

-- Paneldeki "Son değişiklikler": e-posta yalnızca ekibe görünür (tablolarda e-posta tutulmaz).
create function public.degisiklik_kaydi_listesi(p_tablo text default null, p_sinir integer default 20)
returns table (
  id bigint,
  tablo text,
  anahtar text,
  islem text,
  eski jsonb,
  yeni jsonb,
  eposta text,
  tarih timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.ekip_mi() then
    raise exception 'Bu işlem için yetkiniz yok.' using errcode = '42501';
  end if;
  return query
    select d.id, d.tablo, d.anahtar, d.islem, d.eski, d.yeni, u.email::text, d.tarih
      from public.degisiklik_kaydi d
      left join auth.users u on u.id = d.kullanici_id
     where p_tablo is null or d.tablo = p_tablo
     order by d.tarih desc, d.id desc
     limit least(greatest(coalesce(p_sinir, 20), 1), 200);
end;
$$;

-- ===============================================================
-- 6. Row Level Security: herkes tanımları okur; yalnızca ekip ekler ve günceller; silme yok.
-- ===============================================================
alter table public.kriter_tanimlari enable row level security;
alter table public.filtre_tanimlari enable row level security;
alter table public.degisiklik_kaydi enable row level security;

create policy "herkes okur" on public.kriter_tanimlari for select to anon, authenticated using (true);
create policy "ekip ekler" on public.kriter_tanimlari for insert to authenticated with check (public.ekip_mi());
create policy "ekip günceller" on public.kriter_tanimlari for update to authenticated
  using (public.ekip_mi()) with check (public.ekip_mi());

create policy "herkes okur" on public.filtre_tanimlari for select to anon, authenticated using (true);
create policy "ekip ekler" on public.filtre_tanimlari for insert to authenticated with check (public.ekip_mi());
create policy "ekip günceller" on public.filtre_tanimlari for update to authenticated
  using (public.ekip_mi()) with check (public.ekip_mi());

create policy "ekip okur" on public.degisiklik_kaydi for select to authenticated using (public.ekip_mi());

-- Trigger ve iç fonksiyonlar RPC ile çağrılamaz; yalnızca değişiklik listesi ekibe açılır.
revoke execute on function public.alan_kontrol() from public;
revoke execute on function public.bildirim_alan_kontrol() from public;
revoke execute on function public.kriter_tanim_kontrol() from public;
revoke execute on function public.filtre_tanim_kontrol() from public;
revoke execute on function public.degisiklik_kaydet() from public;
revoke execute on function public.kriter_deger_sayisi(text, text) from public;
revoke execute on function public.degisiklik_kaydi_listesi(text, integer) from public;
grant execute on function public.degisiklik_kaydi_listesi(text, integer) to authenticated;
