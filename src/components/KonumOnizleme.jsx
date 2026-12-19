import { Link, useLocation } from 'react-router'
import { TILE_URL } from '../config.js'
import { useDuyusalMod } from '../lib/duyusalMod.js'
import { METIN } from '../sabitler.js'
import Ikon from './Ikon.jsx'

const YAKINLIK = 17
const KARO = 256

// Enlem/boylam → dünya pikseli (Web Mercator); önizleme Leaflet yüklemeden üç-dört karoyla çizilir.
function piksel(enlem, boylam) {
  const n = KARO * 2 ** YAKINLIK
  const r = (enlem * Math.PI) / 180
  return { x: ((boylam + 180) / 360) * n, y: ((1 - Math.asinh(Math.tan(r)) / Math.PI) / 2) * n }
}

/** Mekânın küçük, sabit harita görüntüsü ve "Haritada göster". Duyusal modda harita hiç çizilmez. */
export default function KonumOnizleme({ mekan }) {
  const [duyusal] = useDuyusalMod()
  const location = useLocation()
  if (duyusal || mekan.enlem == null || mekan.boylam == null) return null

  const { x, y } = piksel(mekan.enlem, mekan.boylam)
  const karolar = []
  for (let dx = -2; dx <= 2; dx++) for (let dy = -1; dy <= 1; dy++) karolar.push([Math.floor(x / KARO) + dx, Math.floor(y / KARO) + dy])

  const p = new URLSearchParams(location.search)
  p.delete('bildir')
  for (const [k, v] of [['g', 'harita'], ['b', mekan.bina_id], ['m', mekan.id]]) p.set(k, v)

  return (
    <section className="detay-bolum" aria-labelledby="detay-konum">
      <h2 id="detay-konum">{METIN.mekan.konum}</h2>
      <div className="konum-onizleme" aria-hidden="true">
        {karolar.map(([kx, ky]) => (
          <img
            key={`${kx}/${ky}`}
            src={TILE_URL.replace('{z}', YAKINLIK).replace('{x}', kx).replace('{y}', ky)}
            alt=""
            width={KARO}
            height={KARO}
            loading="lazy"
            style={{ left: `calc(50% + ${Math.round(kx * KARO - x)}px)`, top: `calc(50% + ${Math.round(ky * KARO - y)}px)` }}
          />
        ))}
        <span className="konum-nokta">
          <Ikon ad="konum" boyut={28} />
        </span>
      </div>
      <p className="ipucu">{METIN.hakkinda.haritaVerisi}</p>
      <Link className="dugme dugme-ikincil" to={`/?${p.toString().replaceAll('%2C', ',')}`}>
        <Ikon ad="harita" boyut={20} /> {METIN.mekan.haritadaGoster}
      </Link>
    </section>
  )
}
