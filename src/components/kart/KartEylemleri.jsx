import { useRef, useState } from 'react'
import { METIN } from '../../sabitler.js'
import BildirimFormu from './BildirimFormu.jsx'
import HataFormu from './HataFormu.jsx'
import SesOlcumu from './SesOlcumu.jsx'

/**
 * Kartın altındaki eylemler: Bilgi ekle / düzelt, Hatalı bilgi bildir, Ortam sesini ölç, Bağlantıyı kopyala.
 * acik ('bildirim' | 'hata' | 'ses' | null) kartta tutulur: "Bilgi ekle" notu da formu açabilsin.
 * formHedefi: formu belirli bir kriterle açan eylem ("Bu bilgiyi biliyorum", "Farklı, düzelt"); form
 * kapanınca odak o düğmeye (formHedefi.donus) döner.
 * Ses bölümü kapanınca bileşen kaldırılır ve mikrofon akışı kapanır.
 */
export default function KartEylemleri({ mekan, girisler, acik, setAcik, formHedefi = null, setFormHedefi = () => {}, kayitliGurultu = null }) {
  const [mesaj, setMesaj] = useState('')
  const [kopyaAdres, setKopyaAdres] = useState(null) // pano kullanılamazsa elle kopyalamak için

  // Kartın paylaşılabilir bağlantısı (ihtiyaç seçimi olmadan, yalnızca mekân).
  const baglantiKopyala = async () => {
    const adres = `${window.location.origin}/mekan/${mekan.id}`
    setAcik(null)
    try {
      await navigator.clipboard.writeText(adres)
      setKopyaAdres(null)
      setMesaj(METIN.kart.baglantiKopyalandi)
    } catch {
      setKopyaAdres(adres)
      setMesaj(METIN.kart.baglantiElle)
    }
  }
  const dugmeler = { bildirim: useRef(null), hata: useRef(null), ses: useRef(null) }

  const ac = (hangisi) => {
    setMesaj('')
    setFormHedefi(null)
    setAcik(acik === hangisi ? null : hangisi)
  }
  // Form kapanınca odak onu açan düğmeye döner; sonuç canlı bölgede duyurulur.
  const kapat = (sonuc) => {
    const onceki = acik
    const donus = formHedefi?.donus
    setAcik(null)
    setFormHedefi(null)
    setMesaj(sonuc ?? '')
    requestAnimationFrame(() => (donus?.isConnected ? donus : dugmeler[onceki]?.current)?.focus())
  }

  const dugme = (hangisi, metin, sinif = 'dugme dugme-ikincil') => (
    <button
      ref={dugmeler[hangisi]}
      type="button"
      className={sinif}
      aria-expanded={acik === hangisi}
      aria-controls={`${hangisi}-bolumu`}
      onClick={() => ac(hangisi)}
    >
      {metin}
    </button>
  )

  return (
    <section aria-labelledby="kart-eylemler">
      <h3 id="kart-eylemler">{METIN.kart.eylemler}</h3>
      <div className="eylem-dugmeleri">
        {dugme('bildirim', METIN.kart.bilgiEkle, 'dugme')}
        {dugme('hata', METIN.kart.hataBildir)}
        {dugme('ses', METIN.kart.ses.olc)}
        <button type="button" className="dugme dugme-ikincil" onClick={baglantiKopyala}>
          {METIN.kart.baglantiKopyala}
        </button>
      </div>
      <p className="basari-mesaji" role="status">
        {mesaj}
      </p>
      {kopyaAdres && (
        <input className="kopya-adres" type="text" readOnly value={kopyaAdres} aria-label={METIN.kart.baglantiKopyala} onFocus={(e) => e.target.select()} />
      )}
      <div id="bildirim-bolumu">{acik === 'bildirim' && (
          <BildirimFormu
            key={formHedefi ? `${formHedefi.nesne_turu}:${formHedefi.nesne_id}:${formHedefi.alan}` : 'serbest'}
            mekan={mekan}
            girisler={girisler}
            kapat={kapat}
            onSecim={formHedefi}
          />
        )}</div>
      <div id="hata-bolumu">{acik === 'hata' && <HataFormu mekan={mekan} kapat={kapat} />}</div>
      <div id="ses-bolumu">{acik === 'ses' && <SesOlcumu kayitli={kayitliGurultu} />}</div>
    </section>
  )
}
