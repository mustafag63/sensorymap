import { girisleriSirala } from '../lib/girisSirasi.js'
import { yolTarifiAdresi } from '../lib/kartOzeti.js'
import { GIRIS_KRITERLERI } from '../lib/detayBolumleri.js'
import { useTopluluk } from '../lib/toplulukBaglami.js'
import { KONUMLAR_YAKLASIK, METIN } from '../sabitler.js'
import Ikon from './Ikon.jsx'
import Katlanir from './Katlanir.jsx'
import { SonEtiketler } from './kart/Etiketler.jsx'
import KriterSatiri from './kart/KriterSatiri.jsx'

const B = METIN.bina

function GirisBlogu({ giris, onerilen = false, dizin }) {
  const adres = yolTarifiAdresi(giris)
  return (
    <article className={`giris-blogu${onerilen ? ' giris-onerilen' : ''}`} aria-labelledby={`giris-${giris.id}`}>
      <h3 id={`giris-${giris.id}`}>
        {onerilen && <span className="onerilen">{B.onerilenGiris}: </span>}
        {giris.ad}
      </h3>
      <ul className="kriter-listesi">
        {GIRIS_KRITERLERI.map((a) => dizin.tanim.kriterBul(a))
          .filter(Boolean)
          .map((k) => (
            <KriterSatiri key={k.anahtar} kriter={k} alan={dizin.alan('giris', giris.id, k.anahtar)} yer="giris" nesne_turu="giris" nesne_id={giris.id} />
          ))}
      </ul>
      <SonEtiketler nesne_turu="giris" nesne_id={giris.id} />
      {adres && (
        <a className="yol-tarifi" href={adres} target="_blank" rel="noopener noreferrer">
          <Ikon ad="konum" boyut={20} />
          <span>
            {METIN.kart.yolTarifi}
            <span className="visually-hidden">
              : {giris.ad}. {METIN.kart.yolTarifiEk}
            </span>
          </span>
        </a>
      )}
    </article>
  )
}

/**
 * Binanın girişleri (mekân ve bina sayfaları). Önerilen giriş yalnızca girisSirasi.js'e göre doğrulanmış
 * basamaksız ya da rampalı girişse; yoksa sabit metin. Diğer girişler katlıdır; acik verilirse
 * (bina sayfası) hepsi açık yazılır.
 */
export default function Girisler({ binaId, dizin, acik = false }) {
  const sirali = girisleriSirala(dizin.girisleri(binaId), dizin)
  const onerilen = sirali.find((x) => x.onerilen)?.giris ?? null
  const digerleri = sirali.filter((x) => x.giris !== onerilen).map((x) => x.giris)
  // Katlı bir girişin satırı düzenleniyorsa ya da mesajı varsa bölüm açılır.
  const t = useTopluluk()
  const konu = t?.acik ?? t?.bildirim?.satir
  const zorla = digerleri.some((g) => konu?.startsWith(`giris|giris|${g.id}|`))
  const baslik = onerilen ? B.digerGirisler(digerleri.length) : B.girisler(digerleri.length)
  const bloklar = digerleri.map((g) => <GirisBlogu key={g.id} giris={g} dizin={dizin} />)

  return (
    <>
      {onerilen ? <GirisBlogu giris={onerilen} onerilen dizin={dizin} /> : <p className="giris-uyarisi">{METIN.kart.dogrulanmisGirisYok}</p>}
      {digerleri.length > 0 &&
        (acik ? (
          <div className="diger-girisler">
            <p className="ara-baslik">{baslik}</p>
            {bloklar}
          </div>
        ) : (
          <Katlanir baslik={baslik} sinif="diger-girisler" zorla={zorla}>
            {bloklar}
          </Katlanir>
        ))}
      {KONUMLAR_YAKLASIK && sirali.length > 0 && <p className="ipucu">{METIN.kart.konumYaklasik}</p>}
    </>
  )
}
