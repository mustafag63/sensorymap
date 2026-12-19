import { AMACLAR } from '../lib/amaclar.js'
import { filtreAciklamasi, filtreIkonu, ihtiyacGruplari } from '../lib/ihtiyac.js'
import { METIN } from '../sabitler.js'
import SecimDugmesi from './SecimDugmesi.jsx'

const M = METIN.ihtiyac

/** "Ne yapacaksın?" düğmeleri (tek seçim). */
export function AmacDugmeleri({ secili, sec }) {
  return (
    <ul className="ihtiyaclar">
      {AMACLAR.map((a) => (
        <li key={a.anahtar}>
          <SecimDugmesi id={`amac-${a.anahtar}`} secili={secili === a.anahtar} ikon={a.ikon} onClick={() => sec(a.anahtar)}>
            {METIN.amac.adlar[a.anahtar]}
          </SecimDugmesi>
        </li>
      ))}
    </ul>
  )
}

/** Filtre düğmeleri. children: listenin sonuna eklenen düğme (ör. "Fark etmez"). */
export function FiltreDugmeleri({ filtreler, grup, secili, degistir, children }) {
  return (
    <ul className="ihtiyaclar">
      {filtreler.map((f) => (
        <li key={f.anahtar}>
          <SecimDugmesi id={`ihtiyac-${f.anahtar}`} secili={secili.includes(f.anahtar)} ikon={filtreIkonu(f, grup)} onClick={() => degistir(f.anahtar)}>
            {f.etiket}
          </SecimDugmesi>
        </li>
      ))}
      {children && <li>{children}</li>}
    </ul>
  )
}

export function Anlamlar({ filtreler }) {
  const aciklamalar = filtreler.map((f) => [f, filtreAciklamasi(f)]).filter(([, a]) => a)
  if (aciklamalar.length === 0) return null
  return (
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
  )
}

// "Değiştir" ile açılan seçim: amaç ve ihtiyaçlar tek ekranda, her dokunuş hemen uygulanır. Filtreler,
// sırası, etiketleri ve grupları tanımlardan (dizin.tanim) gelir; kodda sabit liste yok.
export default function IhtiyacSecici({ id, tanim, secili, degistir, amac, amacSec }) {
  return (
    <section id={id} className="ihtiyac-secici" aria-label={M.duzenle}>
      <fieldset className="ihtiyac-grubu">
        <legend>{METIN.amac.soru}</legend>
        <AmacDugmeleri secili={amac} sec={amacSec} />
      </fieldset>
      {ihtiyacGruplari(tanim.filtreler, tanim).map(({ grup, filtreler }) => (
        <fieldset key={grup} className="ihtiyac-grubu">
          <legend>{M.gruplar[grup]}</legend>
          <FiltreDugmeleri filtreler={filtreler} grup={grup} secili={secili} degistir={degistir} />
        </fieldset>
      ))}
      <Anlamlar filtreler={tanim.filtreler} />
    </section>
  )
}
