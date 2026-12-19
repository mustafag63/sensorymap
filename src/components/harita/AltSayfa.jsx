import { useEffect, useRef } from 'react'
import { Link, useLocation, useNavigationType } from 'react-router'
import { binaGecisi } from '../../lib/kartGecisi.js'
import { METIN } from '../../sabitler.js'
import Ikon from '../Ikon.jsx'
import SonucSatiri from '../SonucSatiri.jsx'

/**
 * Haritada seçilen binanın mekânları (mobilde ekranın, geniş ekranda haritanın altında).
 * Modal değildir: harita kullanılmaya devam eder. Açılınca odak başlığa gelir, Esc ya da "Kapat" kapatır
 * ve odak işaretçiye döner (kapat). Geri tuşuyla dönüldüğünde odak çalınmaz (KaydirmaYonetimi verir).
 */
export default function AltSayfa({ bina, mekanlar, dizin, sonuclar, seciliMekan, kapat, yakinlas }) {
  const baslikRef = useRef(null)
  const location = useLocation()
  const tur = useNavigationType()
  const secim = `${bina.id}/${seciliMekan ?? ''}`
  const odaklanan = useRef(tur === 'POP' ? secim : null)
  useEffect(() => {
    if (odaklanan.current === secim) return
    odaklanan.current = secim
    baslikRef.current?.focus({ preventScroll: true })
  }, [secim])

  // İşaretçisine basılan mekân en üstte; sonra en iyi sonuç, kat ve ad sırası.
  const sira = (m) => ['uygun', 'eksik', 'uygun_degil'].indexOf(sonuclar.get(m.id)?.sonuc)
  const sirali = [...mekanlar].sort(
    (a, b) => (b.id === seciliMekan) - (a.id === seciliMekan) || sira(a) - sira(b) || a.kat - b.kat || a.ad.localeCompare(b.ad, 'tr'),
  )

  return (
    <section
      className="alt-sayfa"
      role="dialog"
      aria-labelledby="alt-sayfa-baslik"
      onKeyDown={(e) => {
        if (e.key === 'Escape') kapat()
      }}
    >
      <div className="alt-sayfa-ust">
        <div>
          <h2 id="alt-sayfa-baslik" ref={baslikRef} tabIndex={-1}>
            {bina.ad}
          </h2>
          <p className="ipucu">{METIN.harita.mekanSayisi(mekanlar.length)}</p>
        </div>
        <button type="button" className="dugme dugme-ikincil" onClick={kapat}>
          <Ikon ad="kapat" boyut={20} /> {METIN.kart.kapat}
        </button>
      </div>
      {sirali.length > 0 && (
        <ul className="sonuc-ogeleri">
          {sirali.map((m) => (
            <SonucSatiri key={m.id} mekan={m} dizin={dizin} {...sonuclar.get(m.id)} secili={m.id === seciliMekan} />
          ))}
        </ul>
      )}
      <div className="alt-sayfa-eylemler">
        <Link className="dugme dugme-ikincil" {...binaGecisi(bina.id, location)}>
          {METIN.bina.bag}
        </Link>
        {yakinlas && (
          <button type="button" className="dugme dugme-ikincil" onClick={yakinlas}>
            {METIN.harita.binayaYakinlas}
          </button>
        )}
      </div>
    </section>
  )
}
