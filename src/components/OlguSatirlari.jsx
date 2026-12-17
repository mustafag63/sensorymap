import { girisOzeti, katOzeti, ortamOzeti } from '../lib/kartOzeti.js'
import { METIN } from '../sabitler.js'
import DurumRozeti from './DurumRozeti.jsx'
import Ikon from './Ikon.jsx'

const G = METIN.olgu

// kartOzeti.js satır durumu → bilginin güvenilirliği. "uygun_degil" doğrulanmış bir olgudur
// (ör. doğrulanmış olarak basamaksız giriş yok); uygunluk sözcüğü burada kullanılmaz (K-1).
const GUVEN = { dogrulandi: 'dogrulanmis', uygun_degil: 'dogrulanmis', teyitsiz: 'teyitsiz', bilgi_yok: 'veri_yok' }
const guven = (durum) => GUVEN[durum] ?? 'veri_yok'

function girisSatiri(mekan, dizin) {
  const g = girisOzeti(mekan, dizin)
  const deger = g.durum === 'dogrulandi' ? G.giris.var(g.tur) : G.giris[g.durum] ?? null
  return { anahtar: 'giris', ikon: 'kapi', etiket: G.giris.etiket, deger, guven: guven(g.durum) }
}

function katSatiri(mekan, dizin) {
  const k = katOzeti(mekan, dizin)
  const kat = METIN.harita.kat(k.kat)
  const deger = k.tur === 'giris_kati' ? G.kat.giris_kati : G.kat[k.durum](kat)
  return { anahtar: 'kat', ikon: 'asansor', etiket: G.kat.etiket, deger, guven: guven(k.durum) }
}

function ortamSatirlari(mekan, dizin) {
  const degerMetni = dizin.tanim.degerMetni
  const parcalar = ortamOzeti(mekan, dizin).parcalar
  const gurultu = parcalar.find((p) => p.alan === 'gurultu_yogun')
  const satirlar = [
    {
      anahtar: 'gurultu',
      ikon: 'ses',
      etiket: G.gurultu.etiket,
      // Yalnızca kategori; sayı ve birim yok. Ölçüm sınıra yakınsa yalnızca "sınıra yakın".
      deger: gurultu ? `${G.gurultu[gurultu.deger] ?? degerMetni('gurultu_yogun', gurultu.deger)}${gurultu.sinirYakin ? ` (${G.sinirYakin})` : ''}` : null,
      guven: gurultu?.durum ?? 'veri_yok',
    },
  ]
  for (const p of parcalar) {
    if (p.alan === 'gurultu_yogun') continue
    satirlar.push({ anahtar: p.alan, ikon: p.alan === 'oturma' ? 'sandalye' : p.alan === 'acik_floresan' ? 'lamba' : 'gunes', etiket: G[p.alan], deger: degerMetni(p.alan, p.deger), guven: p.durum })
  }
  return satirlar
}

/** Olgu satırları: hangi bilgiler isteniyor. kisa: listede yalnızca giriş + gürültü. */
function olgular(mekan, dizin, kisa = false) {
  if (kisa) return [girisSatiri(mekan, dizin), ortamSatirlari(mekan, dizin)[0]]
  return [girisSatiri(mekan, dizin), katSatiri(mekan, dizin), ...ortamSatirlari(mekan, dizin)]
}

/**
 * İhtiyaç seçilmemişken: "Giriş: Basamaksız · Doğrulandı" gibi olgu + güvenilirlik satırları.
 * Uygunluk (Uygun / Bilgi eksik / Uygun değil) burada gösterilmez; o yalnızca ihtiyaç seçilince.
 */
export default function OlguSatirlari({ mekan, dizin, kisa = false }) {
  return (
    <ul className={`olgu-satirlari${kisa ? ' olgu-satirlari-kisa' : ''}`}>
      {olgular(mekan, dizin, kisa).map((s) => (
        <li key={s.anahtar} className="olgu-satiri">
          {!kisa && <Ikon ad={s.ikon} boyut={20} />}
          <span className="olgu-metni">
            <span className="olgu-etiket">{s.etiket}:</span> {s.deger ?? <span className="visually-hidden">{G.bilinmiyor}</span>}
          </span>
          <DurumRozeti durum={s.guven} />
        </li>
      ))}
    </ul>
  )
}
