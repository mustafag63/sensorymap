import { METIN } from '../sabitler.js'

const N = METIN.neden

/**
 * Sonuç satırındaki tek "neden" satırı: "Sessiz ✓ · Asansör ✓ · Çalışma yeri" ya da "Asansör bilgisi yok".
 * ✓ yalnızca doğrulanmış bilgiyle karşılanan ihtiyaçta (K-1). Bölümü belirleyen nedenler önce yazılır.
 */
const ONCELIK = { uygun_degil: 0, bilgi_yok: 1, teyitsiz: 1, dogrulandi: 2 }

export default function Neden({ ozet, tur = null }) {
  const parcalar = [...ozet.satirlar]
    .sort((a, b) => ONCELIK[a.isaret] - ONCELIK[b.isaret])
    .map(({ filtre, isaret }) => ({ anahtar: filtre.anahtar, uygunluk: METIN.ihtiyacIsaretleri[isaret].uygunluk, metin: N[isaret](filtre) }))
  return (
    <span className="neden">
      {parcalar.map((p, i) => (
        <span key={p.anahtar}>
          {i > 0 && ' · '}
          <span className="neden-ihtiyac" data-uygunluk={p.uygunluk}>
            {p.metin}
            {p.uygunluk === 'uygun' && (
              <>
                <span aria-hidden="true"> ✓</span>
                <span className="visually-hidden"> {N.karsilaniyor}</span>
              </>
            )}
          </span>
        </span>
      ))}
      {tur && (
        <span>
          {parcalar.length > 0 && ' · '}
          {tur}
        </span>
      )}
    </span>
  )
}
