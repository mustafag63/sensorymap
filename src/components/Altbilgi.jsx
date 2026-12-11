import { Link } from 'react-router'
import { ornekVeriModu } from '../lib/veri.js'
import { METIN } from '../sabitler.js'

export default function Altbilgi() {
  return (
    <footer className="app-footer">
      {ornekVeriModu && (
        <p className="ornek-mod">
          <strong>{METIN.ornekVeriModu}</strong>
        </p>
      )}
      {/* Kısa gizlilik notu her sayfada (Sena Nur'un 4. hafta kontrol notu). */}
      <p className="gizlilik-notu">
        {METIN.gizlilikNotu} <Link to="/gizlilik">{METIN.menu.gizlilik}</Link>
      </p>
      <Link to="/panel">{METIN.menu.panel}</Link>
    </footer>
  )
}
