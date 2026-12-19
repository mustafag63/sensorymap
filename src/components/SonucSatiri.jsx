import { Link, useLocation } from 'react-router'
import { kartGecisi } from '../lib/kartGecisi.js'
import { METIN } from '../sabitler.js'
import OlguSatirlari from './OlguSatirlari.jsx'
import Oran from './Oran.jsx'
import SonucRozeti, { UygunlukSekli } from './SonucRozeti.jsx'

// Ekran okuyucu satırı tek bağlantı olarak okur; parçalar arasında duraklama.
const Ara = () => <span className="visually-hidden">, </span>

/**
 * Sonuç satırı: tamamı mekân sayfasına giden tek bağlantı. Liste ve haritadaki alt sayfa aynı satırı kullanır.
 *  - İhtiyaç seçiliyse (ozet): durum, "2 / 3 ihtiyaç karşılanıyor" ve yalnızca karşılanmayan ya da
 *    bilgisi eksik ihtiyaçlar (B-12). Durum eslesme.js'ten gelir.
 *  - Seçili değilse: giriş ve ortam, güvenilirlik etiketiyle (K-1: "Uygun" sözcüğü yok).
 * bina: verilirse adı yazılır (binaya göre gruplu listede başlıkta olduğu için verilmez).
 * vurgula: haritadaki işaretçiyi vurgulamak için (mekân ya da null).
 */
export default function SonucSatiri({ mekan, dizin, bina = null, sonuc = null, ozet = null, secili = false, vurgula }) {
  const location = useLocation()
  const { to, replace, state } = kartGecisi(mekan.id, location)
  const acikIhtiyaclar = ozet?.satirlar.filter((s) => s.isaret !== 'dogrulandi') ?? []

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
            <Oran ozet={ozet} />
            {acikIhtiyaclar.map(({ filtre, isaret }) => {
              const i = METIN.ihtiyacIsaretleri[isaret]
              return (
                <span key={filtre.anahtar} className="ihtiyac-durumu" data-uygunluk={i.uygunluk}>
                  <Ara />
                  <UygunlukSekli sonuc={i.uygunluk} />
                  <span>
                    {filtre.etiket}: {i.kisa}
                  </span>
                </span>
              )
            })}
          </span>
        ) : (
          <OlguSatirlari mekan={mekan} dizin={dizin} />
        )}
      </Link>
    </li>
  )
}
