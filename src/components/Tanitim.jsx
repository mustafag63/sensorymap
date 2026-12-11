import { useState } from 'react'
import { METIN } from '../sabitler.js'

const ANAHTAR = 'sensorymap.tanitimKapali'

// Tarayıcı depolaması kapalı ya da dolu olabilir (gizli sekme vb.): hata siteyi bozmasın.
function kapaliMi() {
  try {
    return window.localStorage.getItem(ANAHTAR) === '1'
  } catch {
    return false
  }
}

/** Tanıtım metni (ana sayfa ve Hakkında sayfası aynı metni kullanır). */
export function TanitimMetni() {
  const T = METIN.tanitim
  return (
    <>
      <p>{T.metin}</p>
      <p className="tanitim-adimlar">{T.adimlar}</p>
    </>
  )
}

/**
 * Ana sayfanın en üstündeki kısa tanıtım. "Kapat" tercihi tarayıcıda hatırlanır;
 * metin Hakkında sayfasında da durur. kapatildi(): odağı taşımak için (ör. arama kutusuna).
 */
export default function Tanitim({ kapatildi }) {
  const [kapali, setKapali] = useState(kapaliMi)
  if (kapali) return null

  const kapat = () => {
    try {
      window.localStorage.setItem(ANAHTAR, '1')
    } catch {
      // hatırlanamazsa yalnızca bu açılışta kapalı kalır
    }
    setKapali(true)
    // Tanıtım kaldırıldıktan sonra odak taşınır (düğme kaybolunca odak sayfa başına düşmesin).
    requestAnimationFrame(() => kapatildi?.())
  }

  return (
    <section className="tanitim" aria-labelledby="tanitim-baslik">
      <div className="tanitim-ust">
        <h2 id="tanitim-baslik">{METIN.tanitim.baslik}</h2>
        <button type="button" className="dugme dugme-ikincil dugme-kucuk" aria-label={METIN.tanitim.kapatEtiketi} onClick={kapat}>
          <span aria-hidden="true">✕</span> {METIN.tanitim.kapat}
        </button>
      </div>
      <TanitimMetni />
    </section>
  )
}
