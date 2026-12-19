import { Link } from 'react-router'
import { ornekVeriModu } from '../lib/veri.js'
import { METIN } from '../sabitler.js'
import TercihSil from './TercihSil.jsx'

export default function Altbilgi() {
  return (
    <footer className="app-footer">
      <div className="app-footer-ic">
        {ornekVeriModu && (
          <p className="ornek-mod">
            <strong>{METIN.ornekVeriModu}</strong>
          </p>
        )}
        {/* Kısa gizlilik notu her sayfada (Sena Nur'un 4. hafta kontrol notu). */}
        <p className="gizlilik-notu">{METIN.gizlilikNotu}</p>
        <ul className="altbilgi-baglantilari">
          <li>
            <Link to="/gizlilik">{METIN.menu.gizlilik}</Link>
          </li>
          <li>
            <Link to="/hakkinda">{METIN.menu.hakkinda}</Link>
          </li>
          <li>
            <Link to="/panel">{METIN.menu.panel}</Link>
          </li>
        </ul>
        <div className="tercih-sil">
          <TercihSil />
        </div>
        <p className="altbilgi-ekip">{METIN.altbilgiEkip}</p>
      </div>
    </footer>
  )
}
