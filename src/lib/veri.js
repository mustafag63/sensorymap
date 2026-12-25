// Veri katmanı: arayüz yalnızca bu dosyayı kullanır, kaynağı bilmez.
// VITE_SUPABASE_URL tanımlıysa Supabase, değilse bellekteki örnek veri kullanılır.

export const ornekVeriModu = !import.meta.env.VITE_SUPABASE_URL

let kaynakSozu
function kaynak() {
  kaynakSozu ??= ornekVeriModu ? import('./kaynak/ornek.js') : import('./kaynak/supabase.js')
  return kaynakSozu
}

const ilet = (ad) => async (...args) => (await kaynak())[ad](...args)

// Herkese açık
/** @returns {Promise<{binalar, girisler, mekanlar, alanlar, topluluk, etiketTanimlari, kriterTanimlari?, filtreTanimlari?, tanimTablolari}>} */
export const verileriGetir = async () => kesinlestir(await (await kaynak()).verileriGetir())

/**
 * Doğrulama yok (migration 20261225120000): değeri olan her satır kesin bilgidir. Migration canlıya
 * uygulanmadan önce kalan "teyitsiz" satırlar da arayüze kesin olarak gelir. Eşleşme motorunun
 * "teyitsiz asla Uygun değildir" kuralı yerinde kalır, ama ona teyitsiz değer ulaşmaz.
 */
export function kesinlestir(veri) {
  if (!veri?.alanlar) return veri
  return { ...veri, alanlar: veri.alanlar.map((a) => (a.durum === 'teyitsiz' ? { ...a, durum: 'dogrulanmis' } : a)) }
}
export const alanDuzenle = ilet('alanDuzenle') // ({ nesne_turu, nesne_id, alan_adi, deger, surum }) → { degisti, id, surum }
export const duzenlemeGeriAl = ilet('duzenlemeGeriAl') // (id)
export const oyVer = ilet('oyVer') // ({ nesne_turu, nesne_id, alan_adi, surum, evet, kaynak, mekan_id })
export const anlikOyVer = ilet('anlikOyVer') // ({ mekan_id, tur: 'gurultu'|'kalabalik', deger, kaynak })
export const etiketSec = ilet('etiketSec') // ({ etiket, nesne_turu, nesne_id, mekan_id, secili })
export const hataBildir = ilet('hataBildir') // ({ nesne_turu, nesne_id, aciklama })

// Ekip paneli
export const ekipOturumu = ilet('ekipOturumu') // → { girisYapildi, ekip, eposta }
export const ekipGirisi = ilet('ekipGirisi') // (eposta, sifre)
export const ekipCikisi = ilet('ekipCikisi')
export const sifreDegistir = ilet('sifreDegistir') // (mevcutSifre, yeniSifre)
export const kayitKaydet = ilet('kayitKaydet') // (tablo: 'binalar'|'girisler'|'mekanlar', kayit) → kayıt
export const kayitSil = ilet('kayitSil') // (tablo, id) — bina silinince girişleri ve mekânları da silinir
export const alanKaydet = ilet('alanKaydet') // ({ nesne_turu, nesne_id, alan_adi, deger, yerinde, olcum_zamani, olcum_cihazi })
export const hataBildirimleriGetir = ilet('hataBildirimleriGetir')
export const hataCozuldu = ilet('hataCozuldu') // (id)
export const toplulukKaydi = ilet('toplulukKaydi') // ({ nesne_turu, nesne_id, oturum, sinir }) → "Son değişiklikler"
export const toplulukGeriAl = ilet('toplulukGeriAl') // ('duzenleme' | 'oy' | 'etiket', id)
export const oturumuGeriAl = ilet('oturumuGeriAl') // (oturum kodu) → { duzenleme, atlanan, oy, etiket }
export const etiketKaydet = ilet('etiketKaydet') // (etiket, { yeni }) → etiket

// Kriter ve filtre tanımları (ekip paneli). Silme yok; arşivleme aktif: false ile.
export const kriterKaydet = ilet('kriterKaydet') // (kriter, { yeni }) → kriter
export const filtreKaydet = ilet('filtreKaydet') // (filtre, { yeni }) → filtre
export const tanimlariSirala = ilet('tanimlariSirala') // ('kriter' | 'filtre', [{ anahtar, sira }])
export const degisiklikleriGetir = ilet('degisiklikleriGetir') // ({ tablo, sinir }) → [{ tablo, anahtar, islem, eski, yeni, eposta, tarih }]
