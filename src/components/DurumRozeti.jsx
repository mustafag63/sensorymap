import { DURUMLAR } from '../sabitler.js'
import Ikon from './Ikon.jsx'

/**
 * Bilginin güvenilirliği: Doğrulandı / Doğrulanmadı / Bilgi yok (K-1).
 * Dolgusuz etiket; renk + kendi ikonu + metin. ✓ kullanmaz (✓ yalnızca uygunluk plakasında).
 * ek: etiketin arkasına eklenen kısa bilgi (ör. "ekip yerinde, 3 Ara").
 * Ziyaretçi sayfalarında doğrulama yok (20261225120000): yalnızca "Bilgi yok" çizilir; panel her durumu görür.
 */
export default function DurumRozeti({ durum = 'veri_yok', ek = null, panel = false }) {
  const d = DURUMLAR[durum] ?? DURUMLAR.veri_yok
  if (!panel && d.anahtar !== 'veri_yok') return null
  return (
    <span className={`rozet rozet-${d.anahtar}`} data-guven={d.anahtar}>
      <Ikon ad={d.ikon} />
      <span>
        {d.etiket}
        {ek && <span className="rozet-ek"> · {ek}</span>}
      </span>
    </span>
  )
}
