import { useState } from 'react'
import { Link, NavLink } from 'react-router'
import { METIN } from '../sabitler.js'
import Ikon from './Ikon.jsx'
import { useDuyusalMod } from '../lib/duyusalMod.js'

// Dar ekranda (≤ 700 px) menü "Menü" düğmesiyle açılır; geniş ekranda her zaman görünür.
// Yazı büyütülünce menü kırılır, yatay taşmaz (K-2).
export default function Header() {
  const [acik, setAcik] = useState(false)
  const [duyusal, duyusalAyarla] = useDuyusalMod()
  // Bir bağlantıya basınca menü kapanır (yeni sayfada açık kalmasın).
  const kapat = () => setAcik(false)

  return (
    <header className="app-header">
      <Link to="/" className="app-title" onClick={kapat}>
        {METIN.uygulamaAdi}
      </Link>
      <button type="button" className="menu-dugmesi" aria-expanded={acik} aria-controls="ana-menu" onClick={() => setAcik(!acik)}>
        <Ikon ad={acik ? 'kapat' : 'menu'} boyut={22} /> {METIN.menu.menu}
      </button>
      <nav id="ana-menu" className={`ana-menu-kap${acik ? ' acik' : ''}`} aria-label={METIN.menu.anaMenu}>
        <ul className="ana-menu">
          <li>
            <NavLink to="/" end onClick={kapat}>
              {METIN.menu.harita}
            </NavLink>
          </li>
          <li>
            <NavLink to="/hakkinda" onClick={kapat}>{METIN.menu.hakkinda}</NavLink>
          </li>
          <li>
            <NavLink to="/gizlilik" onClick={kapat}>{METIN.menu.gizlilik}</NavLink>
          </li>
        </ul>
        {/* Geniş ekranda bağlantıların sağında; dar ekranda "Menü" açılınca bağlantıların altında. */}
        <button
          type="button"
          className="duyusal-dugmesi"
          aria-pressed={duyusal}
          aria-describedby="duyusal-aciklama"
          onClick={() => duyusalAyarla(!duyusal)}
        >
          <span className="duyusal-kutu" aria-hidden="true" />
          {METIN.duyusal.dugme}
        </button>
        <span id="duyusal-aciklama" className="visually-hidden">
          {METIN.duyusal.aciklama}
        </span>
      </nav>
    </header>
  )
}
