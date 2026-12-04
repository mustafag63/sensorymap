-- Filtre karşılaştırması için verinin JSON dökümü. Hiçbir şeyi değiştirmez (yalnızca SELECT).
-- Migration'dan ÖNCE ve SONRA çalıştırın; çıktıyı once.json / sonra.json olarak kaydedin.
-- Sonra: npm run filtre-karsilastir -- once.json sonra.json sonra-tanim.json
select json_build_object(
  'binalar',  (select coalesce(json_agg(b order by b.id), '[]') from public.binalar b),
  'girisler', (select coalesce(json_agg(g order by g.id), '[]') from public.girisler g),
  'mekanlar', (select coalesce(json_agg(m order by m.id), '[]') from public.mekanlar m),
  'alanlar',  (select coalesce(json_agg(a order by a.id), '[]') from public.alanlar a),
  'bildirimler_sayisi', (select count(*) from public.bildirimler),
  'teyitler_sayisi', (select count(*) from public.teyitler),
  'hata_bildirimleri_sayisi', (select count(*) from public.hata_bildirimleri)
) as veri;
