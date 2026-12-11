-- GEÇİCİ ÖRNEK VERİYİ SİLER (ORNEK_VERI_2026-12-11; bkz. ornek-veri-ekle.sql).
-- Yalnızca `guncelleme = 2026-12-11 11:11:11.201211+00` ve kaynak 'ekip' olan alan satırlarını siler.
-- Ekip panelden bir örnek değeri sonradan değiştirdiyse o satırın damgası değişmiştir ve SİLİNMEZ
-- (gerçek veri sayılır); bunlar sonunda ayrıca listelenmez, panelden kontrol edilmelidir.
-- Panelin yolu: authenticated rolü + ekip üyesi kimliği → RLS ("ekip siler"); RLS/trigger kapatılmaz.
-- Kullanım: psql "$DB_URL" -v ON_ERROR_STOP=1 [-v ekip=<ekip üyesi uuid>] -f supabase/kontrol/ornek-veri-sil.sql
\set ON_ERROR_STOP on
\if :{?ekip}
\else
  \set ekip ''
\endif

begin;

select set_config('request.jwt.claim.sub', coalesce(nullif(:'ekip', ''), (select kullanici_id::text from public.ekip_uyeleri order by eklenme, kullanici_id limit 1)), true) as ekip_uyesi;
select set_config('request.jwt.claims', json_build_object('sub', current_setting('request.jwt.claim.sub'), 'role', 'authenticated')::text, true);
set local role authenticated;

do $$
begin
  if not public.ekip_mi() then
    raise exception 'Kimlik bir ekip üyesi değil; RLS silmeye izin vermez.';
  end if;
end $$;

with silinen as (
  delete from public.alanlar
  where guncelleme = '2026-12-11 11:11:11.201211+00' and kaynak = 'ekip'
  returning 1
)
select count(*) as silinen from silinen;

select count(*) as kalan_ornek from public.alanlar where guncelleme = '2026-12-11 11:11:11.201211+00';

commit;
