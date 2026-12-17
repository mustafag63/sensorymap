import { METIN, SONUC_GRUPLARI } from '../sabitler.js'

/**
 * Uygunluk plakası (Uygun / Bilgi eksik / Uygun değil): renk + şekil + işaret + metin (K-1).
 * Uygun = koyu dolu, daire içinde ✓; Bilgi eksik = açık, kesikli çerçeve, kesikli daire içinde ?;
 * Uygun değil = beyaz, düz çerçeve, kare içinde ✗. Gri tonlamada da ayrışır.
 */
export function SonucRozeti({ sonuc, buyuk = false }) {
  const g = SONUC_GRUPLARI[sonuc]
  if (!g) return null
  return (
    <span className={`sonuc-rozeti sonuc-rozeti-${sonuc}${buyuk ? ' sonuc-rozeti-buyuk' : ''}`} data-uygunluk={sonuc}>
      <span className={`plaka-sekil plaka-sekil-${g.sekil}`} aria-hidden="true">
        {g.ikon}
      </span>
      {g.kisa}
    </span>
  )
}

/**
 * Seçili ihtiyaçların özeti: "2 / 3 ihtiyaç karşılandı" ve her ihtiyaç için uygunluk (✓ yalnızca Uygun).
 * ozet: ihtiyacOzeti() çıktısı. Oran yalnızca gösterimdir; durum rozeti `sonuc`tan gelir.
 * kart: kartta büyük rozet ve "2 / 3 ihtiyacın karşılandı".
 */
export default function IhtiyacOzeti({ sonuc, ozet, kart = false }) {
  const oran = kart ? METIN.kart.ozet.ihtiyacOrani : METIN.liste.oran
  const oranSesli = kart ? METIN.kart.ozet.ihtiyacOraniSesli : METIN.liste.oranSesli
  return (
    <div className={`ihtiyac-ozeti${kart ? ' ihtiyac-ozeti-kart' : ''}`}>
      <div className="ihtiyac-ozeti-ust">
        <SonucRozeti sonuc={sonuc} buyuk={kart} />
        <span className="oran">
          <span aria-hidden="true">{oran(ozet.dogrulanan, ozet.toplam)}</span>
          <span className="visually-hidden">{oranSesli(ozet.dogrulanan, ozet.toplam)}</span>
        </span>
      </div>
      {/* Bilgi eksik ↔ Uygun değil farkı plakanın göründüğü yerde tek cümle (K-1; listede grup başlığında). */}
      {kart && SONUC_GRUPLARI[sonuc] && <p className="plaka-aciklama">{SONUC_GRUPLARI[sonuc].aciklama}</p>}
      <ul className="ihtiyac-durumlari" aria-label={METIN.liste.ihtiyaclar}>
        {ozet.satirlar.map(({ filtre, isaret }) => {
          const i = METIN.ihtiyacIsaretleri[isaret]
          return (
            <li key={filtre.anahtar} className={`ihtiyac-durumu ihtiyac-durumu-${isaret}`} data-uygunluk={i.uygunluk}>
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
