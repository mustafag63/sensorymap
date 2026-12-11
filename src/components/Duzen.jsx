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
        <p className="ornek-veri-uyarisi" role="note">
          <span aria-hidden="true">⚠ </span>
          {METIN.ornekVeriUyarisi}
        </p>
      )}
      <main id="icerik" className="app-main" tabIndex={-1}>
        <Outlet />
      </main>
      <Altbilgi />
    </div>
  )
}
