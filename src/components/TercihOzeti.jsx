import { useState } from 'react'
import { METIN } from '../sabitler.js'

const O = METIN.ozet

/** Seçimi paylaşma: adres çubuğu seçimi taşımadığı için bağlantı yalnızca istenince üretilir. */
export function BaglantiKopyala({ filtreler }) {
  const [mesaj, setMesaj] = useState('')
  if (filtreler.length === 0) return null
  const kopyala = async () => {
    const adres = `${window.location.origin}/?f=${filtreler.join(',')}`
    try {
      await navigator.clipboard.writeText(adres)
      setMesaj(O.kopyalandi)
    } catch {
      setMesaj(adres) // pano kapalı: bağlantı elle kopyalanabilsin
    }
  }
  return (
    <p className="baglanti-kopyala">
      <button type="button" className="metin-dugmesi" onClick={kopyala}>
        {O.kopyala}
      </button>{' '}
      <span role="status">{mesaj}</span>
    </p>
  )
}

/**
 * Ana sayfanın üstündeki tek satır: "Senin için: Sessiz · Asansör · Ders çalışmak [Değiştir]".
 * Paylaşılan bağlantıda saklı seçim varsa değiştirilmez; "Kendi seçimime dön" gösterilir.
 */
export default function TercihOzeti({ adlar, baglanti, tercihVar, acik, acKapat, sihirbaziAc, kendineDon }) {
  const gecildi = !tercihVar && !baglanti
  return (
    <div className="tercih-ozeti">
      <div>
        <h1 id="ozet-baslik" tabIndex={-1}>
          {baglanti ? O.baglanti : gecildi || adlar.length === 0 ? O.hepsi : O.seninIcin}
        </h1>{' '}
        <span>{adlar.join(' · ')}</span>
      </div>
      {gecildi ? (
        <button type="button" className="dugme dugme-ikincil" onClick={sihirbaziAc}>
          {O.sec}
        </button>
      ) : baglanti && tercihVar ? (
        <button type="button" className="dugme dugme-ikincil" onClick={kendineDon}>
          {O.kendineDon}
        </button>
      ) : (
        <button type="button" id="tercih-degistir" className="dugme dugme-ikincil" aria-expanded={acik} aria-controls="tercih-secimi" onClick={acKapat}>
          {acik ? O.tamam : O.degistir}
        </button>
      )}
    </div>
  )
}
