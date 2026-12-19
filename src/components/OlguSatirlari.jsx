import { girisOzeti, ortamOzeti } from '../lib/kartOzeti.js'
import { gurultuMetni } from '../lib/gorunenDeger.js'
import { METIN } from '../sabitler.js'
import DurumRozeti from './DurumRozeti.jsx'

const G = METIN.olgu

// kartOzeti.js satır durumu → bilginin güvenilirliği. "uygun_degil" doğrulanmış bir olgudur
// (ör. doğrulanmış olarak basamaksız giriş yok); uygunluk sözcüğü burada kullanılmaz (K-1).
const GUVEN = { dogrulandi: 'dogrulanmis', uygun_degil: 'dogrulanmis', teyitsiz: 'teyitsiz', bilgi_yok: 'veri_yok' }

function olgular(mekan, dizin) {
  const g = girisOzeti(mekan, dizin)
  const gurultu = ortamOzeti(mekan, dizin).parcalar.find((p) => p.alan === 'gurultu_yogun')
  return [
    {
      anahtar: 'giris',
      etiket: G.giris.etiket,
      deger: g.durum === 'dogrulandi' ? G.giris.var(g.tur) : G.giris[g.durum],
      guven: GUVEN[g.durum],
    },
    { anahtar: 'gurultu', etiket: G.gurultu.etiket, deger: gurultu && gurultuMetni(gurultu), guven: gurultu?.durum ?? 'veri_yok' },
  ]
}

/** İhtiyaç seçilmemişken listede: "Giriş: Basamaksız · Doğrulandı" gibi iki olgu + güvenilirlik (K-1). */
export default function OlguSatirlari({ mekan, dizin }) {
  return (
    <ul className="olgu-satirlari">
      {olgular(mekan, dizin).map((s) => (
        <li key={s.anahtar} className="olgu-satiri">
          <span>
            {s.etiket}: {s.deger}
          </span>{' '}
          <DurumRozeti durum={s.guven} />
        </li>
      ))}
    </ul>
  )
}
