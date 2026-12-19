import { Outlet } from 'react-router'
import Header from './Header.jsx'
import Altbilgi from './Altbilgi.jsx'
import OrnekVeriSeridi from './OrnekVeriSeridi.jsx'
import { METIN } from '../sabitler.js'

// Kabuk (K-2): üst çubuk, örnek veri şeridi ve altbilgi sayfa akışındadır; sabit ya da yapışkan değildir.
// panel: ekip panelinin kendi düzeni; ziyaretçi altbilgisi yok, "Siteye dön" var.
export default function Duzen({ panel = false }) {
  return (
    <div className="app-layout">
      <a className="skip-link" href="#icerik">
        {METIN.icerigeGec}
      </a>
      <Header panel={panel} />
      <OrnekVeriSeridi />
      {/* tabIndex -1: "İçeriğe geç" odağı buraya taşır. */}
      <main id="icerik" className="app-main" tabIndex={-1}>
        <Outlet />
      </main>
      {!panel && <Altbilgi />}
    </div>
  )
}
