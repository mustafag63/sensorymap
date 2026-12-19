-- Her kriter kullanıcıya açık (2026-12-19, ikinci adım). Kararlar: docs/KARARLAR.md "Herkes düzenler".
-- 20261219120000_topluluk.sql'den SONRA çalıştırılır. Tek transaction içinde çalıştırın.
-- Geri alma: supabase/geri-al/20261219180000_aralik_ve_tur_geri_al.sql
--
--  1. Sayılar ve saatler de düzenlenir, ama yazılmaz: kullanıcı hazır seçeneklerden birini seçer.
--     Sayıda seçenek bir aralıktır ve alanlar.deger içinde işaretiyle durur: '<=1.3', '>1.3', '>=90', '<90'.
--     Kesin sayıyı yalnızca ekip girer. Tek kapalı kriter: gurultu_yogun_db.
--  2. Mekân türü kriter gibi yönetilir (mekan_turu). Satırı olmayan mekânda mekanlar.tur geçerlidir.
--
-- MEVCUT VERİ: alanlar, bildirimler ve teyitler satırlarına dokunulmaz. mekanlar.tur yalnızca pilot
-- listesindeki spor salonu ve koridorlarda 'diger' yerine 'spor' / 'koridor' olur.

-- ===============================================================
-- 1. Hazır seçenekler
-- ===============================================================
-- Bir seçenek ('0', '<=1.3', '>=90') bu değeri kapsıyor mu? (src/lib/aralik.js ile aynı)
create function public.aralik_kapsar(p_secenek text, p_deger text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case
    when p_secenek = p_deger then true
    when p_deger !~ '^[0-9]{1,3}(\.[0-9]{1,2})?$' or p_secenek !~ '^(<=|<|>=|>)[0-9]{1,3}(\.[0-9]{1,2})?$' then false
    when p_secenek like '<=%' then p_deger::numeric <= substr(p_secenek, 3)::numeric
    when p_secenek like '>=%' then p_deger::numeric >= substr(p_secenek, 3)::numeric
    when p_secenek like '<%'  then p_deger::numeric <  substr(p_secenek, 2)::numeric
    else p_deger::numeric > substr(p_secenek, 2)::numeric
  end;
$$;

-- Değerin karşılığı olan (ilk) hazır seçenek; yoksa null.
create function public.hazir_secenegi(p_secenekler jsonb, p_deger text)
returns text
language sql
immutable
set search_path = ''
as $$
  select s.deger from jsonb_array_elements_text(p_secenekler) with ordinality s (deger, sira)
   where public.aralik_kapsar(s.deger, p_deger) order by s.sira limit 1;
$$;

create function public.hazir_secenekler_gecerli(p_tip text, p_secenekler jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_secenekler is null or (
    p_tip in ('sayi', 'metin') and jsonb_typeof(p_secenekler) = 'array'
    and (select count(*) between 2 and 6 and count(distinct s) = count(*)
            and bool_and(case p_tip when 'sayi' then s ~ '^(<=|<|>=|>)?[0-9]{1,3}(\.[0-9]{1,2})?$'
                                    else char_length(btrim(s)) between 1 and 200 end)
           from jsonb_array_elements_text(case when jsonb_typeof(p_secenekler) = 'array' then p_secenekler else '[]' end) s));
$$;

alter table public.kriter_tanimlari
  add column hazir_secenekler jsonb,  -- tip sayi / metin: kullanıcının seçebildiği değerler, sırayla
  add constraint kriter_hazir_check check (public.hazir_secenekler_gecerli(tip, hazir_secenekler)),
  drop constraint kriter_duzenleme_check,
  add constraint kriter_duzenleme_check check (
    not kullanici_duzenleyebilir or (not yalniz_ekip and (tip = 'secim' or hazir_secenekler is not null)));

-- Aralık yalnızca hazır seçeneği olan sayısal kriterde geçerlidir (dB'de değil).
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
                               or (k.hazir_secenekler is not null and not k.yalniz_ekip and p_deger ~ '^(<=|<|>=|>)[0-9]{1,3}(\.[0-9]{1,2})?$')
             else char_length(btrim(p_deger)) >= 1 and char_length(p_deger) <= 200
           end
      from public.kriter_tanimlari k
     where k.anahtar = p_alan and k.nesne = p_nesne_turu and k.aktif
  ), false);
$$;

-- ===============================================================
-- 2. Tanımlar: seçenekler kriterin kendi sınırıyla aynı (src/data/kriterler.js; kriterler.test.js denetler)
-- ===============================================================
alter table public.kriter_tanimlari disable trigger user;
update public.kriter_tanimlari k set hazir_secenekler = v.secenekler::jsonb
  from (values
    -- >>> HAZIR SEÇENEKLER
    ('esik_cm', '["0","<=1.3",">1.3"]'),
    ('kapi_genisligi_cm', '[">=90","<90"]'),
    ('acik_saatler', '["Yalnızca hafta içi","Hafta içi ve hafta sonu","Her zaman (24 saat)"]'),
    ('rampa_genislik_cm', '[">=100","<100"]'),
    ('rampa_egim_yuzde', '["<=8",">8"]'),
    ('asansor_kabin', '["110 × 140 cm ya da daha büyük","110 × 140 cm’den küçük"]'),
    ('asansor_kapi_cm', '[">=90","<90"]'),
    ('ic_kapi_cm', '[">=90","<90"]')
    -- <<< HAZIR SEÇENEKLER
  ) v (anahtar, secenekler)
 where k.anahtar = v.anahtar and k.tip in ('sayi', 'metin');

-- Tek istisna ekibin dB ölçümü (yalniz_ekip). Ekibin eklediği hazır seçeneksiz sayı/metin kriterleri
-- panelden seçenek yazılınca açılır.
update public.kriter_tanimlari set kullanici_duzenleyebilir = true
 where not yalniz_ekip and (tip = 'secim' or hazir_secenekler is not null);

insert into public.kriter_tanimlari (anahtar, nesne, grup, etiket, tip, secenekler, temel, kullanici_duzenleyebilir, sira) values
  ('mekan_turu', 'mekan', 'fiziksel', 'Mekân türü', 'secim',
   '[{"deger":"kutuphane","etiket":"Kütüphane"},{"deger":"calisma_salonu","etiket":"Çalışma alanı"},{"deger":"yemekhane","etiket":"Yemekhane"},{"deger":"kafe","etiket":"Kafe"},{"deger":"spor","etiket":"Spor alanı"},{"deger":"koridor","etiket":"Koridor"},{"deger":"diger","etiket":"Diğer"}]',
   true, true, 105);
alter table public.kriter_tanimlari enable trigger user;

-- Kod mekan_turu'nu adıyla kullanır (sıralama, sayfa başlığı): arşivlenemez.
create or replace function public.sistem_kriteri(p_anahtar text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_anahtar in ('basamaksiz', 'rampa_var', 'asansor_var', 'asansor_calisiyor', 'gurultu_yogun', 'gurultu_yogun_db', 'mekan_turu');
$$;

-- Türler artık kriter seçenekleridir; mekanlar.tur yalnızca biçimce denetlenir.
alter table public.mekanlar drop constraint mekanlar_tur_check;
alter table public.mekanlar add constraint mekanlar_tur_check check (tur ~ '^[a-z0-9_]{1,50}$');
update public.mekanlar set tur = 'spor' where tur = 'diger' and ad = 'Antrenman salonu';
update public.mekanlar set tur = 'koridor' where tur = 'diger' and ad in ('Lab koridorları / asansör holü', 'Koridorlar A–F');

-- ===============================================================
-- 3. alan_duzenle: sayı ve metinde yalnızca hazır seçenek; tür satırı yoksa mekanlar.tur geçerli
-- ===============================================================
create or replace function public.alan_duzenle(p_nesne_turu text, p_nesne_id bigint, p_alan text, p_deger text, p_surum integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  ben uuid := public.oturum_gerekli();
  k public.kriter_tanimlari%rowtype;
  a public.alanlar%rowtype;
  kayit bigint;
  dogrulanmisti boolean;
begin
  select * into k from public.kriter_tanimlari where anahtar = p_alan and nesne = p_nesne_turu and aktif;
  if not found or p_deger is null or not public.gecerli_kriter(p_nesne_turu, p_alan, p_deger) then
    raise exception 'Geçersiz değer.' using errcode = 'check_violation';
  end if;
  if not k.kullanici_duzenleyebilir then
    raise exception 'Bu bilgi buradan değiştirilemez.' using errcode = 'check_violation';
  end if;
  -- Kullanıcı sayı ya da metin yazamaz; yalnızca hazır seçenekten seçer.
  if k.tip <> 'secim' and not k.hazir_secenekler ? p_deger then
    raise exception 'Geçersiz değer.' using errcode = 'check_violation';
  end if;
  if not exists (select 1 from public.girisler where p_nesne_turu = 'giris' and id = p_nesne_id
                 union all select 1 from public.mekanlar where p_nesne_turu = 'mekan' and id = p_nesne_id) then
    raise exception 'Bildirilen kayıt bulunamadı';
  end if;
  -- Ekip ölçümü varsa eşleşme ölçüme bakar (eslesme.js); kategori kullanıcıya kapalıdır.
  if p_alan = 'gurultu_yogun' and exists (
       select 1 from public.alanlar where nesne_turu = p_nesne_turu and nesne_id = p_nesne_id and alan_adi = 'gurultu_yogun_db' and deger is not null) then
    raise exception 'Bu mekânın gürültüsünü ekip ölçtü; buradan değiştirilemez.' using errcode = 'check_violation';
  end if;

  perform public.alan_kilitle(p_nesne_turu, p_nesne_id, p_alan);
  select * into a from public.alanlar where nesne_turu = p_nesne_turu and nesne_id = p_nesne_id and alan_adi = p_alan;
  if coalesce(a.surum, 0) <> coalesce(p_surum, 0) then
    raise exception 'Bu bilgi az önce değişti. Güncel hâline bakıp tekrar dene.' using errcode = 'P0001';
  end if;
  if p_alan = 'mekan_turu' and a.deger is null then
    select tur, 'dogrulanmis', olusturma into a.deger, a.durum, a.guncelleme from public.mekanlar where id = p_nesne_id;
  end if;
  -- Aynı değer düzenleme sayılmaz; ekibin kesin sayısı seçilen aralığın içindeyse de aynıdır, sayı korunur.
  if a.deger = p_deger or (k.tip <> 'secim' and a.deger is not null and public.hazir_secenegi(k.hazir_secenekler, a.deger) = p_deger) then
    return jsonb_build_object('degisti', false, 'surum', coalesce(a.surum, 0));
  end if;
  perform public.hiz_kontrol(ben, 'duzenleme');

  dogrulanmisti := coalesce(a.durum = 'dogrulanmis', false);
  kayit := public.alan_yaz(p_nesne_turu, p_nesne_id, p_alan,
    jsonb_build_object('deger', p_deger, 'durum', 'teyitsiz', 'kaynak', 'kullanici',
      'olcum_zamani', case when p_alan like 'gurultu\_%' then now() end, 'olcum_cihazi', null, 'guncelleme', now(),
      'onceki_deger', case when dogrulanmisti then a.deger else a.onceki_deger end,
      'onceki_tarih', case when dogrulanmisti then a.guncelleme else a.onceki_tarih end),
    coalesce(a.surum, 0) + 1, 'duzenle', ben, false, ben);
  return jsonb_build_object('degisti', true, 'id', kayit, 'surum', coalesce(a.surum, 0) + 1);
end;
$$;

-- Tanım tablosu yazılırken çalışırlar (CHECK); istemcinin doğrudan çağırmasına gerek yok, ama ekip
-- tabloya kendi rolüyle yazdığı için EXECUTE authenticated'da kalır. Veri okumazlar.
revoke execute on function public.aralik_kapsar(text, text) from public, anon;
revoke execute on function public.hazir_secenegi(jsonb, text) from public, anon;
revoke execute on function public.hazir_secenekler_gecerli(text, jsonb) from public, anon;
grant execute on function public.hazir_secenekler_gecerli(text, jsonb) to authenticated;
