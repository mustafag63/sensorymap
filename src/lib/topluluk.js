// Topluluk düzenlemesinin saf kuralları: hangi satır düzenlenir, "Şu an nasıl?" özeti, iyimser güncelleme. Son söz veritabanınındır (migration
// 20261219120000, 20261225120000); burada yalnızca arayüz gösterilir / gizlenir. Eşleşme (eslesme.js) bu dosyayı kullanmaz.
import { ANLIK_ALANLARI } from './anlikAlanlari.js'

export { ANLIK_ALANLARI }

/** Sayfadaki bir satırın kimliği: aynı bilgi sayfada iki yerde olabilir (ör. Ortam ve Tüm bilgiler). */
export const satirAnahtari = (yer, nesne_turu, nesne_id, alan) => `${yer}|${nesne_turu}|${nesne_id}|${alan}`

/** Doğrulama yok (20261225120000): düzenlenebilen kriter, ekip ölçümü olsa da değiştirilebilir. */
export function duzenlenebilirMi(kriter) {
  return !!kriter?.duzenlenebilir
}

/** Düzenlenebilen satırın anahtarı; değilse null (OzellikSatiri'nin `ac` değeri). */
export function dokunmaAnahtari(dizin, { yer, nesne_turu, nesne_id, kriter }) {
  return dizin.toplulukAcik && duzenlenebilirMi(kriter) ? satirAnahtari(yer, nesne_turu, nesne_id, kriter.anahtar) : null
}


/** "Şimdi: …" satırı: son 2 saatte en çok söylenen (eşitlikte en yeni) cevap. Oy yoksa null. */
export function simdiki(mekanId, tur, dizin) {
  const [ilk] = [...dizin.anlikOylar(mekanId, tur)].sort((a, b) => b.kisi - a.kisi || b.son.localeCompare(a.son))
  return ilk ? { deger: ilk.deger, kisi: ilk.kisi } : null
}

/**
 * "Şu an nasıl?" ayrıntısı: son 2 saatteki toplam cevap, en son cevabın zamanı ve değerlere göre dağılım
 * (çoktan aza). Oy yoksa null.
 * @returns {{ deger: string, kisi: number, toplam: number, son: string, dagilim: { deger: string, kisi: number }[] } | null}
 */
export function anlikOzet(mekanId, tur, dizin) {
  const liste = [...dizin.anlikOylar(mekanId, tur)].sort((a, b) => b.kisi - a.kisi || b.son.localeCompare(a.son))
  if (liste.length === 0) return null
  return {
    deger: liste[0].deger,
    kisi: liste[0].kisi,
    toplam: liste.reduce((t, x) => t + x.kisi, 0),
    son: liste.map((x) => x.son).sort().at(-1),
    dagilim: liste.map(({ deger, kisi }) => ({ deger, kisi })),
  }
}

/** Geçen süre, dakika olarak (gelecekteki zaman 0 sayılır: saat farkı). */
export const gecenDakika = (iso, simdi = Date.now()) => Math.max(0, Math.floor((simdi - new Date(iso).getTime()) / 60000))

// ---------- İyimser güncelleme: sunucu cevabı gelene kadar görünen hâl (veri → yeni veri) ----------

const ayniAlan = (x, h) => x.nesne_turu === h.nesne_turu && x.nesne_id === h.nesne_id && x.alan_adi === h.alan_adi
const yer = ({ nesne_turu, nesne_id, alan_adi }) => ({ nesne_turu, nesne_id, alan_adi })
const oylariYaz = (veri, h, oy) => ({
  ...veri,
  topluluk: { ...veri.topluluk, alanlar: [...veri.topluluk.alanlar.filter((x) => !ayniAlan(x, h)), { ...yer(h), ...oy }] },
})

export const duzenlemeYamasi = (h, deger) => (veri) => {
  const eski = veri.alanlar.find((a) => ayniAlan(a, h))
  const dogrulanmisti = eski?.durum === 'dogrulanmis'
  const simdi = new Date().toISOString()
  const yeni = {
    ...eski, ...yer(h), deger, durum: 'dogrulanmis', kaynak: 'kullanici', guncelleme: simdi, olcum_zamani: h.alan_adi.startsWith('gurultu_') ? simdi : null, olcum_cihazi: null,
    onceki_deger: dogrulanmisti ? eski.deger : (eski?.onceki_deger ?? null), onceki_tarih: dogrulanmisti ? eski.guncelleme : (eski?.onceki_tarih ?? null),
    surum: (eski?.surum ?? 0) + 1,
  }
  return oylariYaz({ ...veri, alanlar: [...veri.alanlar.filter((a) => a !== eski), yeni] }, h, { evet: 0, hayir: 0, benim: null, kendi: true })
}

// Yalnızca sayılar ve kendi oyum; "Doğrulandı"yı daima sunucu yazar.
export const oyYamasi = (h, evet) => (veri) => {
  const o = veri.topluluk.alanlar.find((x) => ayniAlan(x, h)) ?? { evet: 0, hayir: 0, benim: null, kendi: false }
  return oylariYaz(veri, h, {
    ...o, benim: evet,
    evet: o.evet - (o.benim === true) + evet,
    hayir: o.hayir - (o.benim === false) + !evet,
  })
}

export const anlikOyYamasi = (mekan_id, tur, deger) => (veri) => {
  const bu = (x) => x.mekan_id === mekan_id && x.tur === tur
  const liste = veri.topluluk.anlik
    .map((x) => (bu(x) && x.benim ? { ...x, benim: false, kisi: x.kisi - 1 } : x))
    .filter((x) => x.kisi > 0)
  const mevcut = liste.find((x) => bu(x) && x.deger === deger)
  const yeni = { mekan_id, tur, deger, kisi: (mevcut?.kisi ?? 0) + 1, son: new Date().toISOString(), benim: true }
  const v = { ...veri, topluluk: { ...veri.topluluk, anlik: [...liste.filter((x) => x !== mevcut), yeni] } }
  // Cevap kayıtlı bilgiyi de hemen değiştirir (anlik_oy_ver ile aynı).
  const { alan, degerler } = ANLIK_ALANLARI[tur]
  const hedef = { nesne_turu: 'mekan', nesne_id: mekan_id, alan_adi: alan }
  return v.alanlar.find((a) => ayniAlan(a, hedef))?.deger === degerler[deger] ? v : duzenlemeYamasi(hedef, degerler[deger])(v)
}

export const etiketYamasi = ({ etiket, nesne_turu, nesne_id, secili }) => (veri) => {
  const bu = (x) => x.etiket === etiket && x.nesne_turu === nesne_turu && x.nesne_id === nesne_id
  const mevcut = veri.topluluk.etiketler.find(bu)
  const kisi = (mevcut?.kisi ?? 0) + (secili ? 1 : -1)
  const digerleri = veri.topluluk.etiketler.filter((x) => !bu(x))
  return {
    ...veri,
    topluluk: { ...veri.topluluk, etiketler: kisi > 0 ? [...digerleri, { etiket, nesne_turu, nesne_id, kisi, benim: secili }] : digerleri },
  }
}
