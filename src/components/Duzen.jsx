import { Outlet } from 'react-router'
import Header from './Header.jsx'
import Altbilgi from './Altbilgi.jsx'
import { METIN, ORNEK_VERI_UYARISI } from '../sabitler.js'

export default function Duzen() {
  return (
    <div className="app-layout">
      <a className="skip-link" href="#icerik">
        {METIN.icerigeGec}
      </a>
      <Header />
      {/* Geçici: canlıdaki test amaçlı örnek veri için (sabitler.js → ORNEK_VERI_UYARISI). */}
      {ORNEK_VERI_UYARISI && (
        <section className="ornek-veri-uyarisi" aria-label={METIN.ornekVeriBolgesi}>
          <p>
            <span aria-hidden="true">⚠ </span>
            {METIN.ornekVeriUyarisi}
          </p>
        </section>
      )}
      {/* tabIndex 0: içeriği kaydıran kap klavyeyle de kaydırılabilsin (metin sayfalarında
          odaklanabilir öğe yok; PageDown / ok tuşları ancak kap odaktayken çalışır). */}
      <main id="icerik" className="app-main" tabIndex={0}>
        <Outlet />
      </main>
      <Altbilgi />
    </div>
  )
}
