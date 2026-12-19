import { METIN } from '../sabitler.js'

/**
 * Sayfada gösterilen değer metni. Tanımdaki seçenek etiketi "Uygun" sözcüğünü içeriyorsa
 * (ör. asansor_tekerlekli: Uygun / Uygun değil) arayüzde olgu diliyle yazılır: "Uygun" yalnızca
 * ihtiyaç eşleşmesinin sonucudur (K-1). Tanımlar ve veritabanı değişmez.
 */
export function gorunenDeger(tanim, alanAdi, deger) {
  return METIN.degerYerine[alanAdi]?.[deger] ?? tanim.degerMetni(alanAdi, deger)
}

/** Gürültü yalnızca kategoriyle ("Orta gürültü (sınıra yakın)"); sayı ve birim yok. */
export function gurultuMetni({ deger, sinirYakin = false }) {
  const G = METIN.olgu.gurultu
  return `${G[deger] ?? deger}${sinirYakin ? ` (${METIN.olgu.sinirYakin})` : ''}`
}
