import { METIN } from '../sabitler.js'

/**
 * Kartta gösterilen değer metni. Tanımdaki seçenek etiketi "Uygun" sözcüğünü içeriyorsa
 * (ör. asansor_tekerlekli: Uygun / Uygun değil) arayüzde olgu diliyle yazılır: "Uygun" yalnızca
 * ihtiyaç eşleşmesinin sonucudur (K-1). Tanımlar ve veritabanı değişmez.
 */
export function gorunenDeger(tanim, alanAdi, deger) {
  return METIN.degerYerine[alanAdi]?.[deger] ?? tanim.degerMetni(alanAdi, deger)
}
