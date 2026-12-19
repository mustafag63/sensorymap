// Kişisel sıralama (saf). Bölümler (Uygun / Bilgi eksik / Uygun değil) eslesme.js'ten gelir ve burada
// değişmez; yalnızca bölüm İÇİNDEKİ sıra belirlenir. Sıra ölçütleri kisiselSirala() içinde.
import { amacBul } from './amaclar.js'
import { ihtiyacOzeti } from './ihtiyac.js'
import { simdiki } from './topluluk.js'

/**
 * Sıralamada kullanılan mekân türü. Kullanıcının değiştirdiği ama henüz doğrulanmamış tür
 * doğrulanmış sayılmaz: önceki doğrulanmış tür, o da yoksa ekibin girdiği tür geçerli kalır.
 */
export function siralamaTuru(mekan, dizin) {
  const a = dizin.alan('mekan', mekan.id, 'mekan_turu')
  return a?.durum === 'dogrulanmis' ? a.deger : (a?.onceki_deger ?? mekan.tur)
}

/** Mekânın türü "ne yapacaksın" seçimine uyuyor mu? Seçim yoksa ya da "Fark etmez" ise null (etkisiz). */
export function turuUyar(mekan, amac, dizin) {
  const turler = amacBul(amac)?.turler ?? []
  return turler.length === 0 ? null : turler.includes(siralamaTuru(mekan, dizin))
}

const adIle = (a, b) => a.mekan.ad.localeCompare(b.mekan.ad, 'tr')
const eksikSayisi = (ozet) => ozet.satirlar.filter((s) => s.isaret === 'teyitsiz' || s.isaret === 'bilgi_yok').length

/**
 * sonuclariGrupla() çıktısını bölüm bölüm sıralar; her öğeye `ozet` ve `turUyar` ekler.
 *  1. Türü seçime uyan  2. doğrulanmış karşılanan ihtiyacı çok olan  3. doğrulanmamış / bilgisi olmayan
 *  ihtiyacı az olan  4. Sessiz seçiliyse "Şimdi: Sessiz" olan  5. ad (Türkçe).
 */
export function kisiselSirala(gruplar, { amac = null, dizin = null } = {}) {
  const sirala = (ogeler) =>
    ogeler
      .map((o) => {
        const ozet = ihtiyacOzeti(o.detay)
        const sessizSecili = ozet.satirlar.some((s) => s.filtre.anahtar === 'sessiz')
        return {
          oge: { ...o, ozet, turUyar: dizin ? turuUyar(o.mekan, amac, dizin) : null },
          eksik: eksikSayisi(ozet),
          simdiSessiz: Boolean(sessizSecili && dizin && simdiki(o.mekan.id, 'gurultu', dizin)?.deger === 'sessiz'),
        }
      })
      .sort(
        (a, b) =>
          Number(b.oge.turUyar === true) - Number(a.oge.turUyar === true) ||
          b.oge.ozet.dogrulanan - a.oge.ozet.dogrulanan ||
          a.eksik - b.eksik ||
          Number(b.simdiSessiz) - Number(a.simdiSessiz) ||
          adIle(a.oge, b.oge),
      )
      .map((x) => x.oge)
  return { uygun: sirala(gruplar.uygun), eksik: sirala(gruplar.eksik), uygun_degil: sirala(gruplar.uygun_degil) }
}

/** İhtiyaç seçilmemiş ama "ne yapacaksın" seçilmişse: türü uyanlar ve diğerleri, ada göre. Etkisizse null. */
export function amacaGore(mekanlar, amac, dizin) {
  if (!amacBul(amac)?.turler.length) return null
  const sirali = [...mekanlar].sort((a, b) => a.ad.localeCompare(b.ad, 'tr'))
  return { uyan: sirali.filter((m) => turuUyar(m, amac, dizin)), diger: sirali.filter((m) => !turuUyar(m, amac, dizin)) }
}
