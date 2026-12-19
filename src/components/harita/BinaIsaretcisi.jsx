import { useMemo } from 'react'
import { Marker } from 'react-leaflet'
import { binaIkonu } from './ikonlar.js'
import { useVurgu } from './useVurgu.js'

// Binanın işareti, mekânları arasındaki en iyi sonuca göre belirlenir.
function binaSonucu(mekanlar, sonuclar) {
  const s = mekanlar.map((m) => sonuclar.get(m.id)?.sonuc)
  return ['uygun', 'eksik', 'uygun_degil'].find((x) => s.includes(x))
}

/** mekanlar: binanın (arama varsa yalnızca bulunan) mekânları. sec(): alt sayfayı açar. */
export default function BinaIsaretcisi({ bina, mekanlar, sonuclar, vurgulu, sec }) {
  const sonuc = binaSonucu(mekanlar, sonuclar)
  const ikon = useMemo(() => binaIkonu(bina, mekanlar.length, sonuc), [bina, mekanlar.length, sonuc])
  const ref = useVurgu(vurgulu, ikon)
  return (
    <Marker
      ref={ref}
      position={[bina.enlem, bina.boylam]}
      icon={ikon}
      eventHandlers={{
        click: sec,
        // Leaflet işaretçiye role="button" verir ama Enter/Space'i işlemez.
        keydown: (e) => {
          if (e.originalEvent.key !== 'Enter' && e.originalEvent.key !== ' ') return
          e.originalEvent.preventDefault()
          sec()
        },
      }}
    />
  )
}
