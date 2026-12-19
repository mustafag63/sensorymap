import { filtreAciklamasi, filtreIkonu, ihtiyacGruplari } from '../lib/ihtiyac.js'
import { METIN } from '../sabitler.js'
import Ikon from './Ikon.jsx'

const M = METIN.ihtiyac

// İhtiyaç seçimi: aç/kapa düğmeleri (aria-pressed). Filtreler, sırası, etiketleri ve grupları
// tanımlardan (dizin.tanim) gelir; kodda sabit liste yok. Seçili = dolu renk + dolu kutu; ✓ yok (K-1).
export default function IhtiyacSecici({ tanim, secili, degistir }) {
  const aciklamalar = tanim?.filtreler.map((f) => [f, filtreAciklamasi(f)]).filter(([, a]) => a) ?? []
  return (
    <section className="ihtiyac-secici" aria-labelledby="ihtiyac-baslik">
      <h1 id="ihtiyac-baslik">{M.baslik}</h1>
      <p className="ihtiyac-giris">{M.giris}</p>
      {tanim &&
        ihtiyacGruplari(tanim.filtreler, tanim).map(({ grup, filtreler }) => (
          <fieldset key={grup} className="ihtiyac-grubu">
            <legend>{M.gruplar[grup]}</legend>
            <ul className="ihtiyaclar">
              {filtreler.map((f) => (
                <li key={f.anahtar}>
                  <button
                    type="button"
                    id={`ihtiyac-${f.anahtar}`}
                    className="ihtiyac"
                    aria-pressed={secili.includes(f.anahtar)}
                    onClick={() => degistir(f.anahtar)}
                  >
                    <Ikon ad={filtreIkonu(f, grup)} boyut={22} />
                    <span className="ihtiyac-etiket">{f.etiket}</span>
                    <span className="ihtiyac-kutu" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </fieldset>
        ))}
      {aciklamalar.length > 0 && (
        <details className="ihtiyac-anlamlari">
          <summary>{M.anlamlari}</summary>
          <dl>
            {aciklamalar.map(([f, a]) => (
              <div key={f.anahtar}>
                <dt>{f.etiket}</dt>
                <dd>{a}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}
    </section>
  )
}
