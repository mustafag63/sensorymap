import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { tercihSil, useTercih } from '../lib/tercih.js'
import { METIN } from '../sabitler.js'

/**
 * "Tercihlerimi bu cihazdan sil" (altbilgi ve Hakkında). Adresteki ?f= de kaldırılır. Ana sayfadaysak
 * karşılama yeniden açıldığı için odak oraya gider. Silinecek seçim yoksa çizilmez.
 */
export default function TercihSil() {
  const { tercih } = useTercih()
  const [silindi, setSilindi] = useState(false)
  const { pathname, search, state } = useLocation()
  const navigate = useNavigate()
  if (!tercih && !silindi) return null
  const sil = () => {
    tercihSil()
    setSilindi(true)
    const p = new URLSearchParams(search)
    if (p.has('f')) {
      p.delete('f')
      navigate({ pathname, search: p.toString() }, { replace: true, state })
    }
    if (pathname === '/') requestAnimationFrame(() => document.getElementById('sihirbaz-baslik')?.focus())
  }
  return (
    <>
      {tercih && (
        <button type="button" className="metin-dugmesi" onClick={sil}>
          {METIN.ozet.sil}
        </button>
      )}
      <span role="status">{silindi && !tercih ? METIN.ozet.silindi : ''}</span>
    </>
  )
}
