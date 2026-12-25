-- GERİ ALMA: migration 20261225120000_dogrulamasiz.sql
-- TEK TRANSACTION içinde elle çalıştırılır:
--   psql "$DB_URL" --single-transaction -v ON_ERROR_STOP=1 -f supabase/geri-al/20261225120000_dogrulamasiz_geri_al.sql
-- Arayüzün de eski sürüme dönmesi gerekir (Vercel → önceki deployment → Promote).
--
-- Ne yapar: doğrulama kuralı ve eski fonksiyonlar geri gelir. Bu arada kullanıcıların yazdığı değerler
-- yerinde kalır ama kaynağı kullanıcı olan her değer yeniden "Doğrulanmadı" olur (oyla doğrulanmış
-- olanlar da: hangisinin oyla doğrulandığı ayrıca tutulmaz). Ekip değerleri doğrulanmış kalır.

drop trigger alan_kesin on public.alanlar;
drop function public.alan_kesin();

select set_config('sensorymap.ic_yazma', '1', true);
update public.alanlar set durum = 'teyitsiz' where kaynak = 'kullanici' and deger is not null;
select set_config('sensorymap.ic_yazma', '', true);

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

create or replace function public.anlik_oy_ver(p_mekan_id bigint, p_tur text, p_deger text, p_kaynak text default 'elle')
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  ben uuid := public.oturum_gerekli();
begin
  perform public.anlik_kimlik_temizle();
  if not exists (select 1 from public.mekanlar where id = p_mekan_id) then
    raise exception 'Bildirilen kayıt bulunamadı';
  end if;
  perform public.hiz_kontrol(ben, 'oy');
  update public.anlik_oylar set gecerli = false where anonim_id = ben and mekan_id = p_mekan_id and tur = p_tur and gecerli and tarih > now() - interval '2 hours';
  insert into public.anlik_oylar (mekan_id, tur, deger, kaynak, anonim_id) values (p_mekan_id, p_tur, p_deger, p_kaynak, ben);
end;
$$;

comment on table public.anlik_oylar is null;
