import { Link, useLocation } from 'react-router'
import { kartGecisi } from '../lib/kartGecisi.js'
import { METIN } from '../sabitler.js'
import Neden from './Neden.jsx'
import OlguSatirlari from './OlguSatirlari.jsx'
import SonucRozeti from './SonucRozeti.jsx'

// Ekran okuyucu satırı tek bağlantı olarak okur; parçalar arasında duraklama.
const Ara = () => <span className="visually-hidden">, </span>

/**
 * Sonuç satırı: tamamı mekân sayfasına giden tek bağlantı. Liste ve haritadaki alt sayfa aynı satırı kullanır.
 *  - İhtiyaç seçiliyse (ozet): durum ve tek "neden" satırı. Durum eslesme.js'ten gelir.
 *  - Seçili değilse: giriş ve ortam, güvenilirlik etiketiyle (K-1: "Uygun" sözcüğü yok).
 * bina: verilirse adı yazılır (binaya göre gruplu listede başlıkta olduğu için verilmez).
 * tur: mekânın türü "ne yapacaksın" seçimine uyuyorsa yazılan ad (ör. "Çalışma yeri").
 * vurgula: haritadaki işaretçiyi vurgulamak için (mekân ya da null).
 */
export default function SonucSatiri({ mekan, dizin, bina = null, sonuc = null, ozet = null, tur = null, secili = false, vurgula }) {
  const location = useLocation()
  const { to, replace, state } = kartGecisi(mekan.id, location)

  return (
    <li className={`sonuc-ogesi${secili ? ' sonuc-ogesi-secili' : ''}`}>
      <Link
        to={to}
        replace={replace}
        state={state}
        className="sonuc-link"
        onMouseEnter={vurgula && (() => vurgula(mekan))}
        onMouseLeave={vurgula && (() => vurgula(null))}
        onFocus={vurgula && (() => vurgula(mekan))}
        onBlur={vurgula && (() => vurgula(null))}
      >
        <span className="sonuc-ust">
          <span className="sonuc-ad">{mekan.ad}</span>
          <Ara />
          {ozet && <SonucRozeti sonuc={sonuc} />}
        </span>
        <span className="sonuc-alt">
          {ozet && <Ara />}
          {bina && `${bina.ad} · `}
          {METIN.harita.kat(mekan.kat)}
        </span>
        {ozet ? (
          <span className="sonuc-ihtiyaclar">
            <Ara />
            <Neden ozet={ozet} tur={tur} />
          </span>
        ) : (
          <OlguSatirlari mekan={mekan} dizin={dizin} />
        )}
      </Link>
    </li>
  )
}
