import { METIN, SONUC_GRUPLARI } from '../sabitler.js'

/** Eşleşme sonucu rozeti: renk + ikon + metin (renk tek başına anlam taşımaz). */
export function SonucRozeti({ sonuc, buyuk = false }) {
  const g = SONUC_GRUPLARI[sonuc]
  if (!g) return null
  return (
    <span className={`sonuc-rozeti sonuc-rozeti-${sonuc}${buyuk ? ' sonuc-rozeti-buyuk' : ''}`}>
      <span aria-hidden="true">{g.ikon}</span> {g.kisa}
    </span>
  )
}

/**
 * Seçili ihtiyaçların özeti: "2 / 3 ihtiyaç doğrulandı" ve her ihtiyaç için ✓ / ? / ✗.
 * ozet: ihtiyacOzeti() çıktısı. Oran yalnızca gösterimdir; durum rozeti `sonuc`tan gelir.
 */
export default function IhtiyacOzeti({ sonuc, ozet }) {
  return (
    <div className="ihtiyac-ozeti">
      <div className="ihtiyac-ozeti-ust">
        <SonucRozeti sonuc={sonuc} />
        <span className="oran">
          <span aria-hidden="true">{METIN.liste.oran(ozet.dogrulanan, ozet.toplam)}</span>
          <span className="visually-hidden">{METIN.liste.oranSesli(ozet.dogrulanan, ozet.toplam)}</span>
        </span>
      </div>
      <ul className="ihtiyac-durumlari" aria-label={METIN.liste.ihtiyaclar}>
        {ozet.satirlar.map(({ filtre, isaret }) => {
          const i = METIN.ihtiyacIsaretleri[isaret]
          return (
            <li key={filtre.anahtar} className={`ihtiyac-durumu ihtiyac-durumu-${isaret}`}>
              <span className="ihtiyac-durumu-ikon" aria-hidden="true">
                {i.ikon}
              </span>
              <span>
                {filtre.etiket}: <span className="ihtiyac-durumu-metin">{i.metin}</span>
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
