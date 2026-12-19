// Ekip panelinin kriter formu ve kayıt listesi için saf yardımcılar (arayüz bilmez).
// Bir "satır", formdaki tek kriterin hâlidir: { deger, yerinde, olcum_zamani, olcum_cihazi }.
// Satırlar nesnesi: { [kriterAnahtari]: satir }.
// tanim: kriter tanımları (src/lib/tanimlar.js); yalnızca aktif kriterler sayılır ve gösterilir.

export const bosSatir = () => ({ deger: '', yerinde: false, olcum_zamani: '', olcum_cihazi: '' })

const dolu = (satir) => !!satir && String(satir.deger ?? '').trim() !== ''

// ISO → <input type="datetime-local"> (yerel saat)
export function yerelSaat(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

/** Kaydedilmiş veriden formun başlangıç satırları. id yoksa (yeni kayıt) hepsi boş. */
export function kayitSatirlari(dizin, nesne, id) {
  return Object.fromEntries(
    dizin.tanim.nesneKriterleri(nesne).map((k) => {
      const a = id != null ? dizin.alan(nesne, id, k.anahtar) : null
      return [
        k.anahtar,
        {
          deger: a?.deger ?? '',
          yerinde: a?.durum === 'dogrulanmis',
          olcum_zamani: yerelSaat(a?.olcum_zamani),
          olcum_cihazi: a?.olcum_cihazi ?? '',
        },
      ]
    }),
  )
}

/** Bağlı kriterin (ör. rampa genişliği) üst alanı formda gereken değerde mi? Bağlı değilse her zaman true. */
export function bagliAktif(kriter, satirlar) {
  if (!kriter.bagli) return true
  return kriter.bagli.degerler.includes(satirlar[kriter.bagli.alan]?.deger)
}

/**
 * Doluluk sayacı. Üst alanı "var" olmayan bağlı kriterler sayılmaz (ör. rampa yoksa rampa genişliği).
 * @returns {{ dolu: number, toplam: number, dogrulanmis: number }}
 */
export function doluluk(tanim, nesne, satirlar, grup) {
  const gecerli = tanim.nesneKriterleri(nesne, grup).filter((k) => bagliAktif(k, satirlar))
  const dolular = gecerli.filter((k) => dolu(satirlar[k.anahtar]))
  return {
    dolu: dolular.length,
    toplam: gecerli.length,
    dogrulanmis: dolular.filter((k) => satirlar[k.anahtar].yerinde).length,
  }
}

/** Eksiklik: boş alan var mı, doğrulanmamış değer var mı? */
export function eksiklik(d) {
  return { bos: d.dolu < d.toplam, dogrulanmamis: d.dogrulanmis < d.dolu }
}

const ayni = (a, b) =>
  (a?.deger ?? '') === (b?.deger ?? '') &&
  !!a?.yerinde === !!b?.yerinde &&
  (a?.olcum_zamani ?? '') === (b?.olcum_zamani ?? '') &&
  (a?.olcum_cihazi ?? '') === (b?.olcum_cihazi ?? '')

/** Kaydedilmemiş (başlangıçtan farklı) kriter anahtarları. */
export function degisenAnahtarlar(baslangic, simdiki) {
  return Object.keys(simdiki).filter((a) => !ayni(baslangic[a], simdiki[a]))
}

/** Satır temizlenirse ne olur: değer, yerinde ve ölçüm bilgileri boşalır (kaydedilince "veri yok"). */
export function satiriTemizle() {
  return bosSatir()
}

/** Dolu ve geçerli (bağlıysa üst alanı "var") tüm satırları "yerinde doğrulandı" yapar. */
export function tumunuDogrula(tanim, nesne, satirlar) {
  const yeni = { ...satirlar }
  for (const k of tanim.nesneKriterleri(nesne)) {
    if (dolu(yeni[k.anahtar]) && bagliAktif(k, satirlar)) yeni[k.anahtar] = { ...yeni[k.anahtar], yerinde: true }
  }
  return yeni
}

/**
 * Başka bir kayıttan kriter değerlerini forma kopyalar.
 * - Yalnızca kaynakta dolu olan değerler alınır; boş olanlar hedefteki değeri değiştirmez.
 * - Hedefte zaten aynı değer varsa satıra dokunulmaz (hedefin "yerinde doğrulandı" işareti korunur).
 * - "Yerinde doğrulandı" işaretleri kopyalanmaz (yerinde: false).
 * - Ölçüm kriterleri (kriterler.js'de olcum: true) hiç kopyalanmaz: her mekânın kendi ölçümüdür.
 * @returns {{ satirlar, kopyalanan: string[], atlanan: string[] }} atlanan: ölçüm kriterlerinin anahtarları
 */
export function kriterleriKopyala(tanim, nesne, hedef, kaynak) {
  const satirlar = { ...hedef }
  const kopyalanan = []
  const atlanan = []
  for (const k of tanim.nesneKriterleri(nesne)) {
    if (k.anahtar === 'mekan_turu') continue // her mekânın kendi türü vardır
    if (k.olcum) {
      atlanan.push(k.anahtar)
      continue
    }
    const s = kaynak[k.anahtar]
    if (!dolu(s) || s.deger === hedef[k.anahtar]?.deger) continue // aynı değer: hedefin doğrulaması korunur
    satirlar[k.anahtar] = { ...(hedef[k.anahtar] ?? bosSatir()), deger: s.deger, yerinde: false }
    kopyalanan.push(k.anahtar)
  }
  return { satirlar, kopyalanan, atlanan }
}

// Türkçe harfleri sadeleştirir: "Çelik" ve "celik" eşleşir, "İ/ı" sorun çıkarmaz.
const HARF = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' }
export const sadelestir = (s) =>
  String(s ?? '')
    .toLocaleLowerCase('tr-TR')
    .replace(/[çğıöşüâîû]/g, (c) => HARF[c])
    .trim()

const NESNE = { girisler: 'giris', mekanlar: 'mekan' }
const TABLO_SIRASI = { binalar: 0, girisler: 1, mekanlar: 2 }

/**
 * Paneldeki aranabilir kayıt listesi.
 * filtre: { metin, tur: 'tumu'|'binalar'|'girisler'|'mekanlar', bos, dogrulanmamis }
 * - metin kaydın adında ya da binasının adında aranır.
 * - bos / dogrulanmamis işaretliyse kayıt o koşulu sağlamalı (ikisi de işaretliyse ikisini birden).
 *   Bina, giriş ya da mekânlarından biri koşulu sağlıyorsa listelenir.
 * @returns {Array<{ tablo, kayit, binaAd, doluluk, eksik: { bos, dogrulanmamis }, girisSayisi?, mekanSayisi? }>}
 */
export function kayitListesi(dizin, { metin = '', tur = 'tumu', bos = false, dogrulanmamis = false } = {}) {
  const alt = (tablo, x) => {
    const d = doluluk(dizin.tanim, NESNE[tablo], kayitSatirlari(dizin, NESNE[tablo], x.id))
    return { tablo, kayit: x, binaAd: dizin.bina(x.bina_id)?.ad ?? '', doluluk: d, eksik: eksiklik(d) }
  }
  const girisler = dizin.girisler.map((x) => alt('girisler', x))
  const mekanlar = dizin.mekanlar.map((x) => alt('mekanlar', x))
  const binalar = dizin.binalar.map((b) => {
    const cocuklar = [...girisler, ...mekanlar].filter((c) => c.kayit.bina_id === b.id)
    return {
      tablo: 'binalar',
      kayit: b,
      binaAd: b.ad,
      doluluk: null,
      eksik: { bos: cocuklar.some((c) => c.eksik.bos), dogrulanmamis: cocuklar.some((c) => c.eksik.dogrulanmamis) },
      girisSayisi: cocuklar.filter((c) => c.tablo === 'girisler').length,
      mekanSayisi: cocuklar.filter((c) => c.tablo === 'mekanlar').length,
    }
  })

  const aranan = sadelestir(metin)
  return [...binalar, ...girisler, ...mekanlar]
    .filter((x) => tur === 'tumu' || x.tablo === tur)
    .filter((x) => (!bos || x.eksik.bos) && (!dogrulanmamis || x.eksik.dogrulanmamis))
    .filter((x) => !aranan || sadelestir(x.kayit.ad).includes(aranan) || sadelestir(x.binaAd).includes(aranan))
    .sort(
      (a, b) =>
        a.binaAd.localeCompare(b.binaAd, 'tr') ||
        TABLO_SIRASI[a.tablo] - TABLO_SIRASI[b.tablo] ||
        a.kayit.ad.localeCompare(b.kayit.ad, 'tr'),
    )
}
