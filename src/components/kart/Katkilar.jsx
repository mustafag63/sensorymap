import { useRef, useState } from 'react'
import { METIN } from '../../sabitler.js'
import HataFormu from './HataFormu.jsx'

/** Sayfanın en altı: bağlantıyı kopyala ve küçük "Hatalı bilgi bildir" bağlantısı (tek serbest metin; yalnız ekip okur). */
export default function Katkilar({ mekan }) {
  const [form, setForm] = useState(false)
  const [mesaj, setMesaj] = useState('')
  const [kopyaAdres, setKopyaAdres] = useState(null) // pano kullanılamazsa elle kopyalamak için
  const hataDugmesi = useRef(null)

  // Paylaşılabilir bağlantı: ihtiyaç seçimi olmadan, yalnızca mekân.
  const baglantiKopyala = async () => {
    const adres = `${window.location.origin}/mekan/${mekan.id}`
    try {
      await navigator.clipboard.writeText(adres)
      setKopyaAdres(null)
      setMesaj(METIN.kart.baglantiKopyalandi)
    } catch {
      setKopyaAdres(adres)
      setMesaj(METIN.kart.baglantiElle)
    }
  }
  const kapat = (sonuc) => {
    setForm(false)
    setMesaj(sonuc ?? '')
    requestAnimationFrame(() => hataDugmesi.current?.focus())
  }

  return (
    <footer className="detay-bolum sayfa-sonu">
      <div className="eylem-dugmeleri">
        <button type="button" className="metin-dugmesi" onClick={baglantiKopyala}>
          {METIN.kart.baglantiKopyala}
        </button>
        <button
          ref={hataDugmesi}
          type="button"
          className="metin-dugmesi hata-bildir"
          aria-expanded={form}
          aria-controls="hata-formu-alani"
          onClick={() => {
            setMesaj('')
            setForm(!form)
          }}
        >
          {METIN.kart.hataBildir}
        </button>
      </div>
      <p className="basari-mesaji" role="status">
        {mesaj}
      </p>
      {kopyaAdres && (
        <input className="kopya-adres" type="text" readOnly value={kopyaAdres} aria-label={METIN.kart.baglantiKopyala} onFocus={(e) => e.target.select()} />
      )}
      <div id="hata-formu-alani">{form && <HataFormu mekan={mekan} kapat={kapat} />}</div>
    </footer>
  )
}
