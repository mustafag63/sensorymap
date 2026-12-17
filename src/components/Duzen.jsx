import { Outlet } from 'react-router'
import Header from './Header.jsx'
import Altbilgi from './Altbilgi.jsx'
import { METIN, ORNEK_VERI_UYARISI } from '../sabitler.js'

// Kabuk (K-2): menü, örnek veri bandı ve alt bilgi sayfa akışındadır; sabit ya da yapışkan değildir.
// Sayfa bir bütün olarak kayar (iç kaydırma kabı yok): yazı %200'de de içerik tüm ekranı kullanır.
export default function Duzen() {
  return (
    <div className="app-layout">
      <a className="skip-link" href="#icerik">
        {METIN.icerigeGec}
      </a>
      <Header />
      {/* Geçici: canlıdaki test amaçlı örnek veri (sabitler.js → ORNEK_VERI_UYARISI). Kısa tek satır;
          ayrıntısı açılır, kapatılamaz. */}
      {ORNEK_VERI_UYARISI && (
        <section className="ornek-veri-uyarisi" aria-label={METIN.ornekVeriBolgesi}>
          <details>
            <summary>
              <span aria-hidden="true">⚠</span> {METIN.ornekVeriUyarisi} <span className="bant-ayrinti">{METIN.ornekVeriAyrinti}</span>
            </summary>
            <p>{METIN.ornekVeriAciklama}</p>
          </details>
        </section>
      )}
      {/* tabIndex -1: "İçeriğe geç" odağı buraya taşır; sayfa belge olarak kaydığı için ek kap gerekmez. */}
      <main id="icerik" className="app-main" tabIndex={-1}>
        <Outlet />
      </main>
      <Altbilgi />
    </div>
  )
}
