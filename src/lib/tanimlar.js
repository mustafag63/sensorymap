// Kriter ve filtre tanımlarına ortak erişim (saf). Canlıda tanımlar veritabanından
// (kriter_tanimlari, filtre_tanimlari), örnek modda ve testlerde src/data/kriterler.js'den gelir.
// Arayüz ve filtre motoru tanımları yalnızca buradan okur: dizin.tanim.
import { FILTRELER, KRITERLER } from '../data/kriterler.js'
import { aralikMetni, aralikMi } from './aralik.js'

// Kodun adıyla kullandığı kriterler (önerilen giriş sırası, gürültü notları, asansör filtresi).
// Arşivlenemez; anahtar, nesne ve tip değişmez. Veritabanında tanim_korumasi() aynı listeyi kullanır.
export const SISTEM_KRITERLERI = ['basamaksiz', 'rampa_var', 'asansor_var', 'asansor_calisiyor', 'gurultu_yogun', 'gurultu_yogun_db', 'mekan_turu']

const siraIle = (a, b) => (a.sira ?? 0) - (b.sira ?? 0) || a.anahtar.localeCompare(b.anahtar)
const aktifMi = (x) => x.aktif !== false
export const birimliSayi = (k, n) => (k.birim === '%' ? `%${sayiMetni(n)}` : `${sayiMetni(n)} ${k.birim ?? ''}`.trim())
const sayiMetni = (n) => Number(n).toLocaleString('tr-TR')

// Sayılar en fazla 3 basamak ve 2 ondalık, nokta ile (ör. "1.3"). SQL'deki gecerli_kriter() ile aynı.
export const SAYI_DESENI = /^[0-9]{1,3}(\.[0-9]{1,2})?$/

/**
 * @param {{ kriterler?: object[], filtreler?: object[] }} kaynak JS biçiminde tanımlar (bkz. tanimDonustur.js)
 */
export function tanimlarOlustur({ kriterler = KRITERLER, filtreler = FILTRELER } = {}) {
  const tumKriterler = kriterler.map((k) => ({ ...k, sistem: SISTEM_KRITERLERI.includes(k.anahtar) })).sort(siraIle)
  const tumFiltreler = [...filtreler].sort(siraIle)
  const aktifKriterler = tumKriterler.filter(aktifMi)
  const aktifFiltreler = tumFiltreler.filter(aktifMi)
  const harita = new Map(tumKriterler.map((k) => [k.anahtar, k]))

  /** Yalnızca aktif kriter (arşivdeki undefined). */
  const kriterBul = (anahtar) => {
    const k = harita.get(anahtar)
    return k && aktifMi(k) ? k : undefined
  }
  /** Arşivdekiler dahil (eski değerin etiketini göstermek için). */
  const kriterBulTum = (anahtar) => harita.get(anahtar)

  const nesneKriterleri = (nesne, grup) => aktifKriterler.filter((k) => k.nesne === nesne && (!grup || k.grup === grup))
  const filtreBul = (anahtar) => aktifFiltreler.find((f) => f.anahtar === anahtar)

  /** Değerin okunabilir metni: seçenek etiketi, birimli sayı ya da serbest metin. */
  function degerMetni(anahtar, deger) {
    if (deger == null || deger === '') return null
    const k = kriterBulTum(anahtar)
    if (!k) return String(deger)
    if (k.tip === 'secim') return k.secenekler?.find((x) => x.deger === deger)?.etiket ?? String(deger)
    if (k.tip === 'sayi') return aralikMetni(anahtar, deger, (n) => birimliSayi(k, n)) ?? String(deger)
    return String(deger)
  }

  /** gecerli_kriter() ile aynı: kriter aktif ve nesnesi doğru olmalı. */
  function gecerliDeger(nesne, anahtar, deger) {
    const k = kriterBul(anahtar)
    if (!k || k.nesne !== nesne || typeof deger !== 'string') return false
    if (k.tip === 'secim') return (k.secenekler ?? []).some((x) => x.deger === deger)
    if (k.tip === 'sayi') return SAYI_DESENI.test(deger) || (!!k.hazirSecenekler && !k.yalnizEkip && aralikMi(deger))
    return deger.trim().length >= 1 && deger.length <= 200
  }

  /** URL'deki `f` parametresini aktif, tekrarsız filtre anahtarlarına çevirir (filtre sırasıyla). */
  function filtreleriCoz(param) {
    const secilen = new Set((param ?? '').split(','))
    return aktifFiltreler.map((f) => f.anahtar).filter((a) => secilen.has(a))
  }

  return {
    kriterler: aktifKriterler,
    filtreler: aktifFiltreler,
    tumKriterler,
    tumFiltreler,
    kriterBul,
    kriterBulTum,
    nesneKriterleri,
    filtreBul,
    degerMetni,
    gecerliDeger,
    filtreleriCoz,
  }
}

/** kriterler.js'deki varsayılan tanımlar (örnek veri modu, testler, tanım tabloları yokken yedek). */
export const VARSAYILAN_TANIMLAR = tanimlarOlustur()
