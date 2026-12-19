import { SONUC_GRUPLARI } from '../sabitler.js'

/** Uygunluğun şekli (K-1): daire içinde ✓, kesikli daire içinde ?, kare içinde ✗. Hep metinle birlikte. */
export function UygunlukSekli({ sonuc }) {
  const g = SONUC_GRUPLARI[sonuc]
  return (
    <span className={`plaka-sekil plaka-sekil-${g.sekil}`} aria-hidden="true">
      {g.ikon}
    </span>
  )
}

/** Uygunluk plakası (Uygun / Bilgi eksik / Uygun değil): renk + şekil + işaret + metin. Gri tonlamada da ayrışır. */
export default function SonucRozeti({ sonuc, buyuk = false }) {
  const g = SONUC_GRUPLARI[sonuc]
  if (!g) return null
  return (
    <span className={`sonuc-rozeti sonuc-rozeti-${sonuc}${buyuk ? ' sonuc-rozeti-buyuk' : ''}`} data-uygunluk={sonuc}>
      <UygunlukSekli sonuc={sonuc} />
      {g.kisa}
    </span>
  )
}
