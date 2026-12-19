import { Link, useLocation, useParams, useSearchParams } from 'react-router'
import { useVeri } from '../lib/veriBaglami.js'
import { mekanEslesmesi } from '../lib/eslesme.js'
import { eslesmeDizini } from '../lib/aralik.js'
import { eksikBilgiHedefi } from '../lib/bildirimHedefi.js'
import { GIRIS_KRITERLERI, ORTAM_KRITERLERI } from '../lib/detayBolumleri.js'
import { girisleriSirala } from '../lib/girisSirasi.js'
import { ihtiyacOzeti } from '../lib/ihtiyac.js'
import { binaGecisi } from '../lib/kartGecisi.js'
import { satirAnahtari } from '../lib/topluluk.js'
import { useTopluluk } from '../lib/toplulukBaglami.js'
import { useBaslikOdagi } from '../lib/useBaslikOdagi.js'
import { useIhtiyaclar } from '../lib/useIhtiyaclar.js'
import { useSayfaBasligi } from '../lib/useSayfaBasligi.js'
import { METIN } from '../sabitler.js'
import DurumEkrani from '../components/DurumEkrani.jsx'
import GeriBaglantisi from '../components/GeriBaglantisi.jsx'
import Girisler from '../components/Girisler.jsx'
import KonumOnizleme from '../components/KonumOnizleme.jsx'
import EksikIhtiyaclar from '../components/kart/EksikIhtiyaclar.jsx'
import Etiketler from '../components/kart/Etiketler.jsx'
import IlkKatkiNotu from '../components/kart/IlkKatkiNotu.jsx'
import Katkilar from '../components/kart/Katkilar.jsx'
import KriterSatiri from '../components/kart/KriterSatiri.jsx'
import Ortam from '../components/kart/Ortam.jsx'
import SonucKutusu from '../components/kart/SonucKutusu.jsx'
import ToplulukSaglayici from '../components/kart/ToplulukSaglayici.jsx'
import TumBilgiler from '../components/kart/TumBilgiler.jsx'
import Ziyaret from '../components/kart/Ziyaret.jsx'

const M = METIN.mekan
// Asansörün kendisi her zaman; sandalyeye uygunluğu ve ölçüleri (B-07) yalnızca verisi varsa.
const ASANSOR = ['asansor_var', 'asansor_calisiyor']
const ASANSOR_OLCULERI = ['asansor_tekerlekli', 'asansor_kabin', 'asansor_kapi_cm']

const katKriterleri = (mekan, dizin) =>
  mekan.kat === 0
    ? []
    : [...ASANSOR, ...ASANSOR_OLCULERI.filter((a) => dizin.alan('mekan', mekan.id, a)?.deger != null)].map((a) => dizin.tanim.kriterBul(a)).filter(Boolean)

/** Bilginin sayfada katlı olmadan durduğu bölüm; yoksa "Tüm bilgiler". */
function bolumu(nesne_turu, alan, mekan, dizin) {
  if (nesne_turu === 'giris') return GIRIS_KRITERLERI.includes(alan) ? 'giris' : 'tum'
  if (katKriterleri(mekan, dizin).some((k) => k.anahtar === alan)) return 'kat'
  return alan === 'gurultu_yogun' || ORTAM_KRITERLERI.includes(alan) ? 'ortam' : 'tum'
}

function eksikSatiri(filtre, mekan, dizin) {
  const h = filtre && eksikBilgiHedefi(filtre, mekan, dizin)
  return h && satirAnahtari(bolumu(h.nesne_turu, h.alan, mekan, dizin), h.nesne_turu, h.nesne_id, h.alan)
}

function KatErisimi({ mekan, dizin }) {
  const oku = (a) => dizin.alan('mekan', mekan.id, a)
  const kriterler = katKriterleri(mekan, dizin)
  return (
    <section className="detay-bolum" aria-labelledby="detay-kat">
      <h2 id="detay-kat">{M.kat}</h2>
      <p>{mekan.kat === 0 ? M.girisKatinda : M.baskaKatta(METIN.harita.kat(mekan.kat))}</p>
      {kriterler.length > 0 && (
        <ul className="kriter-listesi">
          {kriterler.map((k) => (
            <KriterSatiri key={k.anahtar} kriter={k} alan={oku(k.anahtar)} yer="kat" nesne_turu="mekan" nesne_id={mekan.id} />
          ))}
        </ul>
      )}
    </section>
  )
}

