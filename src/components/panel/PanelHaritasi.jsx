import { useEffect, useMemo, useState } from 'react'
import 'leaflet/dist/leaflet.css'
import { MapContainer, Marker, TileLayer, useMap } from 'react-leaflet'
import L from 'leaflet'
import KaydirmadanOdak from './KaydirmadanOdak.jsx'
import { CAMPUS_CENTER, TILE_ATTRIBUTION, TILE_URL } from '../../config.js'
import { DETAY_ZOOM, METIN } from '../../sabitler.js'
import { TekerYakinlastirma } from '../../lib/tekerYakinlastirma.js'
import { useVeri } from '../../lib/veriBaglami.js'

const kac = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

const TUR_SINIFI = { binalar: 'bina', girisler: 'giris', mekanlar: 'mekan' }

function ikon(tablo, ad, secili) {
  const tur = METIN.panel.turEtiketi[tablo]
  return L.divIcon({
    className: 'isaret-kok',
    iconSize: null,
    html:
      `<span class="isaret panel-isaret panel-isaret-${TUR_SINIFI[tablo]}${secili ? ' secili' : ''}">` +
      `<span class="panel-isaret-tur">${kac(tur)}</span> ${kac(ad)}</span>`,
  })
}

// İkon ve olay işleyicisi sabit tutulur; her çizimde yenilenirse Leaflet tıklamayı kaçırır.
function PanelIsaretcisi({ tablo, kayit, secili, sec }) {
  const icon = useMemo(() => ikon(tablo, kayit.ad, secili), [tablo, kayit.ad, secili])
  const anahtar = `${tablo}:${kayit.id}`
  const eventHandlers = useMemo(() => ({ click: () => sec(anahtar) }), [sec, anahtar])
  return (
    <Marker
      position={[kayit.enlem, kayit.boylam]}
      icon={icon}
      title={`${METIN.panel.turEtiketi[tablo]}: ${kayit.ad}`}
      zIndexOffset={secili ? 1000 : tablo === 'binalar' ? 100 : 0}
      eventHandlers={eventHandlers}
    />
  )
}

// Seçilen kayıt değişince harita ona kayar (ilk açılışta merkez kampüs).
function SeciliyeGit({ konum }) {
  const map = useMap()
  useEffect(() => {
    if (konum) map.panTo(konum)
  }, [map, konum])
  return null
}

/**
 * Paneldeki genel harita: tüm kayıtları gösterir, işaretçiye tıklayınca
 * kayıt düzenlenmek üzere açılır. Klavye kullanıcıları için aynı seçim
 * aşağıdaki açılır listede de vardır.
 */
export default function PanelHaritasi({ secim, sec }) {
  const { dizin } = useVeri()
  const [tumu, setTumu] = useState(true)
  const [seciliTablo, seciliId] = secim.split(':')

  const kayitlar = useMemo(() => {
    const tablolar = tumu ? ['mekanlar', 'girisler', 'binalar'] : ['binalar']
    return tablolar.flatMap((tablo) => dizin[tablo].map((x) => ({ tablo, x })))
  }, [dizin, tumu])

  const secili = dizin[seciliTablo]?.find((x) => x.id === Number(seciliId))
  const seciliKonum = useMemo(() => (secili ? [secili.enlem, secili.boylam] : null), [secili])

  return (
    <section className="panel-haritasi" aria-labelledby="panel-haritasi-baslik">
      <h3 id="panel-haritasi-baslik">{METIN.panel.haritaBaslik}</h3>
      <p className="ipucu">{METIN.panel.haritaIpucu}</p>
      <label className="onay-kutusu">
        <input type="checkbox" checked={tumu} onChange={(e) => setTumu(e.target.checked)} />
        {METIN.panel.tumunuGoster}
      </label>
      <div className="panel-haritasi-kutu" role="region" aria-label={METIN.panel.haritaEtiketi}>
        <MapContainer scrollWheelZoom={false} center={CAMPUS_CENTER} zoom={DETAY_ZOOM - 1} className="campus-map" keyboard>
          <TekerYakinlastirma />
          <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} maxZoom={19} />
          <SeciliyeGit konum={seciliKonum} />
          <KaydirmadanOdak />
          {kayitlar.map(({ tablo, x }) => (
            <PanelIsaretcisi
              key={`${tablo}:${x.id}`}
              tablo={tablo}
              kayit={x}
              secili={tablo === seciliTablo && x.id === Number(seciliId)}
              sec={sec}
            />
          ))}
        </MapContainer>
      </div>
    </section>
  )
}
