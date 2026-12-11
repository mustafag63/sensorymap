// Kart ve listedeki iki puan: "Fiziksel erişim" ve "Duyusal ortam" (saf).
// Her öğe eslesme.js'in filtreSonucu()'yla değerlendirilir; tanımlar sabitler.js → PUAN_GRUPLARI.
// Grup: doğrulanmış olumsuz varsa Uygun değil; yoksa teyitsiz ya da eksik varsa Bilgi eksik;
// hepsi doğrulanmış ve olumluysa Uygun. Teyitsiz ya da eksik bilgi asla Uygun yapmaz.
// "X/Y doğrulandı": Y öğe sayısı, X doğrulanmış bilgiyle karara bağlanan öğe (olumlu ya da olumsuz).
import { filtreSonucu } from './eslesme.js'
import { PUAN_GRUPLARI } from '../sabitler.js'

export function grupPuani(grup, mekan, dizin) {
  const ogeler = grup.ogeler.map((o) => ({ anahtar: o.anahtar, ...filtreSonucu(o, mekan, dizin) }))
  const sonuc = ogeler.some((o) => o.sonuc === 'saglamaz') ? 'uygun_degil' : ogeler.some((o) => o.sonuc === 'eksik') ? 'eksik' : 'uygun'
  return { sonuc, dogrulanan: ogeler.filter((o) => o.sonuc !== 'eksik').length, toplam: ogeler.length, ogeler }
}

/** @returns {{ fiziksel: Puan, duyusal: Puan }} Puan = { sonuc: 'uygun'|'eksik'|'uygun_degil', dogrulanan, toplam, ogeler } */
export function puanlar(mekan, dizin, gruplar = PUAN_GRUPLARI) {
  return Object.fromEntries(Object.entries(gruplar).map(([ad, g]) => [ad, grupPuani(g, mekan, dizin)]))
}
