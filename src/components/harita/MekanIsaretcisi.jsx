import { useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { Marker } from 'react-leaflet'
import { mekanIkonu } from './ikonlar.js'
import { kartGecisi } from '../../lib/kartGecisi.js'

export default function MekanIsaretcisi({ mekan, sonuc, secili = false }) {
  const navigate = useNavigate()
  const location = useLocation()
  const ikon = useMemo(() => mekanIkonu(mekan, sonuc, secili), [mekan, sonuc, secili])
  const ac = () => {
    const { to, ...secenek } = kartGecisi(mekan.id, location)
    navigate(to, secenek)
  }

  return (
    <Marker
      position={[mekan.enlem, mekan.boylam]}
      icon={ikon}
      eventHandlers={{
        click: ac,
        // Leaflet işaretçiye role="button" verir ama Enter/Space'i işlemez.
        keydown: (e) => {
          if (e.originalEvent.key === 'Enter' || e.originalEvent.key === ' ') {
            e.originalEvent.preventDefault()
            ac()
          }
        },
      }}
    />
  )
}
