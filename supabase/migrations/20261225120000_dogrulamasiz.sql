-- Doğrulamasız topluluk (25 Aralık 2026 kararı). Önceki: 20261219120000_topluluk, 20261219180000_aralik_ve_tur.
-- Geri alma: supabase/geri-al/20261225120000_dogrulamasiz_geri_al.sql
--
--  1. Değeri olan her satır kesin bilgidir: kullanıcı da ekip de yazınca "dogrulanmis" olur; iki kişinin
--     "doğru" demesi beklenmez, eşleşme değişikliği hemen kullanır. Mevcut teyitsiz satırlar kesinleşir.
--  2. alan_duzenle: değer doğrudan kesin yazılır; ekip ölçümü olan mekânda da gürültü kategorisi
--     değiştirilebilir (arayüzde en yeni bilgi geçerlidir).
--  3. anlik_oy_ver: "Şu an nasıl?" cevabı kayıtlı bilgiyi de değiştirir:
--     gürültü → gurultu_yogun (aynı değer), kalabalık → oturma (az → seyrek, orta → orta, çok → sık).

-- ===============================================================
-- 1. Değeri olan satır daima kesin
-- ===============================================================
create function public.alan_kesin()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.deger is not null then new.durum := 'dogrulanmis'; end if;
  return new;
end;
$$;
create trigger alan_kesin before insert or update on public.alanlar
  for each row execute function public.alan_kesin();
revoke execute on function public.alan_kesin() from public, anon, authenticated;

-- İç yazma: sürüm, oylar ve geçmiş olduğu gibi kalır (panel düzenlemesi sayılmaz).
select set_config('sensorymap.ic_yazma', '1', true);
update public.alanlar set durum = 'dogrulanmis' where durum = 'teyitsiz';
select set_config('sensorymap.ic_yazma', '', true);

-- ===============================================================
-- 2. alan_duzenle: doğrudan kesin, ölçüm engeli yok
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
  -- Ekip ölçümü olsa da kategori değiştirilebilir: en yeni bilgi geçerlidir (src/lib/dizin.js olcumGecerli).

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
    jsonb_build_object('deger', p_deger, 'durum', 'dogrulanmis', 'kaynak', 'kullanici',
      'olcum_zamani', case when p_alan like 'gurultu\_%' then now() end, 'olcum_cihazi', null, 'guncelleme', now(),
      'onceki_deger', case when dogrulanmisti then a.deger else a.onceki_deger end,
      'onceki_tarih', case when dogrulanmisti then a.guncelleme else a.onceki_tarih end),
    coalesce(a.surum, 0) + 1, 'duzenle', ben, false, ben);
  return jsonb_build_object('degisti', true, 'id', kayit, 'surum', coalesce(a.surum, 0) + 1);
end;
$$;

-- ===============================================================
-- 3. anlik_oy_ver: cevap kayıtlı bilgiyi de değiştirir
-- ===============================================================
create or replace function public.anlik_oy_ver(p_mekan_id bigint, p_tur text, p_deger text, p_kaynak text default 'elle')
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  ben uuid := public.oturum_gerekli();
  hedef text := case p_tur when 'gurultu' then 'gurultu_yogun' else 'oturma' end;
  yeni text := case when p_tur = 'gurultu' then p_deger
                    else case p_deger when 'az' then 'seyrek' when 'orta' then 'orta' when 'cok' then 'sik' end end;
  a public.alanlar%rowtype;
begin
  perform public.anlik_kimlik_temizle();
  if not exists (select 1 from public.mekanlar where id = p_mekan_id) then
    raise exception 'Bildirilen kayıt bulunamadı';
  end if;
  perform public.hiz_kontrol(ben, 'oy');
  update public.anlik_oylar set gecerli = false where anonim_id = ben and mekan_id = p_mekan_id and tur = p_tur and gecerli and tarih > now() - interval '2 hours';
  insert into public.anlik_oylar (mekan_id, tur, deger, kaynak, anonim_id) values (p_mekan_id, p_tur, p_deger, p_kaynak, ben);

  perform public.alan_kilitle('mekan', p_mekan_id, hedef);
  select * into a from public.alanlar where nesne_turu = 'mekan' and nesne_id = p_mekan_id and alan_adi = hedef;
  if a.deger is distinct from yeni then
    perform public.alan_yaz('mekan', p_mekan_id, hedef,
      jsonb_build_object('deger', yeni, 'durum', 'dogrulanmis', 'kaynak', 'kullanici',
        'olcum_zamani', case when p_tur = 'gurultu' then now() end, 'olcum_cihazi', null, 'guncelleme', now(),
        'onceki_deger', a.deger, 'onceki_tarih', a.guncelleme),
      coalesce(a.surum, 0) + 1, 'duzenle', ben, false, ben);
  end if;
end;
$$;

comment on table public.anlik_oylar is '"Şu an nasıl?" cevapları. Cevap kayıtlı gürültü / oturma bilgisini de değiştirir (20261225120000).';
