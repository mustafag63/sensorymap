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
