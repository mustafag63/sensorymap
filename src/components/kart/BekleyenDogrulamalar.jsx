import { durumu } from '../../lib/dizin.js'
import { gorunenDeger } from '../../lib/gorunenDeger.js'
import { METIN } from '../../sabitler.js'
import TeyitAlani from './TeyitAlani.jsx'

const K = METIN.katki

// Mekânın ve bina girişlerinin, bir kişinin bildirdiği ve doğrulanmayı bekleyen değerleri.
function bekleyenler(mekan, girisler, dizin) {
  const nesneler = [{ nesne_turu: 'mekan', nesne_id: mekan.id, ad: null }, ...girisler.map((g) => ({ nesne_turu: 'giris', nesne_id: g.id, ad: g.ad }))]
  const sonuc = []
  for (const n of nesneler) {
    for (const k of dizin.tanim.nesneKriterleri(n.nesne_turu)) {
      if (k.kartta === false) continue
      const alan = dizin.alan(n.nesne_turu, n.nesne_id, k.anahtar)
      if (durumu(alan) !== 'teyitsiz') continue
      if (!dizin.bekleyenler(n.nesne_turu, n.nesne_id, k.anahtar).some((b) => b.deger === alan.deger)) continue
      sonuc.push({ ...n, kriter: k, alan })
    }
  }
  return sonuc
}

/**
 * Kartta görünür "Doğrula" (K-3): katlı "Tüm bilgiler"e inmeden, bir kişinin bildirdiği her değerin
 * yanında "Bu bilgiyi doğrula" ve "Farklı, düzelt". Bekleyen yoksa çizilmez.
 * duzelt({ nesne_turu, nesne_id, alan }): bildirim formunu o kriter seçili açar.
 */
export default function BekleyenDogrulamalar({ mekan, girisler, dizin, duzelt }) {
  const liste = bekleyenler(mekan, girisler, dizin)
  if (liste.length === 0) return null
  return (
    <section className="bekleyenler" aria-labelledby="bekleyen-baslik">
      <h3 id="bekleyen-baslik">{K.bekleyenBaslik(liste.length)}</h3>
      <p className="ipucu">{K.bekleyenGiris}</p>
      <ul>
        {liste.map(({ nesne_turu, nesne_id, ad, kriter, alan }) => (
          <li key={`${nesne_turu}:${nesne_id}:${kriter.anahtar}`} className="bekleyen">
            <p className="bekleyen-metin">
              <span className="olgu-etiket">
                {kriter.etiket}
                {ad && ` (${ad})`}:
              </span>{' '}
              {gorunenDeger(dizin.tanim, kriter.anahtar, alan.deger)}
            </p>
            <div className="bekleyen-eylemler">
              <TeyitAlani nesne_turu={nesne_turu} nesne_id={nesne_id} alan={alan} />
              <button
                type="button"
                className="dugme dugme-ikincil dugme-kucuk"
                onClick={(e) => duzelt({ nesne_turu, nesne_id, alan: kriter.anahtar, donus: e.currentTarget })}
              >
                {K.duzelt}
                <span className="visually-hidden">: {kriter.etiket}</span>
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
