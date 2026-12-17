import { DURUMLAR } from '../sabitler.js'
import Ikon from './Ikon.jsx'

/**
 * Bilginin güvenilirliği: Doğrulandı / Doğrulanmadı / Bilgi yok (K-1).
 * Dolgusuz etiket; renk + kendi ikonu + metin. ✓ kullanmaz (✓ yalnızca uygunluk plakasında).
 * ek: etiketin arkasına eklenen kısa bilgi (ör. "ekip yerinde, 3 Ara").
 */
export default function DurumRozeti({ durum = 'veri_yok', ek = null }) {
  const d = DURUMLAR[durum] ?? DURUMLAR.veri_yok
  return (
    <span className={`rozet rozet-${d.anahtar}`} data-guven={d.anahtar}>
      <Ikon ad={d.ikon} boyut={18} />
      <span>
        {d.etiket}
        {ek && <span className="rozet-ek"> · {ek}</span>}
      </span>
    </span>
  )
}