function Govde({ mekan, dizin, filtreler }) {
  const { ac } = useTopluluk()
  const eslesme = filtreler.length > 0 ? mekanEslesmesi(mekan, filtreler, eslesmeDizini(dizin), dizin.tanim) : null
  const sirali = girisleriSirala(dizin.girisleri(mekan.bina_id), dizin)
  const girisler = sirali.map((x) => x.giris)
  const eksikler = eslesme
    ? ihtiyacOzeti(eslesme.detay)
        .satirlar.filter((s) => METIN.ihtiyacIsaretleri[s.isaret].uygunluk === 'eksik')
        .map((s) => ({ filtre: s.filtre, satir: eksikSatiri(s.filtre, mekan, dizin) }))
        .filter((x) => x.satir)
    : []
  // Katlı olmadan görünen satırlar: "doğrulanmayı bekleyen diğer bilgiler" bunları tekrarlamaz.
  const acikta = new Set([
    ...sirali.filter((x) => x.onerilen).flatMap((x) => GIRIS_KRITERLERI.map((a) => satirAnahtari('', 'giris', x.giris.id, a))),
    ...[...katKriterleri(mekan, dizin).map((k) => k.anahtar), ...ORTAM_KRITERLERI, 'gurultu_yogun', 'gurultu_sakin'].map((a) => satirAnahtari('', 'mekan', mekan.id, a)),
  ])
  const ilkBilgi = girisler.length > 0 ? satirAnahtari('giris', 'giris', girisler[0].id, 'basamaksiz') : satirAnahtari('ortam', 'mekan', mekan.id, 'oturma')

  return (
    <>
      <SonucKutusu mekan={mekan} dizin={dizin} eslesme={eslesme} bilgiEkle={dizin.toplulukAcik ? () => ac(ilkBilgi) : null} />
      <IlkKatkiNotu />
      <section className="detay-bolum" aria-labelledby="detay-giris">
        <h2 id="detay-giris">{M.giris}</h2>
        <Girisler binaId={mekan.bina_id} dizin={dizin} />
      </section>
      <KatErisimi mekan={mekan} dizin={dizin} />
      <Ortam mekan={mekan} dizin={dizin} />
      <TumBilgiler mekan={mekan} dizin={dizin} />
      <KonumOnizleme mekan={mekan} />
      <EksikIhtiyaclar eksikler={eksikler} mekan={mekan} girisler={girisler} dizin={dizin} acikta={acikta} />
      <Ziyaret mekan={mekan} filtreler={filtreler} />
      <Etiketler mekan={mekan} girisler={girisler} />
      <Katkilar mekan={mekan} />
    </>
  )
}

/** Mekân sayfası (/mekan/:id): paylaşılabilir; sonuç ?f= ihtiyaçlarına, yoksa bu cihazda saklı seçime göre. */
export default function MekanSayfasi() {
  const { id } = useParams()
  const { dizin, yukleniyor, hata, yenile } = useVeri()
  const [params] = useSearchParams()
  const location = useLocation()
  const mekan = dizin?.mekan(Number(id))
  const { filtreler } = useIhtiyaclar(dizin?.tanim)
  const bina = mekan && dizin.bina(mekan.bina_id)
  const baslik = dizin ? (mekan?.ad ?? METIN.kart.bulunamadi) : null
  const baslikRef = useBaslikOdagi(id, dizin != null)
  useSayfaBasligi(baslik)

  return (
    <div className="detay-sayfasi mekan-sayfasi">
      <GeriBaglantisi />
      {!dizin && <DurumEkrani yukleniyor={yukleniyor} hata={hata} yenile={yenile} />}
      {dizin && (
        <h1 ref={baslikRef} tabIndex={-1}>
          {baslik}
        </h1>
      )}
      {bina && (
        <p className="detay-alt">
          <Link {...binaGecisi(bina.id, location)}>{bina.ad}</Link> · {METIN.harita.kat(mekan.kat)} · {dizin.mekanTuruEtiketi(mekan)}
        </p>
      )}
      {mekan && (
        // ?bildir=<filtre>: o ihtiyacın eksik bilgisinin seçimi açık gelir (eski bağlantılar).
        <ToplulukSaglayici
          key={mekan.id}
          mekanId={mekan.id}
          ilkSatir={dizin.toplulukAcik ? (eksikSatiri(dizin.tanim.filtreBul(params.get('bildir')), mekan, dizin) ?? null) : null}
        >
          <Govde mekan={mekan} dizin={dizin} filtreler={filtreler} />
        </ToplulukSaglayici>
      )}
    </div>
  )
}
