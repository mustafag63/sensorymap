import { useState } from 'react'
import { METIN } from '../sabitler.js'

/**
 * Liste yerine geçen durumlar (B-11):
 *  - yükleniyor: listenin yerini tutan iskelet (sayfa veri gelince kaymasın) ve duyurulan kısa metin;
 *  - hata: ne olduğu, ne yapılabileceği ve "Tekrar dene".
 */
export default function DurumEkrani({ yukleniyor, hata, yenile }) {
  const [deneniyor, setDeneniyor] = useState(false)

  if (yukleniyor) {
    return (
      <div className="iskelet-kap">
        <p className="durum-mesaji" role="status">
          {METIN.yukleniyor}
        </p>
        <ul className="iskelet" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <li key={i} className="iskelet-oge">
              <span className="iskelet-cizgi iskelet-uzun" />
              <span className="iskelet-cizgi" />
              <span className="iskelet-cizgi iskelet-kisa" />
            </li>
          ))}
        </ul>
      </div>
    )
  }

  if (!hata) return null
  const dene = async () => {
    setDeneniyor(true)
    try {
      await yenile()
    } finally {
      setDeneniyor(false)
    }
  }
  return (
    <div className="durum-mesaji hata-kutusu" role="alert">
      <p>{METIN.veriHatasi}</p>
      <button type="button" className="dugme" onClick={dene} disabled={deneniyor}>
        {deneniyor ? METIN.deneniyor : METIN.tekrarDene}
      </button>
    </div>
  )
}
