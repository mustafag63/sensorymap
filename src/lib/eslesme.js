// Filtre motoru (SPEC §4). Saf fonksiyonlar: aynı girdi → aynı çıktı, yan etki yok.
// Kural: yalnızca DOĞRULANMIŞ değerler bir filtreyi sağlar ya da sağlamaz;
// teyitsiz veya eksik değer her zaman "eksik" sayılır ve asla "Uygun Eşleşme" vermez.
// Topluluk doğrulaması kalktı (20261225120000): dizin.js değeri olan her satırı doğrulanmış sayar.
// Filtre tanımları parametre olarak gelir (tanim: src/lib/tanimlar.js; arayüzde dizin.tanim).
import { olcumGecerli } from './dizin.js'

// Birden çok sonucu birleştirir. VE: biri sağlamıyorsa sağlamaz, hepsi sağlıyorsa sağlar.
// VEYA: biri sağlıyorsa sağlar, hepsi sağlamıyorsa sağlamaz. Geri kalan her durum "eksik".
function birlestir(sonuclar, mantik) {
  const kesin = mantik === 've' ? 'saglamaz' : 'saglar'
  if (sonuclar.some((s) => s.sonuc === kesin)) return { sonuc: kesin }
  if (sonuclar.every((s) => s.sonuc !== 'eksik')) return { sonuc: mantik === 've' ? 'saglar' : 'saglamaz' }
  return { sonuc: 'eksik', durum: sonuclar.some((s) => s.durum === 'teyitsiz') ? 'teyitsiz' : 'veri_yok' }
}

function kosulSonucu({ alan, degerler }, oku) {
  const a = oku(alan)
  const durum = a?.durum ?? 'veri_yok'
  if (durum !== 'dogrulanmis') return { sonuc: 'eksik', durum }
  return { sonuc: degerler.includes(a.deger) ? 'saglar' : 'saglamaz' }
}

/**
 * Tek bir nesnenin (giriş ya da mekân) sonucu: alternatifler VEYA, her alternatifin koşulları VE.
 * @returns {{ sonuc: 'saglar'|'saglamaz'|'eksik', durum?: 'teyitsiz'|'veri_yok' }}
 */
function nesneSonucu(kosullar, oku) {
  return birlestir(
    kosullar.map((alternatif) => birlestir(alternatif.map((kosul) => kosulSonucu(kosul, oku)), 've')),
    'veya',
  )
}

// 'kat' mekanlar tablosunun sütunudur; ekip girdiği için doğrulanmış sayılır.
function mekanOkuyucu(mekan, dizin) {
  return (alan) => (alan === 'kat' ? { deger: mekan.kat, durum: 'dogrulanmis' } : dizin.alan('mekan', mekan.id, alan))
}

/**
 * Sayısal ölçümlü filtre (gürültü, ±3 dB kuralı; 2026-11-27):
 *  - ölçüm doğrulanmışsa karar ölçüme göre verilir; kategori ile çelişse bile sayı esastır,
 *  - ölçüm teyitsizse sonuç "eksik"tir (doğrulanmış kategori olsa bile: ölçüm sınıra yakın çıkabilir),
 *  - ölçüm yoksa ya da kategori ölçümden yeniyse kategoriye bakılır.
 */
function olcumluSonuc(filtre, oku) {
  const { alan, enFazla, kapsayici } = filtre.olcum
  const a = oku(alan)
  // Ölçümden sonra kategori değiştiyse (kullanıcı ya da "Şu an nasıl?") kategori geçerlidir.
  const kategori = oku(filtre.kosullar[0]?.[0]?.alan)
  if (!olcumGecerli(kategori, a)) return nesneSonucu(filtre.kosullar, oku)
  if (a.durum !== 'dogrulanmis') return { sonuc: 'eksik', durum: a.durum }
  const n = Number(a.deger)
  const saglar = kapsayici ? n <= enFazla : n < enFazla
  return { sonuc: saglar ? 'saglar' : 'saglamaz' }
}

/** Bir filtrenin bir mekân için sonucu. Giriş filtreleri binanın girişlerinden en az birini arar. */
export function filtreSonucu(filtre, mekan, dizin) {
  if (filtre.seviye === 'mekan') {
    const oku = mekanOkuyucu(mekan, dizin)
    return filtre.olcum ? olcumluSonuc(filtre, oku) : nesneSonucu(filtre.kosullar, oku)
  }

  const girisler = dizin.girisleri(mekan.bina_id)
  if (girisler.length === 0) return { sonuc: 'eksik', durum: 'veri_yok' }
  return birlestir(
    girisler.map((g) => nesneSonucu(filtre.kosullar, (alan) => dizin.alan('giris', g.id, alan))),
    'veya',
  )
}

/**
 * Seçilen filtreler VE ile birleşir. tanim: filtre tanımları (yalnızca aktif filtreler sayılır).
 * @returns {{ sonuc: 'uygun'|'eksik'|'uygun_degil'|null, detay: Array<{filtre, sonuc, durum?}> }}
 * Filtre seçilmemişse sonuc null'dır.
 */
export function mekanEslesmesi(mekan, filtreAnahtarlari, dizin, tanim) {
  const detay = filtreAnahtarlari
    .map((a) => tanim.filtreBul(a))
    .filter(Boolean)
    .map((filtre) => ({ filtre, ...filtreSonucu(filtre, mekan, dizin) }))
  if (detay.length === 0) return { sonuc: null, detay }
  if (detay.some((d) => d.sonuc === 'saglamaz')) return { sonuc: 'uygun_degil', detay }
  if (detay.some((d) => d.sonuc === 'eksik')) return { sonuc: 'eksik', detay }
  return { sonuc: 'uygun', detay }
}

export function sonuclariGrupla(mekanlar, filtreAnahtarlari, dizin, tanim) {
  const gruplar = { uygun: [], eksik: [], uygun_degil: [] }
  for (const mekan of mekanlar) {
    const e = mekanEslesmesi(mekan, filtreAnahtarlari, dizin, tanim)
    if (e.sonuc) gruplar[e.sonuc].push({ mekan, ...e })
  }
  return gruplar
}

/**
 * Tek bir filtrenin (kaydedilmemiş taslak da olabilir) tüm mekânlardaki sonuç sayıları.
 * Paneldeki filtre kurucusunun önizlemesi için: { uygun, eksik, uygun_degil }.
 */
export function filtreOnizlemesi(filtre, mekanlar, dizin) {
  const sayilar = { uygun: 0, eksik: 0, uygun_degil: 0 }
  for (const mekan of mekanlar) {
    const { sonuc } = filtreSonucu(filtre, mekan, dizin)
    sayilar[sonuc === 'saglar' ? 'uygun' : sonuc === 'saglamaz' ? 'uygun_degil' : 'eksik'] += 1
  }
  return sayilar
}
