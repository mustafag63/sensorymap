import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { geriGidilebilir } from '../lib/kartGecisi.js'
import { useSayfaBasligi } from '../lib/useSayfaBasligi.js'
import { METIN } from '../sabitler.js'
import Ikon from './Ikon.jsx'

/**
 * Mekân kartı ve bina panelinin ortak kabuğu (adresli panel: /mekan/:id, /bina/:id).
 *  - Doğrudan bağlantıyla açılabilir; sayfa başlığı panelin adıdır (WCAG 2.4.2).
 *  - Açılınca odak başlığa taşınır; Esc, "Kapat" ya da tarayıcının geri tuşu paneli kapatır.
 *  - Kapanınca odak paneli açan öğeye, o yoksa yedek öğeye (yedekSecici), o da yoksa içeriğe döner.
 *  - "Kapat" kendi satırında ve panelin içinde yapışkan: yazı ne kadar büyük olursa olsun erişilebilir (K-2).
 * anahtar: panelin kimliği (değişince odak yeniden başlığa gelir). baslik: başlık içeriği (düğüm);
 * baslikMetni: sayfa başlığı; hazir: veri geldi mi (doğrudan açılışta başlık ancak o zaman çizilir).
 */
export default function PanelKabugu({ anahtar, baslik, baslikMetni, hazir, yedekSecici, sinif = '', children }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { search } = location
  const baslikRef = useRef(null)
  const [acan] = useState(() => document.activeElement)

  // Listeden açıldıysa geri git (geri tuşu paneli yeniden açmasın); değilse liste panelin yerine geçer.
  const kapat = () => (geriGidilebilir(location) ? navigate(-1) : navigate({ pathname: '/', search }, { replace: true }))
  const kapatRef = useRef(kapat)
  useEffect(() => {
    kapatRef.current = kapat
  })

  useEffect(() => {
    baslikRef.current?.focus()
  }, [anahtar, hazir])

  useEffect(() => {
    const tus = (e) => {
      if (e.key === 'Escape') kapatRef.current()
    }
    document.addEventListener('keydown', tus)
    return () => document.removeEventListener('keydown', tus)
  }, [])

  // Panel açıkken açan öğe yeniden çizilmiş olabilir (ör. doğrulamadan sonra mekân başka sonuç
  // grubuna geçti); o zaman yedek öğeye, o da yoksa içeriğe dönülür.
  const yedekRef = useRef(yedekSecici)
  useEffect(() => {
    yedekRef.current = yedekSecici
  }, [yedekSecici])
  useEffect(
    () => () => {
      const yedek = yedekRef.current ? document.querySelector(yedekRef.current) : null
      const hedef = acan?.isConnected && acan !== document.body ? acan : yedek
      ;(hedef ?? document.getElementById('icerik'))?.focus()
    },
    [acan],
  )

  useSayfaBasligi(baslikMetni)

  return (
    <aside className={`mekan-karti ${sinif}`.trim()} aria-labelledby="kart-baslik">
      <div className="kart-ust">
        <button type="button" className="dugme dugme-ikincil kapat-dugmesi" onClick={kapat}>
          <Ikon ad="kapat" boyut={20} /> {METIN.kart.kapat}
        </button>
      </div>
      <h2 id="kart-baslik" className="kart-baslik" ref={baslikRef} tabIndex={-1}>
        {baslik}
      </h2>
      {children}
    </aside>
  )
}
