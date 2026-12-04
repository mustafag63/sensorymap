import { useEffect } from 'react'
import { useMap } from 'react-leaflet'

/**
 * Leaflet, haritaya tıklanınca kapsayıcıya focus() verir. Harita ekranda tam
 * görünmüyorsa tarayıcı sayfayı kaydırır; işaretçi imlecin altından kayar ve
 * tıklama kaybolur. Odağı kaydırmadan önce biz veriyoruz (Leaflet bir daha vermez).
 */
export default function KaydirmadanOdak() {
  const map = useMap()
  useEffect(() => {
    const kap = map.getContainer()
    const odakla = () => {
      if (document.activeElement !== kap && !kap.contains(document.activeElement)) kap.focus({ preventScroll: true })
    }
    kap.addEventListener('pointerdown', odakla, true)
    return () => kap.removeEventListener('pointerdown', odakla, true)
  }, [map])
  return null
}
