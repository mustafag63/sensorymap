import { Link, NavLink } from 'react-router'
import { METIN } from '../sabitler.js'
import { useDuyusalMod } from '../lib/duyusalMod.js'
import Ikon from './Ikon.jsx'

// Üst çubuk: ad, "Hakkında" ve "Duyusal mod". Dar ekranda slogan gizlenir, duyusal düğmesi ikon olur
// (erişilebilir adı kalır). Yazı büyütülünce satır kırılır, yatay taşmaz (K-2).
export default function Header({ panel = false }) {
  const [duyusal, duyusalAyarla] = useDuyusalMod()
  return (
    <header className="app-header">
      <div className="app-header-ic">
        <div className="app-kimlik">
          <Link to="/" className="app-title">
            {METIN.uygulamaAdi}
          </Link>
          <span className="app-slogan">{METIN.slogan}</span>
        </div>
        <nav className="ana-menu" aria-label={METIN.menu.anaMenu}>
          {panel ? <Link to="/">{METIN.menu.siteyeDon}</Link> : <NavLink to="/hakkinda">{METIN.menu.hakkinda}</NavLink>}
        </nav>
        <button
          type="button"
          className="duyusal-dugmesi"
          aria-pressed={duyusal}
          aria-describedby="duyusal-aciklama"
          onClick={() => duyusalAyarla(!duyusal)}
        >
          <Ikon ad="duyu" boyut={22} />
          <span className="duyusal-ad">{METIN.duyusal.dugme}</span>
        </button>
        <span id="duyusal-aciklama" className="visually-hidden">
          {METIN.duyusal.aciklama}
        </span>
      </div>
    </header>
  )
}
