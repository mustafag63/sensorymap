import { useRef, useState } from 'react'
import { METIN } from '../../sabitler.js'
import BekleyenDogrulamalar from './BekleyenDogrulamalar.jsx'
import BildirimFormu from './BildirimFormu.jsx'
import HataFormu from './HataFormu.jsx'

const K = METIN.katki

/**
 * Sayfanın sonundaki katkı eylemleri (K-3): bilgisi eksik ihtiyaçlar için "Bu bilgiyi biliyorum",
 * doğrulanmayı bekleyen bilgiler (katlı değil), bilgi ekle / düzelt, hatalı bilgi bildir, bağlantıyı kopyala.
 * form: null | 'bildirim' | 'hata'. formHedefi: formu belirli bir kriterle açar; form kapanınca odak
 * açan düğmeye (formHedefi.donus) döner.
 */
export default function Katkilar({ mekan, girisler, dizin, eksikIhtiyaclar, biliyorum, form, setForm, formHedefi, setFormHedefi }) {
  const [mesaj, setMesaj] = useState('')
  const [kopyaAdres, setKopyaAdres] = useState(null) // pano kullanılamazsa elle kopyalamak için
  const dugmeler = { bildirim: useRef(null), hata: useRef(null) }

  // Paylaşılabilir bağlantı: ihtiyaç seçimi olmadan, yalnızca mekân.
  const baglantiKopyala = async () => {
    const adres = `${window.location.origin}/mekan/${mekan.id}`
    setForm(null)
    try {
      await navigator.clipboard.writeText(adres)
      setKopyaAdres(null)
      setMesaj(METIN.kart.baglantiKopyalandi)
    } catch {
      setKopyaAdres(adres)
      setMesaj(METIN.kart.baglantiElle)
    }
  }
  const ac = (hangisi) => {
    setMesaj('')
    setFormHedefi(null)
    setForm(form === hangisi ? null : hangisi)
  }
  const kapat = (sonuc) => {
    const acan = formHedefi?.donus
    const yedek = dugmeler[form]
    setForm(null)
    setFormHedefi(null)
    setMesaj(sonuc ?? '')
    requestAnimationFrame(() => (acan?.isConnected ? acan : yedek?.current)?.focus())
  }
  const dugme = (hangisi, metin) => (
    <button ref={dugmeler[hangisi]} type="button" className="dugme dugme-ikincil" aria-expanded={form === hangisi} aria-controls="katki-formu-alani" onClick={() => ac(hangisi)}>
      {metin}
    </button>
  )

  return (
    <section className="detay-bolum katkilar" aria-labelledby="detay-katki">
      <h2 id="detay-katki">{K.baslik}</h2>
      {eksikIhtiyaclar.length > 0 && (
        <ul className="eksik-ihtiyaclar" aria-label={K.eksikler}>
          {eksikIhtiyaclar.map((f) => (
            <li key={f.anahtar} data-ihtiyac={f.anahtar}>
              <span>{f.etiket}</span>
              <button type="button" className="dugme dugme-ikincil dugme-kucuk biliyorum" onClick={(e) => biliyorum(f, e.currentTarget)}>
                <span>
                  {K.biliyorum}
                  <span className="visually-hidden">: {f.etiket}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <BekleyenDogrulamalar
        mekan={mekan}
        girisler={girisler}
        dizin={dizin}
        duzelt={(hedef) => {
          setFormHedefi(hedef)
          setForm('bildirim')
        }}
      />
      <div className="eylem-dugmeleri">
        {dugme('bildirim', METIN.kart.bilgiEkleDuzelt)}
        {dugme('hata', METIN.kart.hataBildir)}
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
      <div id="katki-formu-alani">
        {form === 'bildirim' && (
          <BildirimFormu
            key={formHedefi ? `${formHedefi.nesne_turu}:${formHedefi.nesne_id}:${formHedefi.alan}` : 'serbest'}
            mekan={mekan}
            girisler={girisler}
            kapat={kapat}
            onSecim={formHedefi}
          />
        )}
        {form === 'hata' && <HataFormu mekan={mekan} kapat={kapat} />}
      </div>
    </section>
  )
}
