import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router'

// Geçmişteki her kayıt için kaydırma konumu ve son odaklanan öğe (yalnızca bu sekmede, bellekte).
const konumlar = new Map()
const odaklar = new Map()

// Sayfa yeniden çizilince aynı öğeyi bulabilecek seçici (bağlantının adresi ya da kimliği).
function secici(oge) {
  const o = oge?.closest?.('#icerik a[href], #icerik button[id], #icerik input[id]')
  if (!o) return null
  return o.tagName === 'A' ? `#icerik a[href=${JSON.stringify(o.getAttribute('href'))}]` : `#${CSS.escape(o.id)}`
}

const icerik = () => document.getElementById('icerik')

/**
 * Sayfa değişince kaydırma ve odak:
 *  - Yeni sayfa en üstten açılır, odak içeriğe geçer.
 *  - Geri / ileri: önceki kaydırma konumu ve odak (ör. açılan sonuç satırı) geri gelir.
 *  - Aynı sayfada adres değişirse (ihtiyaç seçmek, arama) hiçbir şey kaymaz.
 */
export default function KaydirmaYonetimi() {
  const { key, pathname } = useLocation()
  const tur = useNavigationType()
  const simdi = useRef({ key, pathname })

  useEffect(() => {
    const kaydir = () => konumlar.set(simdi.current.key, window.scrollY)
    const odak = (e) => {
      const s = secici(e.target)
      if (s) odaklar.set(simdi.current.key, s)
    }
    // Yenilemede tarayıcının kendi davranışı geçerli kalsın.
    const ayril = () => (window.history.scrollRestoration = 'auto')
    window.history.scrollRestoration = 'manual'
    window.addEventListener('scroll', kaydir, { passive: true })
    document.addEventListener('focusin', odak)
    document.addEventListener('click', odak, true) // Safari tıklanan bağlantıya odak vermez
    window.addEventListener('pagehide', ayril)
    return () => {
      window.removeEventListener('scroll', kaydir)
      document.removeEventListener('focusin', odak)
      document.removeEventListener('click', odak, true)
      window.removeEventListener('pagehide', ayril)
    }
  }, [])

  useLayoutEffect(() => {
    const onceki = simdi.current
    if (onceki.key === key) return
    simdi.current = { key, pathname }
    if (tur === 'POP') {
      window.scrollTo(0, konumlar.get(key) ?? 0)
      const s = odaklar.get(key)
      ;((s && document.querySelector(s)) || icerik())?.focus({ preventScroll: true })
    } else if (onceki.pathname === pathname) {
      konumlar.set(key, window.scrollY)
      odaklar.set(key, odaklar.get(onceki.key))
    } else {
      window.scrollTo(0, 0)
      icerik()?.focus({ preventScroll: true })
    }
  }, [key, pathname, tur])

  return null
}
