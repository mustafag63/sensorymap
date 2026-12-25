import { useEffect, useRef, useState } from 'react'
import { anlikOzet, gecenDakika } from '../../lib/topluluk.js'
import { useAnlikOy } from '../../lib/useAnlikOy.js'
import { useSaat } from '../../lib/useSaat.js'
import { useVeri } from '../../lib/veriBaglami.js'
import { METIN, tamTarih } from '../../sabitler.js'
import { KatkiMesaji } from './SatirKatkisi.jsx'

const A = METIN.topluluk.suAn
// Sayfa açıkken başkalarının cevapları da görünsün.
const YENILEME_MS = 60000

/** "Şimdi: Gürültülü · son 2 saatte 3 kişi · 5 dk önce (25 Aralık 2026, 14:32)". Kayıtlı bilgiden ayrı satır; oy yoksa çizilmez. */
export function Simdi({ mekanId, tur, ozet = true, ayrinti = false }) {
  const { dizin } = useVeri()
  const simdi = useSaat()
  if (!dizin.toplulukAcik) return null
  const s = anlikOzet(mekanId, tur, dizin)
  if (!s) return ayrinti ? <p className="simdi-satiri simdi-bos">{A.henuzYok}</p> : null
  const { degerler } = A.turler[tur]
  return (
    <>
      {ozet && <p className="simdi-satiri">{A.simdi(degerler[s.deger], s.kisi, A.neZaman(gecenDakika(s.son, simdi), tamTarih(s.son)))}</p>}
      {ayrinti && s.dagilim.length > 1 && (
        <p className="simdi-dagilim ipucu">{A.dagilim(s.toplam, s.dagilim.map((x) => `${degerler[x.deger]} ${x.kisi}`).join(' · '))}</p>
      )}
    </>
  )
}

/**
 * "Şu an nasıl?": gürültü ve kalabalık için anlık oy. Kayıtlı bilgiyi ve eşleşmeyi değiştirmez.
 * Dokununca hemen seçili görünür ve gönderilir; gönderim sürerken başka seçeneğe dokunulursa
 * en son seçim sırayla gönderilir (ara seçimler atlanır).
 */
export default function SuAn({ mekanId }) {
  const { dizin, yenile } = useVeri()
  const oyla = useAnlikOy(mekanId)
  const istenen = useRef({}) // tur → gönderilmeyi bekleyen son seçim
  const [bekleyen, setBekleyen] = useState({})

  useEffect(() => {
    const t = setInterval(() => document.visibilityState === 'visible' && yenile(), YENILEME_MS)
    return () => clearInterval(t)
  }, [yenile])

  const sec = async (tur, deger) => {
    const yolda = tur in istenen.current
    istenen.current[tur] = deger
    setBekleyen((b) => ({ ...b, [tur]: deger }))
    if (yolda) return
    let gonderilen = null
    while (istenen.current[tur] !== gonderilen) {
      gonderilen = istenen.current[tur]
      if ((await oyla(tur, gonderilen, 'elle', `suan|${tur}`)) === null) break
    }
    delete istenen.current[tur]
    setBekleyen((b) => {
      const { [tur]: gitti, ...kalan } = b
      return gitti === undefined ? b : kalan
    })
  }

  return (
    <section className="su-an" aria-labelledby="su-an-baslik">
      <h3 id="su-an-baslik">{A.baslik}</h3>
      <p className="ipucu">{A.aciklama}</p>
      {Object.entries(A.turler).map(([tur, { ad, degerler }]) => {
        const benim = dizin.anlikOylar(mekanId, tur).find((x) => x.benim)?.deger
        const seciliDeger = bekleyen[tur] ?? benim
        return (
          <div key={tur} className="su-an-satiri" role="group" aria-label={`${A.baslik} ${ad}`}>
            <span className="su-an-ad">{ad}</span>
            <span className="secenekler">
              {Object.entries(degerler).map(([deger, etiket]) => {
                const secili = seciliDeger === deger
                return (
                  <button key={deger} type="button" className="secenek" aria-pressed={secili} onClick={() => !secili && sec(tur, deger)}>
                    {etiket}
                  </button>
                )
              })}
            </span>
            <Simdi mekanId={mekanId} tur={tur} ayrinti />
            <KatkiMesaji satir={`suan|${tur}`} />
          </div>
        )
      })}
    </section>
  )
}
