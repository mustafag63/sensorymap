-- GERİ ALMA: migration 20261219180000_aralik_ve_tur.sql (topluluk migration'ı yerinde kalır)
-- TEK TRANSACTION içinde elle çalıştırılır:
--   psql "$DB_URL" --single-transaction -v ON_ERROR_STOP=1 -f supabase/geri-al/20261219180000_aralik_ve_tur_geri_al.sql
-- Arayüzün de eski sürüme dönmesi gerekir (Vercel → önceki deployment → Promote).
--
-- Ne yapar:
--  - Kullanıcının seçtiği aralıklar ('<=1.3' gibi) eski arayüzde okunamaz: önceki doğrulanmış sayı varsa
--    ona döner, yoksa satır silinir. Değişiklik geçmişi durur.
--  - Kullanıcıların değiştirdiği mekân türleri silinir; mekanlar.tur'daki 'spor' ve 'koridor' yeniden 'diger' olur.
--  - Saat ve kabin metinleri olduğu gibi kalır.

update public.alanlar set deger = onceki_deger, durum = 'dogrulanmis', kaynak = 'ekip', guncelleme = onceki_tarih
 where deger ~ '^[<>]' and onceki_deger ~ '^[0-9]';
delete from public.alanlar where deger ~ '^[<>]' or alan_adi = 'mekan_turu';
update public.alanlar set onceki_deger = null, onceki_tarih = null where onceki_deger ~ '^[<>]';
delete from public.duzenlemeler where alan_adi = 'mekan_turu';
delete from public.oylar where alan_adi = 'mekan_turu';
delete from public.oy_gecmisi where alan_adi = 'mekan_turu';

update public.mekanlar set tur = 'diger' where tur not in ('kutuphane', 'yemekhane', 'calisma_salonu', 'kafe', 'diger');
alter table public.mekanlar drop constraint mekanlar_tur_check;
alter table public.mekanlar add constraint mekanlar_tur_check check (tur in ('kutuphane', 'yemekhane', 'calisma_salonu', 'kafe', 'diger'));

alter table public.kriter_tanimlari disable trigger user;
delete from public.kriter_tanimlari where anahtar = 'mekan_turu';
update public.kriter_tanimlari set kullanici_duzenleyebilir = false where tip <> 'secim' or anahtar = 'giris_turu';
alter table public.kriter_tanimlari enable trigger user;

alter table public.kriter_tanimlari
  drop constraint kriter_duzenleme_check,
  drop constraint kriter_hazir_check,
  add constraint kriter_duzenleme_check check (not kullanici_duzenleyebilir or (tip = 'secim' and not yalniz_ekip));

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

create or replace function public.sistem_kriteri(p_anahtar text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_anahtar in ('basamaksiz', 'rampa_var', 'asansor_var', 'asansor_calisiyor', 'gurultu_yogun', 'gurultu_yogun_db');
$$;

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
  if a.deger = p_deger then
    return jsonb_build_object('degisti', false, 'surum', a.surum);  -- aynı değer düzenleme sayılmaz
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

alter table public.kriter_tanimlari drop column hazir_secenekler;
drop function public.hazir_secenekler_gecerli(text, jsonb);
drop function public.hazir_secenegi(jsonb, text);
drop function public.aralik_kapsar(text, text);
