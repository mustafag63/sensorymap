// Karttaki "Ortam sesini ölç" için saf hesaplar (Ali Buğrahan'ın ses modülünden uyarlandı).
// Sonuç yalnızca kategori olarak gösterilir; sayı gösterilmez ve hiçbir yere yazılmaz.
// Aralıklar ve "sınıra yakın" kuralı kriterler.js'teki gurultuOlcumu() ile aynıdır:
// Sessiz < 50, Orta 50–70 (70,0 dahil), Gürültülü > 70; yalnızca 47–53 "sınıra yakın".
import { gurultuOlcumu } from '../data/kriterler.js'

export const OLCUM_SURESI_MS = 10000

// Telefon mikrofonu için sabit yaklaşık düzeltme (dBFS → yaklaşık dB). Kalibre bir cihaz değildir.
export const KALIBRASYON_FARKI_DB = 94

/**
 * Yaklaşık ses düzeyinin kategorisi.
 * @returns {{ kategori: 'sessiz'|'orta'|'gurultulu', sinirYakin: boolean } | null}
 */
export function olcumKategorisi(db) {
  const o = gurultuOlcumu(db)
  return o ? { kategori: o.kategori, sinirYakin: o.yakin === 'sessiz_orta' } : null
}

/**
 * Ölçümün karttaki kayıtlı yoğun saat kategorisiyle karşılaştırması (yalnızca kategori; sayı yok).
 * kayitli: { deger: 'sessiz'|'orta'|'gurultulu', durum } ya da null.
 * @returns {'ayni'|'farkli'|'kayit_yok'}
 */
export function kayitliIleKarsilastir(olcumKategori, kayitli) {
  if (!kayitli?.deger) return 'kayit_yok'
  return kayitli.deger === olcumKategori ? 'ayni' : 'farkli'
}

/** Toplam enerji ve örnek sayısından yaklaşık dB (ortalama kare → dBFS + kalibrasyon farkı). */
export function yaklasikDb(enerji, ornek, fark = KALIBRASYON_FARKI_DB) {
  const ortalama = enerji / Math.max(1, ornek)
  return 10 * Math.log10(Math.max(ortalama, 1e-14)) + fark
}

// Birinci dereceden yüksek/alçak geçiren filtre katsayıları (bilinear dönüşüm).
function yuksekGecir(fc, fs) {
  const K = Math.tan((Math.PI * fc) / fs)
  return { b: [1 / (1 + K), -1 / (1 + K)], a: [1, (K - 1) / (K + 1)] }
}
function alcakGecir(fc, fs) {
  const K = Math.tan((Math.PI * fc) / fs)
  return { b: [K / (1 + K), K / (1 + K)], a: [1, (K - 1) / (K + 1)] }
}
function genlik({ b, a }, f, fs) {
  const w = (2 * Math.PI * f) / fs
  const c = Math.cos(w)
  const s = -Math.sin(w)
  return Math.hypot(b[0] + b[1] * c, b[1] * s) / Math.hypot(a[0] + a[1] * c, a[1] * s)
}

/**
 * İnsan kulağının duyarlılığına yaklaşan frekans ağırlığı: 6 birinci dereceden filtre,
 * 1 kHz'te kazanç 1 olacak şekilde normalize. @returns {{ filtreler, kazanc }}
 */
export function frekansAgirligi(fs) {
  const filtreler = [
    yuksekGecir(20.598997, fs),
    yuksekGecir(20.598997, fs),
    yuksekGecir(107.65265, fs),
    yuksekGecir(737.86223, fs),
    alcakGecir(12194.217, fs),
    alcakGecir(12194.217, fs),
  ]
  const bin = filtreler.reduce((g, f) => g * genlik(f, 1000, fs), 1)
  return { filtreler, kazanc: 1 / bin }
}
