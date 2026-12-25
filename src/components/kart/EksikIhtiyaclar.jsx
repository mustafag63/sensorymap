import { useTopluluk } from '../../lib/toplulukBaglami.js'
import { METIN } from '../../sabitler.js'

const K = METIN.katki

/** Bilgisi eksik ihtiyaçlar için "Bu bilgiyi biliyorum" (ilgili satırın seçimini açar). eksikler: [{ filtre, satir }]. */
export default function EksikIhtiyaclar({ eksikler, dizin }) {
  const { ac } = useTopluluk()
  if (!dizin.toplulukAcik || eksikler.length === 0) return null
  return (
    <div className="katkilar">
      {eksikler.length > 0 && (
        <section className="detay-bolum" aria-labelledby="detay-katki">
          <h2 id="detay-katki">{K.eksikler}</h2>
          <ul className="eksik-ihtiyaclar">
            {eksikler.map(({ filtre, satir }) => (
              <li key={filtre.anahtar} data-ihtiyac={filtre.anahtar}>
                <span>{filtre.etiket}</span>
                <button type="button" className="dugme dugme-ikincil dugme-kucuk biliyorum" onClick={() => ac(satir)}>
                  <span>
                    {K.biliyorum}
                    <span className="visually-hidden">: {filtre.etiket}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
