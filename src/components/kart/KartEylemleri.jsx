import { useRef, useState } from 'react'
import { METIN } from '../../sabitler.js'
import BildirimFormu from './BildirimFormu.jsx'
import HataFormu from './HataFormu.jsx'
import SesOlcumu from './SesOlcumu.jsx'

/**
 * Kartın altındaki üç eylem: Bilgi ekle / düzelt, Hatalı bilgi bildir, Ortam sesini ölç.
 * acik ('bildirim' | 'hata' | 'ses' | null) kartta tutulur: "Bilgi ekle" notu da formu açabilsin.
 * Ses bölümü kapanınca bileşen kaldırılır ve mikrofon akışı kapanır.
 */
export default function KartEylemleri({ mekan, girisler, acik, setAcik }) {
  const [mesaj, setMesaj] = useState('')
  const dugmeler = { bildirim: useRef(null), hata: useRef(null), ses: useRef(null) }

  const ac = (hangisi) => {
    setMesaj('')
    setAcik(acik === hangisi ? null : hangisi)
  }
  // Form kapanınca odak onu açan düğmeye döner; sonuç canlı bölgede duyurulur.
  const kapat = (sonuc) => {
    const onceki = acik
    setAcik(null)
    setMesaj(sonuc ?? '')
    requestAnimationFrame(() => dugmeler[onceki]?.current?.focus())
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
      </div>
      <p className="basari-mesaji" role="status">
        {mesaj}
      </p>
      <div id="bildirim-bolumu">{acik === 'bildirim' && <BildirimFormu mekan={mekan} girisler={girisler} kapat={kapat} />}</div>
      <div id="hata-bolumu">{acik === 'hata' && <HataFormu mekan={mekan} kapat={kapat} />}</div>
      <div id="ses-bolumu">{acik === 'ses' && <SesOlcumu />}</div>
    </section>
  )
}
