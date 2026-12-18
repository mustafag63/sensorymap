import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, ZoomControl, useMap, useMapEvents } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { CAMPUS_CENTER, DEFAULT_ZOOM, TILE_URL, TILE_ATTRIBUTION } from '../../config.js'
import { DETAY_ZOOM, METIN } from '../../sabitler.js'
import BinaIsaretcisi from './BinaIsaretcisi.jsx'
import MekanIsaretcisi from './MekanIsaretcisi.jsx'
import GirisIsaretcisi from './GirisIsaretcisi.jsx'
import HaritaLejanti from './HaritaLejanti.jsx'

// Leaflet dokunma/tıklamada harita kapsayıcısına focus() çağırır ve yalnızca pencerenin kaydırmasını
// geri alır; bizim kaydırma kabımız .app-main olduğu için odak sayfayı kaydırıp işaretçiyi parmağın
// altından kaçırıyordu (mobilde bina işaretçisi açılmıyordu). Bu focus() kaydırmasız yapılır; Tab ile
// gelen tarayıcı odağı değişmez.
function KaydirmasizOdak() {
  const map = useMap()
  useEffect(() => {
    const kap = map.getContainer()
    const asil = kap.focus
    kap.focus = (secenek) => asil.call(kap, { ...secenek, preventScroll: true })
    return () => {
      kap.focus = asil
    }
  }, [map])
  return null
}

// Popup kapanınca odak işaretçiye döner (açılınca OdakBaslik alır); kapatma düğmesi Türkçe.
function HaritaOlaylari({ onZoom }) {
  const map = useMapEvents({
    zoomend: () => onZoom(map.getZoom()),
    popupopen: (e) => {
      e.popup.getElement()?.querySelector('.leaflet-popup-close-button')?.setAttribute('aria-label', METIN.kart.kapat)
    },
    popupclose: (e) => {
      const el = e.popup.getElement()
      if (el?.contains(document.activeElement)) e.popup._source?.getElement?.()?.focus()
    },
  })
  return null
}

/**
 * Arama ve açık kart için harita görünümü: kart açıksa o mekâna (en az DETAY_ZOOM) yakınlaşır;
 * kart yokken (ve kart kapanınca) arama sonuçlarının hepsini çerçeveler; tek sonuçsa ona yakınlaşır.
 */
function HaritaOdagi({ dizin, gorunur, secili }) {
  const map = useMap()
  useEffect(() => {
    const m = secili != null ? dizin.mekan(secili) : null
    if (m) map.setView([m.enlem, m.boylam], Math.max(map.getZoom(), DETAY_ZOOM))
  }, [map, dizin, secili])
  const anahtar = gorunur ? [...gorunur].join(',') : ''
  useEffect(() => {
    if (!anahtar || secili != null) return
    const noktalar = anahtar.split(',').map((id) => dizin.mekan(Number(id))).filter(Boolean).map((m) => [m.enlem, m.boylam])
    if (noktalar.length === 1) map.setView(noktalar[0], DETAY_ZOOM)
    else if (noktalar.length > 1) map.fitBounds(noktalar, { padding: [40, 40], maxZoom: DETAY_ZOOM })
  }, [map, dizin, anahtar, secili])
  return null
}

/**
 * sonuclar: Map<mekanId, 'uygun'|'eksik'|'uygun_degil'> (filtre yoksa boş)
 * gorunur: aramayla bulunan mekân kimlikleri (Set; arama yoksa null → hepsi)
 * secili: açık kartın mekân kimliği (yoksa null)
 */
export default function Harita({ dizin, sonuclar, gorunur = null, secili = null }) {
  const [zoom, setZoom] = useState(DEFAULT_ZOOM)
  const detay = zoom >= DETAY_ZOOM
  const mekanlar = gorunur ? dizin.mekanlar.filter((m) => gorunur.has(m.id)) : dizin.mekanlar
  const binaIdleri = new Set(mekanlar.map((m) => m.bina_id))
  const binalar = gorunur ? dizin.binalar.filter((b) => binaIdleri.has(b.id)) : dizin.binalar
  const girisler = gorunur ? dizin.girisler.filter((g) => binaIdleri.has(g.bina_id)) : dizin.girisler

  // Lejant haritanın dışında: masaüstünde haritanın köşesinde, mobilde haritanın altında akışta (B-09).
  return (
    <div className="harita-cerceve">
    <div className="harita-kapsayici" role="region" aria-label={METIN.harita.bolgeEtiketi}>
      <MapContainer
        center={CAMPUS_CENTER}
        zoom={DEFAULT_ZOOM}
        className="campus-map"
        keyboard
        zoomControl={false}
        // Sakin görünüm: yakınlaştırma ve karo geçiş animasyonları kapalı.
        zoomAnimation={false}
        fadeAnimation={false}
        markerZoomAnimation={false}
      >
        <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} maxZoom={19} />
        <ZoomControl position="topleft" zoomInTitle={METIN.harita.yakinlastir} zoomOutTitle={METIN.harita.uzaklastir} />
        <KaydirmasizOdak />
        <HaritaOlaylari onZoom={setZoom} />
        <HaritaOdagi dizin={dizin} gorunur={gorunur} secili={secili} />
        {!detay && binalar.map((b) => <BinaIsaretcisi key={b.id} bina={b} dizin={dizin} sonuclar={sonuclar} gorunur={gorunur} />)}
        {detay && mekanlar.map((m) => <MekanIsaretcisi key={m.id} mekan={m} sonuc={sonuclar.get(m.id)} secili={m.id === secili} />)}
        {detay && girisler.map((g) => <GirisIsaretcisi key={g.id} giris={g} dizin={dizin} />)}
      </MapContainer>
      {!detay && <p className="harita-ipucu">{METIN.harita.yakinlastirIpucu}</p>}
    </div>
    <HaritaLejanti />
    </div>
  )
}
