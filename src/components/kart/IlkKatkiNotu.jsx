import { useState } from 'react'
import { useTopluluk } from '../../lib/toplulukBaglami.js'
import { useVeri } from '../../lib/veriBaglami.js'
import { METIN } from '../../sabitler.js'

const ANAHTAR = 'sensorymap.katkiNotu'
const T = METIN.topluluk

function gorulduMu() {
  try {
    return localStorage.getItem(ANAHTAR) === '1'
  } catch {
    return false
  }
}

function gorulduYaz() {
  try {
    localStorage.setItem(ANAHTAR, '1')
  } catch {
    // depolama kapalı: not bir sonraki sayfada yeniden görünür
  }
}

/** İlk katkıdan önce bir kez görünen tek satır; kapatılınca ya da ilk katkıdan sonra bir daha çıkmaz. */
export default function IlkKatkiNotu() {
  const { dizin } = useVeri()
  const { katkiYapildi } = useTopluluk()
  const [gizli, setGizli] = useState(gorulduMu)
  if (katkiYapildi && !gizli) {
    gorulduYaz()
    setGizli(true)
  }
  if (gizli || !dizin.toplulukAcik) return null
  return (
    <p className="ilk-katki-notu">
      <span>{T.ilkNot}</span>
      <button
        type="button"
        className="metin-dugmesi"
        onClick={() => {
          gorulduYaz()
          setGizli(true)
          document.querySelector('h1')?.focus()
        }}
      >
        {T.notuKapat}
      </button>
    </p>
  )
}
