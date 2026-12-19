import { useEffect, useState } from 'react'
import { useNavigationType } from 'react-router'
import { MapContainer, TileLayer, ZoomControl, useMap, useMapEvents } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { CAMPUS_CENTER, DEFAULT_ZOOM, TILE_URL, TILE_ATTRIBUTION } from '../../config.js'
import { DETAY_ZOOM, METIN } from '../../sabitler.js'
import { TekerYakinlastirma } from '../../lib/tekerYakinlastirma.js'
import AltSayfa from './AltSayfa.jsx'
import BinaIsaretcisi from './BinaIsaretcisi.jsx'
import MekanIsaretcisi from './MekanIsaretcisi.jsx'
import GirisIsaretcisi from './GirisIsaretcisi.jsx'
import HaritaLejanti from './HaritaLejanti.jsx'

// Son görünüm (merkez, yakınlık): mekân sayfasından geri dönünce harita kaldığı yerde açılır.
const sonGorunum = { deger: null }

// Leaflet dokunma/tıklamada harita kapsayıcısına focus() çağırır; bu odak sayfayı kaydırıp işaretçiyi
// parmağın altından kaçırıyordu. Bu focus() kaydırmasız yapılır; Tab ile gelen odak değişmez.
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
    moveend: () => Object.assign(sonGorunum, { deger: { center: map.getCenter(), zoom: map.getZoom() } }),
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
 * Seçim ve arama için görünüm: seçili mekâna (en az DETAY_ZOOM) ya da binaya ortalar; seçim yokken arama
 * sonuçlarının hepsini çerçeveler. Dar ekranda alt sayfa haritanın altını örttüğü için nokta üst yarıya alınır.
 */
function HaritaOdagi({ dizin, gorunur, bina, mekan, genis }) {
  const map = useMap()
  useEffect(() => {
    const m = mekan != null ? dizin.mekan(mekan) : null
    const hedef = m ?? (bina != null ? dizin.bina(bina) : null)
    if (!hedef) return
    if (m) map.setView([m.enlem, m.boylam], Math.max(map.getZoom(), DETAY_ZOOM))
    else map.panTo([hedef.enlem, hedef.boylam], { animate: false })
    map.panBy([0, map.getSize().y * 0.2], { animate: false })
    if (!genis) map.getContainer().scrollIntoView?.({ block: 'start' })
  }, [map, dizin, bina, mekan, genis])
  const anahtar = gorunur ? [...gorunur].join(',') : ''
  const secimVar = bina != null
  useEffect(() => {
    if (!anahtar || secimVar) return
    const noktalar = anahtar.split(',').map((id) => dizin.mekan(Number(id))).filter(Boolean).map((m) => [m.enlem, m.boylam])
    if (noktalar.length === 1) map.setView(noktalar[0], DETAY_ZOOM)
    else if (noktalar.length > 1) map.fitBounds(noktalar, { padding: [40, 40], maxZoom: DETAY_ZOOM })
  }, [map, dizin, anahtar, secimVar])
  return null
}

/**
 * sonuclar: Map<mekanId, { sonuc, ozet }> (ihtiyaç seçilmemişse boş)
 * gorunur: aramayla bulunan mekân kimlikleri (Set; arama yoksa null → hepsi)
 * vurgulu: listede üzerine gelinen mekân; seciliBina / seciliMekan: alt sayfada açık olan (URL ?b= &m=)
 * sec(binaId | null, mekanId | null): seçimi değiştirir.
 */
