import { simdiki } from '../../lib/topluluk.js'
import { useAnlikOy } from '../../lib/useAnlikOy.js'
import { useVeri } from '../../lib/veriBaglami.js'
import { METIN } from '../../sabitler.js'
import { KatkiMesaji } from './SatirKatkisi.jsx'

const A = METIN.topluluk.suAn

/** "Şimdi: Gürültülü (son 2 saatte 3 kişi)". Kayıtlı bilgiden ayrı satır; oy yoksa çizilmez. */
export function Simdi({ mekanId, tur }) {
  const { dizin } = useVeri()
  const s = dizin.toplulukAcik && simdiki(mekanId, tur, dizin)
  return s ? <p className="simdi-satiri">{A.simdi(A.turler[tur].degerler[s.deger], s.kisi)}</p> : null
}

/** "Şu an nasıl?": gürültü ve kalabalık için anlık oy. Kayıtlı bilgiyi ve eşleşmeyi değiştirmez. */
export default function SuAn({ mekanId }) {
  const { dizin } = useVeri()
  const oyla = useAnlikOy(mekanId)
  return (
    <section className="su-an" aria-labelledby="su-an-baslik">
      <h3 id="su-an-baslik">{A.baslik}</h3>
      <p className="ipucu">{A.aciklama}</p>
      {Object.entries(A.turler).map(([tur, { ad, degerler }]) => (
        <div key={tur} className="su-an-satiri" role="group" aria-label={`${A.baslik} ${ad}`}>
          <span className="su-an-ad">{ad}</span>
          <span className="secenekler">
            {Object.entries(degerler).map(([deger, etiket]) => {
              const secili = dizin.anlikOylar(mekanId, tur).some((x) => x.benim && x.deger === deger)
              return (
                <button key={deger} type="button" className="secenek" aria-pressed={secili} onClick={() => !secili && oyla(tur, deger)}>
                  {etiket}
                </button>
              )
            })}
          </span>
          {tur === 'kalabalik' && <Simdi mekanId={mekanId} tur={tur} />}
        </div>
      ))}
      <KatkiMesaji satir="suan" />
    </section>
  )
}
