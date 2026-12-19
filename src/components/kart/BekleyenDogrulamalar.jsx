import { durumu } from '../../lib/dizin.js'
import { satirAnahtari, tartismaliMi } from '../../lib/topluluk.js'
import { METIN } from '../../sabitler.js'
import KriterSatiri from './KriterSatiri.jsx'

const K = METIN.katki

/**
 * Doğrulanmayı bekleyen ama sayfada yalnızca katlı bölümlerde duran bilgiler: kullanıcıdan gelenler ve
 * tartışmalı olanlar. Böylece hiçbiri "Tüm bilgiler"e gömülmez (K-3). acikta: satirAnahtari'nın yersiz
 * hâli ("mekan|1|oturma") — zaten açık görünen satırlar burada tekrarlanmaz.
 */
export default function BekleyenDogrulamalar({ mekan, girisler, dizin, acikta }) {
  const nesneler = [{ nesne_turu: 'mekan', nesne_id: mekan.id, ad: null }, ...girisler.map((g) => ({ nesne_turu: 'giris', nesne_id: g.id, ad: g.ad }))]
  const liste = nesneler.flatMap((n) =>
    dizin.tanim
      .nesneKriterleri(n.nesne_turu)
      .filter((k) => k.kartta !== false && !acikta.has(satirAnahtari('', n.nesne_turu, n.nesne_id, k.anahtar)))
      .map((kriter) => ({ ...n, kriter, alan: dizin.alan(n.nesne_turu, n.nesne_id, kriter.anahtar) }))
      .filter(({ alan }) => durumu(alan) === 'teyitsiz' && (alan.kaynak === 'kullanici' || tartismaliMi(alan, dizin))),
  )
  if (liste.length === 0 || !dizin.toplulukAcik) return null
  return (
    <section className="bekleyenler" aria-labelledby="bekleyen-baslik">
      <h3 id="bekleyen-baslik">{K.bekleyenBaslik(liste.length)}</h3>
      <ul className="kriter-listesi">
        {liste.map(({ nesne_turu, nesne_id, ad, kriter, alan }) => (
          <KriterSatiri key={`${nesne_turu}:${nesne_id}:${kriter.anahtar}`} kriter={kriter} alan={alan} yer="bekleyen" nesne_turu={nesne_turu} nesne_id={nesne_id} ek={ad} />
        ))}
      </ul>
    </section>
  )
}
