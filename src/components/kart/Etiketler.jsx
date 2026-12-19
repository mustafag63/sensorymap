import { useState } from 'react'
import { etiketSec } from '../../lib/veri.js'
import { etiketYamasi } from '../../lib/topluluk.js'
import { useTopluluk } from '../../lib/toplulukBaglami.js'
import { useVeri } from '../../lib/veriBaglami.js'
import { METIN } from '../../sabitler.js'
import { KatkiMesaji } from './SatirKatkisi.jsx'

const E = METIN.topluluk.etiketler

/** "Son 7 günde: Asansör çalışmıyordu (2)". Etiket yoksa çizilmez. */
export function SonEtiketler({ nesne_turu, nesne_id }) {
  const { dizin } = useVeri()
  const liste = dizin.etiketTanimlari
    .filter((t) => t.aktif)
    .map((t) => ({ ad: t.etiket, kisi: dizin.etiketSayilari(nesne_turu, nesne_id).find((x) => x.etiket === t.anahtar)?.kisi ?? 0 }))
    .filter((x) => x.kisi > 0)
  if (liste.length === 0) return null
  return <p className="son-etiketler">{E.son(liste.map((x) => `${x.ad} (${x.kisi})`).join(', '))}</p>
}

/** "Bir şey mi fark ettin?": hazır etiketler. Girişle ilgili etikette, birden çok giriş varsa hangisi olduğu sorulur. */
export default function Etiketler({ mekan, girisler }) {
  const { dizin } = useVeri()
  const { calistir } = useTopluluk()
  const [sorulan, setSorulan] = useState(null) // girişi seçilecek etiket
  if (!dizin.toplulukAcik) return null
  const gorunen = dizin.etiketTanimlari.filter(
    (t) => t.aktif && (t.nesne === 'giris' ? girisler.length > 0 : !(mekan.kat === 0 && t.itiraz?.alan === 'asansor_calisiyor')),
  )
  if (gorunen.length === 0) return null

  const secili = (t, nesne_id) => dizin.etiketSayilari(t.nesne, nesne_id).some((x) => x.etiket === t.anahtar && x.benim)
  const degistir = (t, nesne_id) => {
    const istek = { etiket: t.anahtar, nesne_turu: t.nesne, nesne_id, mekan_id: mekan.id, secili: !secili(t, nesne_id) }
    calistir('etiket', { yama: etiketYamasi(istek), gonder: () => etiketSec(istek), metin: istek.secili ? E.eklendi(t.etiket) : E.kaldirildi(t.etiket) })
  }
  const soruluyor = gorunen.find((t) => t.anahtar === sorulan)

  return (
    <section className="detay-bolum etiketler" aria-labelledby="etiket-baslik">
      <h2 id="etiket-baslik">{E.baslik}</h2>
      <p className="ipucu">{E.aciklama}</p>
      <div className="secenekler" role="group" aria-labelledby="etiket-baslik">
        {gorunen.map((t) => {
          const girisSor = t.nesne === 'giris' && girisler.length > 1
          const hedefler = t.nesne === 'giris' ? girisler.map((g) => g.id) : [mekan.id]
          return (
            <button
              key={t.anahtar}
              type="button"
              className="secenek"
              aria-pressed={hedefler.some((id) => secili(t, id))}
              aria-expanded={girisSor ? sorulan === t.anahtar : undefined}
              onClick={() => (girisSor ? setSorulan(sorulan === t.anahtar ? null : t.anahtar) : degistir(t, hedefler[0]))}
            >
              {t.etiket}
            </button>
          )
        })}
      </div>
      {soruluyor && (
        <div className="hangi-giris" role="group" aria-label={`${soruluyor.etiket}: ${E.hangiGiris}`}>
          <span>{E.hangiGiris}</span>
          <span className="secenekler">
            {girisler.map((g) => (
              <button key={g.id} type="button" className="secenek" aria-pressed={secili(soruluyor, g.id)} onClick={() => degistir(soruluyor, g.id)}>
                {g.ad}
              </button>
            ))}
          </span>
        </div>
      )}
      <KatkiMesaji satir="etiket" />
      <SonEtiketler nesne_turu="mekan" nesne_id={mekan.id} />
    </section>
  )
}
