import { useEffect } from 'react'
import { useMap } from 'react-leaflet'

// Leaflet'in kendi tekerlek yakınlaştırması 40 ms'de bir en az bir tam seviye atlar; trackpad ve akıcı
// tekerlek tek harekette onlarca olay ürettiği için harita fırlıyordu. Burada bir hareket = bir seviye;
// hareket sürerse yeni seviye için hem süre hem yol gerekir (atalet kaydırması haritayı sürüklemez).
const HAREKET_ARASI = 180 // ms: bundan uzun sessizlik yeni harekettir
const SEVIYE_ARASI = 400 // ms
const SEVIYE_YOLU = 600 // px
const KISTIRMA_CARPANI = 6 // trackpad'de iki parmakla kıstırma çok küçük adımlar yollar (ctrlKey)

/** Tekerlek olaylarını seviyeye çevirir. Dönen işlev: ({ piksel, an, kistirma }) → 1 (yakınlaş), -1 ya da 0. */
export function tekerSayaci() {
  let sonOlay = -Infinity
  let sonSeviye = -Infinity
  let sonYon = 0
  let yol = 0
  return ({ piksel, an, kistirma = false }) => {
    const yon = -Math.sign(piksel)
    if (yon === 0) return 0
    const yeniHareket = an - sonOlay > HAREKET_ARASI || yon !== sonYon
    sonOlay = an
    sonYon = yon
    yol = yeniHareket ? 0 : yol + Math.abs(piksel) * (kistirma ? KISTIRMA_CARPANI : 1)
    if (!yeniHareket && (yol < SEVIYE_YOLU || an - sonSeviye < SEVIYE_ARASI)) return 0
    sonSeviye = an
    yol = 0
    return yon
  }
}

const SATIR_PIKSELI = [1, 20, 400] // deltaMode: piksel, satır, sayfa

/** MapContainer'ın içine konur; haritada scrollWheelZoom={false} olmalı. İmlecin altındaki yer sabit kalır. */
export function TekerYakinlastirma() {
  const map = useMap()
  useEffect(() => {
    const kap = map.getContainer()
    const say = tekerSayaci()
    const teker = (e) => {
      e.preventDefault()
      const fark = say({ piksel: e.deltaY * (SATIR_PIKSELI[e.deltaMode] ?? 1), an: e.timeStamp, kistirma: e.ctrlKey })
      if (fark) map.setZoomAround(map.mouseEventToContainerPoint(e), map.getZoom() + fark)
    }
    kap.addEventListener('wheel', teker, { passive: false })
    return () => kap.removeEventListener('wheel', teker)
  }, [map])
  return null
}
