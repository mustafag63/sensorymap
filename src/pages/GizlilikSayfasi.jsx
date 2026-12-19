import { METIN } from '../sabitler.js'
import { turnstileAcik } from '../lib/turnstile.js'
import { useSayfaBasligi } from '../lib/useSayfaBasligi.js'

// Gizlilik metni (sabitler.js → METIN.gizlilik). Onam formu burada yayımlanmaz.
export default function GizlilikSayfasi() {
  const g = METIN.gizlilik
  const bolumler = turnstileAcik ? [...g.bolumler, METIN.gizlilikTurnstile] : g.bolumler
  useSayfaBasligi(g.baslik)
  return (
    <div className="metin-sayfasi">
      <h1>{g.baslik}</h1>
      <p className="gizlilik-ozet">{g.ozet}</p>
      {bolumler.map((b, i) => (
        <section key={b.baslik} aria-labelledby={`gizlilik-${i}`}>
          <h2 id={`gizlilik-${i}`}>{b.baslik}</h2>
          {b.metin && <p>{b.metin}</p>}
          {b.maddeler && (
            <ul>
              {b.maddeler.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          )}
          {b.paragraflar?.map((p) => (
            <p key={p}>{p}</p>
          ))}
          {b.not && <p>{b.not}</p>}
        </section>
      ))}
    </div>
  )
}
