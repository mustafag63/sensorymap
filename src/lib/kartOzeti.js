// Mekân kartının üstündeki kısa özet (saf). Yeni puan formülü yok:
//  - giriş ve kat satırları eslesme.js'in filtreSonucu()'nu, kodun adıyla kullandığı kilitli
//    sistem kriterleriyle (basamaksiz, rampa_var, asansor_var, asansor_calisiyor) çağırır;
//  - önerilen giriş girisSirasi.js'ten gelir;
//  - yalnızca doğrulanmış değer ✓ olur; teyitsiz her zaman ?, veri yoksa yalnızca "Bilgi yok".
// Satır durumu: 'dogrulandi' | 'teyitsiz' | 'uygun_degil' | 'bilgi_yok' (METIN.ihtiyacIsaretleri).
import { filtreSonucu } from './eslesme.js'
import { girisleriSirala } from './girisSirasi.js'
import { durumu } from './dizin.js'
import { gurultuOlcumu, kriterGorunur } from '../data/kriterler.js'

const kosul = (alan, ...degerler) => ({ alan, degerler })
// Kartta "erişilebilir giriş" = basamaksız VEYA rampalı (girisSirasi.js ile aynı iki kriter).
const ERISILEBILIR_GIRIS = { seviye: 'giris', kosullar: [[kosul('basamaksiz', 'var')], [kosul('rampa_var', 'var')]] }
const CALISAN_ASANSOR = { seviye: 'mekan', kosullar: [[kosul('asansor_var', 'var'), kosul('asansor_calisiyor', 'evet')]] }

function sonuctanDurum({ sonuc, durum }) {
  if (sonuc === 'saglar') return 'dogrulandi'
  if (sonuc === 'saglamaz') return 'uygun_degil'
  return durum === 'teyitsiz' ? 'teyitsiz' : 'bilgi_yok'
}

/** @returns {{ durum, tur: 'basamaksiz'|'rampa'|null, giris: object|null }} */
export function girisOzeti(mekan, dizin) {
  const [ilk] = girisleriSirala(dizin.girisleri(mekan.bina_id), dizin)
  if (ilk?.onerilen) return { durum: 'dogrulandi', tur: ilk.sira === 0 ? 'basamaksiz' : 'rampa', giris: ilk.giris }
  return { durum: sonuctanDurum(filtreSonucu(ERISILEBILIR_GIRIS, mekan, dizin)), tur: null, giris: null }
}

/** @returns {{ durum, tur: 'giris_kati'|'asansor', kat: number }} kat ekip verisidir, doğrulanmış sayılır. */
export function katOzeti(mekan, dizin) {
  if (mekan.kat === 0) return { durum: 'dogrulandi', tur: 'giris_kati', kat: 0 }
  return { durum: sonuctanDurum(filtreSonucu(CALISAN_ASANSOR, mekan, dizin)), tur: 'asansor', kat: mekan.kat }
}

/**
 * Ortam: yoğun saat gürültüsü; varsa baskın ışık ve oturma kısa ek olarak.
 * Doğrulanmış sayısal ölçüm kategoriyle çelişirse ölçümün aralığı esas alınır (sayı gösterilmez).
 * @returns {{ durum, parcalar: Array<{ alan, deger, durum, sinirYakin?: boolean }> }}
 */
export function ortamOzeti(mekan, dizin) {
  const oku = (alan) => dizin.alan('mekan', mekan.id, alan)
  const parcalar = []
  const kategori = oku('gurultu_yogun')
  const olcum = oku('gurultu_yogun_db')
  const o = olcum && durumu(olcum) !== 'veri_yok' ? gurultuOlcumu(olcum.deger) : null
  if (o && olcum.durum === 'dogrulanmis') {
    parcalar.push({ alan: 'gurultu_yogun', deger: o.kategori, durum: 'dogrulanmis', sinirYakin: !!o.yakin })
  } else if (durumu(kategori) !== 'veri_yok' || o) {
    // Ölçüm teyitsizse kategori doğrulanmış olsa bile kesin değildir (eslesme.js ile aynı).
    const deger = durumu(kategori) !== 'veri_yok' ? kategori.deger : o.kategori
    parcalar.push({ alan: 'gurultu_yogun', deger, durum: o ? 'teyitsiz' : kategori.durum })
  }
  for (const alan of ['baskin_isik', 'oturma']) {
    const a = oku(alan)
    if (durumu(a) !== 'veri_yok') parcalar.push({ alan, deger: a.deger, durum: a.durum })
  }
  if (parcalar.length === 0) return { durum: 'bilgi_yok', parcalar }
  return { durum: parcalar.every((p) => p.durum === 'dogrulanmis') ? 'dogrulandi' : 'teyitsiz', parcalar }
}

/** Bu mekân ya da binasının girişleri için en az bir doğrulanmış değer var mı? (kat sayılmaz) */
export function dogrulanmisBilgiVar(mekan, dizin) {
  const girisIdleri = new Set(dizin.girisleri(mekan.bina_id).map((g) => g.id))
  return dizin.alanlar.some(
    (a) =>
      a.durum === 'dogrulanmis' &&
      ((a.nesne_turu === 'mekan' && a.nesne_id === mekan.id) || (a.nesne_turu === 'giris' && girisIdleri.has(a.nesne_id))),
  )
}

/**
 * İhtiyaç seçilmemişken "Doğrulanmış bilgi: d / t": kartta gösterilen temel kriterler
 * (mekânınkiler + önerilen ya da sıradaki ilk girişinkiler). Yalnızca sayım; gösterim içindir.
 */
export function temelBilgiSayisi(mekan, dizin) {
  const [ilk] = girisleriSirala(dizin.girisleri(mekan.bina_id), dizin)
  const satirlar = []
  const ekle = (nesne, id) => {
    const oku = (ad) => dizin.alan(nesne, id, ad)
    for (const k of dizin.tanim.nesneKriterleri(nesne)) {
      if (k.temel && k.kartta !== false && kriterGorunur(k, oku)) satirlar.push(oku(k.anahtar))
    }
  }
  ekle('mekan', mekan.id)
  if (ilk) ekle('giris', ilk.giris.id)
  return { dogrulanan: satirlar.filter((a) => a?.durum === 'dogrulanmis').length, toplam: satirlar.length }
}

/** "Tüm bilgiler (N)": mekân ve bina girişleri için kayıtlı (veri_yok olmayan) değer sayısı. */
export function kayitliBilgiSayisi(mekan, dizin) {
  const girisIdleri = new Set(dizin.girisleri(mekan.bina_id).map((g) => g.id))
  const kartta = (a) => {
    const k = dizin.tanim.kriterBul(a.alan_adi) // arşivdeki kriter sitede gösterilmez
    return !!k && k.kartta !== false
  }
  return dizin.alanlar.filter(
    (a) =>
      a.durum !== 'veri_yok' &&
      kartta(a) &&
      ((a.nesne_turu === 'mekan' && a.nesne_id === mekan.id) || (a.nesne_turu === 'giris' && girisIdleri.has(a.nesne_id))),
  ).length
}
