-- PROJE SONU SİLMESİ: en geç 31 Ocak 2027 (gizlilik sayfasındaki söz). Elle, bir kez çalıştırılır.
-- Siler: düzenleme geçmişi, oylar ve geçmişi, anlık oylar, etiket kayıtları, oturum puanları, eski bildirim ve
-- teyitler, hatalı bilgi bildirimleri ve anonim oturumların kendisi (auth.users, is_anonymous).
-- Kalır: mekânların son değerleri ve durumları, kriter / filtre / etiket tanımları, ekip hesapları.
-- Öncesinde elle yedek alınırsa o yedek de silinmelidir; yoksa veriler yedekte durmaya devam eder.
-- Kullanım: psql "$DB_URL" -v ON_ERROR_STOP=1 -v onay=SIL -f supabase/kontrol/topluluk-sil.sql
\set ON_ERROR_STOP on
\if :{?onay}
\else
  \set onay ''
\endif
select :'onay' = 'SIL' as onayli \gset
\if :onayli
\else
  \echo 'Hiçbir şey silinmedi. Silmek için: -v onay=SIL'
  \quit
\endif

begin;

create temp table once on commit drop as
  select md5(string_agg(a::text, '|' order by a.id)) as alanlar from public.alanlar a;

truncate public.duzenlemeler, public.oylar, public.oy_gecmisi, public.anlik_oylar, public.etiket_kayitlari,
         public.oturum_guven, public.teyitler, public.bildirimler, public.hata_bildirimleri;

with silinen as (delete from auth.users where is_anonymous returning 1)
select count(*) as silinen_anonim_oturum from silinen;

do $$
begin
  if (select alanlar from once) is distinct from (select md5(string_agg(a::text, '|' order by a.id)) from public.alanlar a) then
    raise exception 'Mekân değerleri değişti; silme geri alındı.';
  end if;
end $$;

commit;
\echo 'Silindi. Mekân değerleri aynı kaldı.'
