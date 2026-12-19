-- GERİ ALMA: migration 20261219120000_topluluk.sql
-- Bu dosya supabase/migrations klasöründe DEĞİLDİR; supabase db push onu çalıştırmaz.
-- Yalnızca migration'ı geri almak gerekirse, TEK TRANSACTION içinde elle çalıştırılır:
--   psql "$DB_URL" --single-transaction -v ON_ERROR_STOP=1 -f supabase/geri-al/20261219120000_topluluk_geri_al.sql
-- Arayüzün de eski sürüme dönmesi gerekir (Vercel → önceki deployment → Promote).
--
-- Ne yapar:
--  - Düzenleme geçmişi, oylar, anlık oylar, etiketler ve güven puanlarını SİLER (önce yedek alın).
--  - bildirimler / teyitler'e doğrudan yazmayı yeniden açar.
--  - binalar, girisler, mekanlar, bildirimler, teyitler satırlarına DOKUNMAZ.
--  - alanlar'daki değerler ve durumlar o anki hâliyle kalır. Yalnızca "önceki doğrulanmış bilgi"
--    (onceki_deger) kaybolur; geri almadan önce şu listeyi saklayın:
--      select nesne_turu, nesne_id, alan_adi, deger, onceki_deger, onceki_tarih from alanlar where onceki_deger is not null;

-- 1. Zamanlanmış iş (eklentiye dokunulmaz)
do $$
begin
  if to_regclass('cron.job') is not null then
    perform cron.unschedule(jobid) from cron.job where jobname = 'sensorymap-anlik-kimlik';
  end if;
end;
$$;

-- 2. alanlar trigger'ları ve sütunları
drop trigger alan_gecmisi on public.alanlar;
drop trigger alan_surum on public.alanlar;
alter table public.alanlar drop column surum, drop column onceki_deger, drop column onceki_tarih;

-- 3. Fonksiyonlar
drop function public.topluluk_ozeti();
drop function public.topluluk_kaydi_listesi(text, bigint, text, integer);
drop function public.topluluk_geri_al(text, bigint);
drop function public.oturumu_geri_al(text);
drop function public.etiket_sec(text, text, bigint, bigint, boolean);
drop function public.anlik_oy_ver(bigint, text, text, text);
drop function public.oy_ver(text, bigint, text, integer, boolean, text, bigint);
drop function public.duzenleme_geri_al(bigint);
drop function public.alan_duzenle(text, bigint, text, text, integer);
drop function public.eski_bildirimleri_tasi();
drop function public.alan_gecmisi();
drop function public.alan_surum();
drop function public.ekip_gerekli();
drop function public.anlik_kimlik_temizle();
drop function public.oturum_kodu(uuid);
drop function public.belirleyen_duzenleme(text, bigint, text);
drop function public.duzenlemeyi_dondur(public.duzenlemeler, text, uuid, boolean);
drop function public.oy_sil(bigint);
drop function public.oy_yaz(text, bigint, text, integer, boolean, text, bigint, uuid);
drop function public.oylari_degerlendir(text, bigint, text, text, uuid);
drop function public.oturum_gerekli();
drop function public.hiz_kontrol(uuid, text);
drop function public.guven_degistir(uuid, integer);
drop function public.alan_yaz(text, bigint, text, jsonb, integer, text, uuid, boolean, uuid, bigint);
drop function public.alan_sahibi(text, bigint, text);
drop function public.alan_kilitle(text, bigint, text);
drop function public.alan_goruntusu(public.alanlar);

create or replace function public.nesne_temizle()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  tur text := case tg_table_name when 'girisler' then 'giris' else 'mekan' end;
begin
  delete from public.alanlar where nesne_turu = tur and nesne_id = old.id;
  delete from public.bildirimler where nesne_turu = tur and nesne_id = old.id;
  delete from public.hata_bildirimleri where nesne_turu = tur and nesne_id = old.id;
  return old;
end;
$$;

-- 4. Tablolar (politikaları ve trigger'ları tabloyla birlikte gider)
drop table public.etiket_kayitlari;
drop table public.etiket_tanimlari;
drop function public.etiket_tanim_kontrol();
drop table public.oturum_guven;
drop table public.anlik_oylar;
drop table public.oy_gecmisi;
drop table public.oylar;
drop table public.duzenlemeler;

delete from public.degisiklik_kaydi where tablo = 'etiket_tanimlari';
alter table public.degisiklik_kaydi drop constraint degisiklik_kaydi_tablo_check;
alter table public.degisiklik_kaydi add constraint degisiklik_kaydi_tablo_check
  check (tablo in ('kriter_tanimlari', 'filtre_tanimlari'));
alter table public.kriter_tanimlari drop constraint kriter_duzenleme_check, drop column kullanici_duzenleyebilir;

-- 5. Eski yazma politikaları (20261106120200_rls.sql ile aynı)
create policy "kendi adına ekler" on public.bildirimler for insert to authenticated
  with check (anonim_id = auth.uid());
create policy "kendi adına ekler" on public.teyitler for insert to authenticated
  with check (anonim_id = auth.uid());

-- 6. Supabase CLI'nin migration geçmişi: bu migration uygulanmamış sayılsın
do $$
begin
  if to_regclass('supabase_migrations.schema_migrations') is not null then
    delete from supabase_migrations.schema_migrations where version = '20261219120000';
  end if;
end;
$$;
