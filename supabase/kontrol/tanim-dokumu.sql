-- Migration'dan SONRA: kriter ve filtre tanımlarının JSON dökümü (yalnızca SELECT).
-- Çıktıyı sonra-tanim.json olarak kaydedin.
select json_build_object(
  'kriter_tanimlari', (select json_agg(k order by k.sira, k.anahtar) from public.kriter_tanimlari k),
  'filtre_tanimlari', (select json_agg(f order by f.sira, f.anahtar) from public.filtre_tanimlari f)
) as tanimlar;
