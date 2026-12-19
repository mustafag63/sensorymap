// Panelde tanımları okunur cümlelere çeviren saf yardımcılar.
import { METIN } from '../sabitler.js'

const T = () => METIN.panel.tanim

/** Tek koşul: "Rampa: Var" ya da "Baskın ışık: LED ya da Floresan"; kat için "Kat: 0". */
export function kosulMetni({ alan, degerler }, tanim) {
  const t = T()
  if (alan === 'kat') return `${t.cumle.kat}: ${degerler.join(` ${t.cumle.ya} `)}`
  const k = tanim.kriterBulTum(alan)
  const ad = k?.etiket ?? alan
  const deger = degerler.map((d) => tanim.degerMetni(alan, d) ?? d).join(` ${t.cumle.ya} `)
  return `${ad}: ${deger}`
}

/**
 * Filtrenin cümlesi: alternatifler VEYA ile, alternatif içindeki koşullar "ve" ile.
 * Örn. "Rampa: Var VEYA Basamaksız giriş: Var".
 * Birden fazla koşullu alternatif, VEYA varsa parantez içinde yazılır.
 */
export function filtreCumlesi(filtre, tanim) {
  const t = T()
  const coklu = filtre.kosullar.length > 1
  const metin = filtre.kosullar
    .map((alt) => {
      const ic = alt.map((k) => kosulMetni(k, tanim)).join(` ${t.cumle.ve} `)
      return coklu && alt.length > 1 ? `(${ic})` : ic
    })
    .join(` ${t.cumle.veya} `)
  if (!filtre.olcum) return metin
  const k = tanim.kriterBulTum(filtre.olcum.alan)
  const sinir = tanim.degerMetni(filtre.olcum.alan, String(filtre.olcum.enFazla))
  return `${metin} · ${t.cumle.olcum(k?.etiket ?? filtre.olcum.alan, filtre.olcum.kapsayici ? '≤' : '<', sinir)}`
}

const esit = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null)

function alanDegeri(ad, deger, tablo, tanim) {
  const t = T()
  if (deger == null || deger === '') return t.bos
  if (typeof deger === 'boolean') return deger ? t.evet : t.hayir
  if (ad === 'nesne') return t.nesne[deger] ?? deger
  if (ad === 'grup') return t.grup[deger] ?? deger
  if (ad === 'tip') return t.tip[deger] ?? deger
  if (ad === 'seviye') return t.nesne[deger] ?? deger
  if (ad === 'secenekler') return deger.map((s) => s.etiket).join(', ')
  if (ad === 'uygun') return [deger.enAz != null && `≥ ${deger.enAz}`, deger.enFazla != null && `≤ ${deger.enFazla}`].filter(Boolean).join(', ')
  if (ad === 'itiraz') return kosulMetni({ alan: deger.alan, degerler: [deger.deger] }, tanim)
  if (ad === 'bagli') return `${tanim.kriterBulTum(deger.alan)?.etiket ?? deger.alan}: ${deger.degerler.join(', ')}`
  if (ad === 'kosullar' && tablo === 'filtre_tanimlari') return filtreCumlesi({ kosullar: deger }, tanim)
  if (ad === 'olcum' && typeof deger === 'object') return `${tanim.kriterBulTum(deger.alan)?.etiket ?? deger.alan} ${deger.kapsayici ? '≤' : '<'} ${deger.enFazla}`
  return String(deger)
}

/**
 * Değişiklik kaydının kısa özeti: "ad: Eski → Yeni; seçenekler: A, B → A, B, C".
 * Eklemede ve arşivleme/geri almada (yalnız aktif değiştiyse) boş döner.
 */
export function degisiklikOzeti(kayit, tanim) {
  const { eski, yeni, tablo } = kayit
  if (!eski || !yeni) return ''
  const t = T()
  return Object.keys(t.alanAdi)
    .filter((ad) => ad in yeni && !esit(eski[ad], yeni[ad]))
    .map((ad) => `${t.alanAdi[ad]}: ${alanDegeri(ad, eski[ad], tablo, tanim)} → ${alanDegeri(ad, yeni[ad], tablo, tanim)}`)
    .join('; ')
}
