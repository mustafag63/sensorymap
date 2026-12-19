import { useMemo } from 'react'
import { Marker } from 'react-leaflet'
import { mekanIkonu } from './ikonlar.js'
import { useVurgu } from './useVurgu.js'

/** sec(): alt sayfayı bu mekân en üstte açar (adı da işaretçide görünür, B-09). */
export default function MekanIsaretcisi({ mekan, sonuc, secili = false, vurgulu, sec }) {
  const ikon = useMemo(() => mekanIkonu(mekan, sonuc, secili), [mekan, sonuc, secili])
  const ref = useVurgu(vurgulu, ikon)
  return (
    <Marker
      ref={ref}
      position={[mekan.enlem, mekan.boylam]}
      icon={ikon}
      eventHandlers={{
        click: sec,
        keydown: (e) => {
          if (e.originalEvent.key !== 'Enter' && e.originalEvent.key !== ' ') return
          e.originalEvent.preventDefault()
          sec()
        },
      }}
    />
  )
}
