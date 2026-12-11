import { useMemo } from 'react'
import { Marker, Popup } from 'react-leaflet'
import { kriterGorunur } from '../../data/kriterler.js'
import { durumu } from '../../lib/dizin.js'
import { girisleriSirala } from '../../lib/girisSirasi.js'
import DurumRozeti from '../DurumRozeti.jsx'
import { girisIkonu } from './ikonlar.js'
import OdakBaslik from './OdakBaslik.jsx'

export default function GirisIsaretcisi({ giris, dizin }) {
  const basamaksizAlan = dizin.alan('giris', giris.id, 'basamaksiz')
  // "Basamaksız" ikonu yalnızca doğrulanmış bilgi için gösterilir.
  const basamaksiz = basamaksizAlan?.deger === 'var' && basamaksizAlan.durum === 'dogrulanmis'
  // Binanın önerilen girişi (girisSirasi.js kuralı) haritada vurgulanır.
  const [ilk] = girisleriSirala(dizin.girisleri(giris.bina_id), dizin)
  const onerilen = !!ilk?.onerilen && ilk.giris.id === giris.id
  const ikon = useMemo(() => girisIkonu(giris, basamaksiz, onerilen), [giris, basamaksiz, onerilen])

  return (
    <Marker
      position={[giris.enlem, giris.boylam]}
      icon={ikon}
      eventHandlers={{
        keydown: (e) => {
          if (e.originalEvent.key === ' ') {
            e.originalEvent.preventDefault()
            e.target.openPopup()
          }
        },
      }}
    >
      <Popup>
        <div className="giris-popup">
          <OdakBaslik>{giris.ad}</OdakBaslik>
          <ul className="kriter-listesi kompakt">
            {dizin.tanim.nesneKriterleri('giris')
              .filter((k) => kriterGorunur(k, (ad) => dizin.alan('giris', giris.id, ad)))
              .map((k) => {
              const alan = dizin.alan('giris', giris.id, k.anahtar)
              return (
                <li key={k.anahtar}>
                  <span className="kriter-etiket">{k.etiket}:</span>{' '}
                  <span className="kriter-deger">{dizin.tanim.degerMetni(k.anahtar, alan?.deger) ?? '—'}</span>{' '}
                  <DurumRozeti durum={durumu(alan)} />
                </li>
              )
            })}
          </ul>
        </div>
      </Popup>
    </Marker>
  )
}
