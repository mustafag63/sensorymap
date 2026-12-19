import { METIN, ORNEK_VERI_UYARISI } from '../sabitler.js'
import Ikon from './Ikon.jsx'

// Geçici: canlıdaki test amaçlı örnek veri (sabitler.js → ORNEK_VERI_UYARISI). Tek satır; ayrıntısı
// açılır, kapatılamaz.
export default function OrnekVeriSeridi() {
  if (!ORNEK_VERI_UYARISI) return null
  return (
    <section className="ornek-veri-uyarisi" aria-label={METIN.ornekVeriBolgesi}>
      <details>
        <summary>
          <Ikon ad="uyari" boyut={18} /> {METIN.ornekVeriUyarisi} <span className="serit-ayrinti">{METIN.ornekVeriAyrinti}</span>
        </summary>
        <p>{METIN.ornekVeriAciklama}</p>
      </details>
    </section>
  )
}
