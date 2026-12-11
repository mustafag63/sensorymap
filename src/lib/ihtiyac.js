// Ana sayfadaki "ihtiyacını seç → sana uygun mekânlar" akışı için saf yardımcılar.
// Filtre tanımlarında grup ve ikon alanı yoktur; ikisi de filtrenin koşullarında kullanılan
// kriterlerden türetilir (kodda sabit filtre listesi yok, panelde eklenen filtre de gruplanır).
// Eşleşme sonucu (Uygun / Bilgi eksik / Uygun değil) yalnızca src/lib/eslesme.js'ten gelir.
import { METIN } from '../sabitler.js'

export const IHTIYAC_GRUPLARI = ['fiziksel', 'duyusal', 'diger']

/** Filtrenin koşullarında ve ölçüm kuralında geçen alanlar (alternatif sırasıyla, tekrarsız). */
export function filtreAlanlari(filtre) {
  const alanlar = filtre.kosullar.flat().map((k) => k.alan)
  if (filtre.olcum?.alan) alanlar.push(filtre.olcum.alan)
  return [...new Set(alanlar)]
}

/**
 * Filtrenin grubu, kullandığı kriterlerin `grup` alanıdır ('kat' fiziksel sayılır).
 * Hem fiziksel hem duyusal kriter kullanan ya da grubu bilinmeyen filtre 'diger' olur.
 */
export function filtreGrubu(filtre, tanim) {
  const gruplar = new Set(filtreAlanlari(filtre).map((a) => (a === 'kat' ? 'fiziksel' : tanim.kriterBulTum(a)?.grup)))
  if (gruplar.size !== 1 || gruplar.has(undefined)) return 'diger'
  const [grup] = gruplar
  return IHTIYAC_GRUPLARI.includes(grup) ? grup : 'diger'
}

/** Filtreleri gruplara ayırır; filtre sırası korunur, boş grup dönmez. */
export function ihtiyacGruplari(filtreler, tanim) {
  return IHTIYAC_GRUPLARI.map((grup) => ({ grup, filtreler: filtreler.filter((f) => filtreGrubu(f, tanim) === grup) })).filter(
    (g) => g.filtreler.length > 0,
  )
}

// Kriter → ikon. Bir filtre, koşullarında ikonu olan ilk kriterin ikonunu alır;
// hiçbiri yoksa grubunun ikonunu (ör. panelde eklenen yeni bir filtre).
export const KRITER_IKONLARI = {
  basamaksiz: 'kapi',
  rampa_var: 'rampa',
  asansor_var: 'asansor',
  asansor_calisiyor: 'asansor',
  gurultu_yogun: 'ses',
  gurultu_yogun_db: 'ses',
  baskin_isik: 'gunes',
  acik_floresan: 'lamba',
  oturma: 'sandalye',
}
const GRUP_IKONLARI = { fiziksel: 'erisim', duyusal: 'duyu', diger: 'nokta' }

export function filtreIkonu(filtre, grup) {
  const alan = filtreAlanlari(filtre).find((a) => KRITER_IKONLARI[a])
  return alan ? KRITER_IKONLARI[alan] : GRUP_IKONLARI[grup] ?? GRUP_IKONLARI.diger
}

/** Ekibin panelde yazdığı açıklama; boşsa sabitler.js'teki yedek metin (yoksa null). */
export function filtreAciklamasi(filtre) {
  return filtre.aciklama?.trim() || METIN.ihtiyac.aciklamalar[filtre.anahtar] || null
}

// ---------- Sonuç listesi: oran ve sıralama (yalnızca gösterim) ----------
// Durum (Uygun / Bilgi eksik / Uygun değil) mekanEslesmesi()'nin `sonuc`udur; burada değişmez.
// Her seçili filtre bir "ihtiyaç"tır. Filtrenin VEYA alternatifleri ve giriş filtrelerinde binanın
// girişleri eslesme.js'te zaten "en iyi alternatif" kuralıyla birleşir; burada filtre başına
// tek sonuç sayılır. Yalnızca doğrulanmış değerden çıkan `saglar` "doğrulandı" sayılır.

/** Filtre sonucu → listedeki işaret: ✓ dogrulandi, ? teyitsiz / bilgi_yok, ✗ uygun_degil. */
export function ihtiyacIsareti({ sonuc, durum }) {
  if (sonuc === 'saglar') return 'dogrulandi'
  if (sonuc === 'saglamaz') return 'uygun_degil'
  return durum === 'teyitsiz' ? 'teyitsiz' : 'bilgi_yok'
}

/** @returns {{ toplam: number, dogrulanan: number, satirlar: Array<{ filtre, isaret }> }} */
export function ihtiyacOzeti(detay = []) {
  const satirlar = detay.map((d) => ({ filtre: d.filtre, isaret: ihtiyacIsareti(d) }))
  return { toplam: satirlar.length, dogrulanan: satirlar.filter((s) => s.isaret === 'dogrulandi').length, satirlar }
}

const adIle = (a, b) => a.mekan.ad.localeCompare(b.mekan.ad, 'tr')

/** Mekânlar ada göre (ihtiyaç seçilmemişken). */
export function adaGore(mekanlar) {
  return [...mekanlar].sort((a, b) => a.ad.localeCompare(b.ad, 'tr'))
}

/**
 * sonuclariGrupla() çıktısını sıralar ve her öğeye `ozet` ekler. Grup içinde önce doğrulanan
 * ihtiyaç sayısı (çoktan aza), sonra ad. Öğeler gruplar arasında asla yer değiştirmez.
 */
export function sonuclariSirala(gruplar) {
  const sirala = (ogeler) =>
    ogeler.map((o) => ({ ...o, ozet: ihtiyacOzeti(o.detay) })).sort((a, b) => b.ozet.dogrulanan - a.ozet.dogrulanan || adIle(a, b))
  return { uygun: sirala(gruplar.uygun), eksik: sirala(gruplar.eksik), uygun_degil: sirala(gruplar.uygun_degil) }
}

/**
 * Listenin üstündeki durum:
 *  'secim_yok'  — ihtiyaç seçilmedi: oran yok, tüm mekânlar ada göre,
 *  'sonuc_yok'  — ne Uygun ne Bilgi eksik mekân var (hepsi Uygun değil ya da hiç mekân yok),
 *  'uygun_yok'  — Uygun Eşleşme yok ama Bilgi eksik olanlar var,
 *  'normal'.
 */
export function listeDurumu(seciliSayisi, gruplar) {
  if (seciliSayisi === 0 || !gruplar) return 'secim_yok'
  if (gruplar.uygun.length + gruplar.eksik.length === 0) return 'sonuc_yok'
  if (gruplar.uygun.length === 0) return 'uygun_yok'
  return 'normal'
}
