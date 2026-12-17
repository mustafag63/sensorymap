import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { METIN } from '../sabitler.js'
import Ikon from './Ikon.jsx'

// Dar ekranda (≤ 700 px) menü "Menü" düğmesiyle açılır; geniş ekranda her zaman görünür.
// Yazı büyütülünce menü kırılır, yatay taşmaz (K-2).
export default function Header() {
  const [acik, setAcik] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => setAcik(false), [pathname])

  return (
    <header className="app-header">
      <Link to="/" className="app-title">
        {METIN.uygulamaAdi}
      </Link>
      <button type="button" className="menu-dugmesi" aria-expanded={acik} aria-controls="ana-menu" onClick={() => setAcik(!acik)}>
        <Ikon ad={acik ? 'kapat' : 'menu'} boyut={22} /> {METIN.menu.menu}
      </button>
      <nav id="ana-menu" className={`ana-menu-kap${acik ? ' acik' : ''}`} aria-label={METIN.menu.anaMenu}>
        <ul className="ana-menu">
          <li>
            <NavLink to="/" end>
              {METIN.menu.harita}
            </NavLink>
          </li>
          <li>
            <NavLink to="/hakkinda">{METIN.menu.hakkinda}</NavLink>
          </li>
          <li>
            <NavLink to="/gizlilik">{METIN.menu.gizlilik}</NavLink>
          </li>
        </ul>
      </nav>
    </header>
  )
}
