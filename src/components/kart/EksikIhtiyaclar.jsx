import { useTopluluk } from '../../lib/toplulukBaglami.js'
import { METIN } from '../../sabitler.js'
import BekleyenDogrulamalar from './BekleyenDogrulamalar.jsx'

const K = METIN.katki

/**
 * Bilgisi eksik ihtiyaçlar için "Bu bilgiyi biliyorum" (ilgili satırın seçimini açar) ve katlı bölümlerde
 * duran doğrulanmamış bilgiler. eksikler: [{ filtre, satir }]; ikisi de yoksa bölüm çizilmez.
 */
export default function EksikIhtiyaclar({ eksikler, ...bekleyen }) {
  const { ac } = useTopluluk()
  if (!bekleyen.dizin.toplulukAcik) return null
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
      <BekleyenDogrulamalar {...bekleyen} />
    </div>
  )
}