export default function Harita({ dizin, sonuclar, gorunur = null, vurgulu = null, seciliBina = null, seciliMekan = null, sec, genis = false }) {
  const tur = useNavigationType()
  const [ilk] = useState(() => (tur === 'POP' && sonGorunum.deger) || { center: CAMPUS_CENTER, zoom: DEFAULT_ZOOM })
  const [zoom, setZoom] = useState(ilk.zoom)
  const [map, setMap] = useState(null)
  const detay = zoom >= DETAY_ZOOM
  const mekanlar = gorunur ? dizin.mekanlar.filter((m) => gorunur.has(m.id)) : dizin.mekanlar
  const binaIdleri = new Set(mekanlar.map((m) => m.bina_id))
  const binalar = gorunur ? dizin.binalar.filter((b) => binaIdleri.has(b.id)) : dizin.binalar
  const girisler = gorunur ? dizin.girisler.filter((g) => binaIdleri.has(g.bina_id)) : dizin.girisler
  const bina = seciliBina != null ? dizin.bina(seciliBina) : null
  const binaninMekanlari = (id) => mekanlar.filter((m) => m.bina_id === id)

  // Kapanınca odak alt sayfayı açan işaretçiye; o artık çizilmiyorsa haritaya döner.
  const odagiDondur = (secici) =>
    requestAnimationFrame(() => {
      const kap = map?.getContainer()
      const isaret = secici && kap?.querySelector(secici)?.closest('.leaflet-marker-icon')
      ;(isaret ?? kap)?.focus({ preventScroll: true })
    })
  const kapat = () => {
    sec(null, null)
    odagiDondur(detay && seciliMekan != null ? `[data-mekan="${seciliMekan}"]` : `[data-bina="${seciliBina}"]`)
  }
  const yakinlas = () => {
    sec(null, null)
    map.setView([bina.enlem, bina.boylam], DETAY_ZOOM)
    odagiDondur(null)
  }

  return (
    <div className="harita-cerceve">
      <div className="harita-kutu">
        <div className="harita-kapsayici" role="region" aria-label={METIN.harita.bolgeEtiketi}>
          <MapContainer
            scrollWheelZoom={false}
            ref={setMap}
            center={ilk.center}
            zoom={ilk.zoom}
            className="campus-map"
            keyboard
            zoomControl={false}
            // Sakin görünüm: yakınlaştırma ve karo geçiş animasyonları kapalı.
            zoomAnimation={false}
            fadeAnimation={false}
            markerZoomAnimation={false}
          >
            <TekerYakinlastirma />
            <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} maxZoom={19} />
            <ZoomControl position="topleft" zoomInTitle={METIN.harita.yakinlastir} zoomOutTitle={METIN.harita.uzaklastir} />
            <KaydirmasizOdak />
            <HaritaOlaylari onZoom={setZoom} />
            <HaritaOdagi dizin={dizin} gorunur={gorunur} bina={bina?.id ?? null} mekan={seciliMekan} genis={genis} />
            {!detay &&
              binalar.map((b) => (
                <BinaIsaretcisi
                  key={b.id}
                  bina={b}
                  mekanlar={binaninMekanlari(b.id)}
                  sonuclar={sonuclar}
                  vurgulu={vurgulu?.bina_id === b.id || seciliBina === b.id}
                  sec={() => sec(b.id, null)}
                />
              ))}
            {detay &&
              mekanlar.map((m) => (
                <MekanIsaretcisi
                  key={m.id}
                  mekan={m}
                  sonuc={sonuclar.get(m.id)?.sonuc}
                  secili={m.id === seciliMekan}
                  vurgulu={vurgulu?.id === m.id}
                  sec={() => sec(m.bina_id, m.id)}
                />
              ))}
            {detay && girisler.map((g) => <GirisIsaretcisi key={g.id} giris={g} dizin={dizin} />)}
          </MapContainer>
          {!detay && !bina && <p className="harita-ipucu">{METIN.harita.yakinlastirIpucu}</p>}
        </div>
        {bina && (
          <AltSayfa
            bina={bina}
            mekanlar={binaninMekanlari(bina.id)}
            dizin={dizin}
            sonuclar={sonuclar}
            seciliMekan={seciliMekan}
            kapat={kapat}
            yakinlas={detay ? null : yakinlas}
          />
        )}
      </div>
      {/* Lejant haritanın altında, akışta: işaretçileri örtmez (B-09). */}
      <HaritaLejanti />
    </div>
  )
}
