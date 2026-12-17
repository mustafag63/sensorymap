import { dogrulanmisBilgiVar } from '../../lib/kartOzeti.js'
import { ihtiyacOzeti } from '../../lib/ihtiyac.js'
import { METIN } from '../../sabitler.js'
import IhtiyacOzeti from '../IhtiyacOzeti.jsx'
import OlguSatirlari from '../OlguSatirlari.jsx'

const O = METIN.kart.ozet

/**
 * Kartın üst özeti.
 *  - İhtiyaç seçiliyse: uygunluk plakası (durum eslesme.js'ten), farkı anlatan cümle, ihtiyaç satırları;
 *    eksik olanların yanında "Bu bilgiyi biliyorum" (biliyorum(filtre)).
 *
 *  - Seçili değilse: olgu + güvenilirlik satırları (K-1: "Uygun" sözcüğü yok); hiç doğrulanmış bilgi
 *    yoksa üstte kısa not ve "Bilgi ekle".
 * eslesme: seçili ihtiyaç varsa mekanEslesmesi() sonucu, yoksa null.
 */
export default function KartOzeti({ mekan, dizin, eslesme, bilgiEkle, biliyorum }) {
  if (eslesme) {
    return (
      <section className="kart-ozet" aria-label={O.satirlar}>
        <IhtiyacOzeti sonuc={eslesme.sonuc} ozet={ihtiyacOzeti(eslesme.detay)} kart biliyorum={biliyorum} />
      </section>
    )
  }
  return (
    <section className="kart-ozet" aria-label={O.satirlar}>
      {!dogrulanmisBilgiVar(mekan, dizin) && (
        <div className="liste-notu">
          <p>{O.dogrulanmisYok}</p>
          <button type="button" className="dugme" onClick={bilgiEkle}>
            {O.bilgiEkle}
          </button>
        </div>
      )}
      {/* Giriş ayrıntısı (kapı, eşik, yol tarifi) "Gitmeden önce" bölümünde. */}
      <OlguSatirlari mekan={mekan} dizin={dizin} />
    </section>
  )
}
