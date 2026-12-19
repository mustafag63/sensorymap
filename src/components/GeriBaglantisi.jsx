import { Link, useLocation, useNavigate } from 'react-router'
import { geriGidilebilir } from '../lib/kartGecisi.js'
import { METIN } from '../sabitler.js'
import Ikon from './Ikon.jsx'

// Listeden ya da haritadan gelindiyse geçmişte bir adım geri (kaydırma konumu ve odak korunur);
// doğrudan bağlantıyla açıldıysa aynı ihtiyaçlarla ana ekran.
export default function GeriBaglantisi() {
  const location = useLocation()
  const navigate = useNavigate()
  const p = new URLSearchParams(location.search)
  p.delete('bildir')
  const search = p.toString().replaceAll('%2C', ',')

  const tikla = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || !geriGidilebilir(location)) return
    e.preventDefault()
    navigate(-1)
  }
  return (
    <Link to={{ pathname: '/', search: search ? `?${search}` : '' }} className="geri-baglantisi" onClick={tikla}>
      <Ikon ad="geri" boyut={20} /> {METIN.geri}
      <span className="visually-hidden">: {METIN.liste.baslik}</span>
    </Link>
  )
}
