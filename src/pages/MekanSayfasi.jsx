import { useState } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router'
import { useVeri } from '../lib/veriBaglami.js'
import { mekanEslesmesi } from '../lib/eslesme.js'
import { eksikBilgiHedefi } from '../lib/bildirimHedefi.js'
import { girisleriSirala } from '../lib/girisSirasi.js'
import { ihtiyacOzeti } from '../lib/ihtiyac.js'
import { binaGecisi } from '../lib/kartGecisi.js'
import { useBaslikOdagi } from '../lib/useBaslikOdagi.js'
import { useSayfaBasligi } from '../lib/useSayfaBasligi.js'
import { mekanTuruEtiketi } from '../data/kriterler.js'
import { METIN } from '../sabitler.js'
import DurumEkrani from '../components/DurumEkrani.jsx'
import GeriBaglantisi from '../components/GeriBaglantisi.jsx'
import Girisler from '../components/Girisler.jsx'
import KonumOnizleme from '../components/KonumOnizleme.jsx'
import Katkilar from '../components/kart/Katkilar.jsx'
import KriterSatiri from '../components/kart/KriterSatiri.jsx'
import Ortam from '../components/kart/Ortam.jsx'
import SonucKutusu from '../components/kart/SonucKutusu.jsx'
import TumBilgiler from '../components/kart/TumBilgiler.jsx'

const M = METIN.mekan
// Asansörün kendisi her zaman; sandalyeye uygunluğu ve ölçüleri (B-07) yalnızca verisi varsa.
const ASANSOR = ['asansor_var', 'asansor_calisiyor']
const ASANSOR_OLCULERI = ['asansor_tekerlekli', 'asansor_kabin', 'asansor_kapi_cm']

function KatErisimi({ mekan, dizin }) {
  const oku = (a) => dizin.alan('mekan', mekan.id, a)
  const kriterler =
    mekan.kat === 0 ? [] : [...ASANSOR, ...ASANSOR_OLCULERI.filter((a) => oku(a)?.deger != null)].map((a) => dizin.tanim.kriterBul(a)).filter(Boolean)
  return (
    <section className="detay-bolum" aria-labelledby="detay-kat">
      <h2 id="detay-kat">{M.kat}</h2>
      <p>{mekan.kat === 0 ? M.girisKatinda : M.baskaKatta(METIN.harita.kat(mekan.kat))}</p>
      {kriterler.length > 0 && (
        <ul className="kriter-listesi">
          {kriterler.map((k) => (
            <KriterSatiri key={k.anahtar} kriter={k} alan={oku(k.anahtar)} />
          ))}
        </ul>
      )}
    </section>
  )
}

function Govde({ mekan, dizin, filtreler, bildir }) {
  const eslesme = filtreler.length > 0 ? mekanEslesmesi(mekan, filtreler, dizin, dizin.tanim) : null
  // ?bildir=<filtre>: form o ihtiyacın eksik bilgisiyle açık gelir (eski bağlantılar).
  const bildirFiltresi = bildir ? dizin.tanim.filtreBul(bildir) : null
  const [form, setForm] = useState(bildirFiltresi ? 'bildirim' : null)
  const [formHedefi, setFormHedefi] = useState(() => bildirFiltresi && eksikBilgiHedefi(bildirFiltresi, mekan, dizin))

  const eksikIhtiyaclar = eslesme
    ? ihtiyacOzeti(eslesme.detay)
        .satirlar.filter((s) => METIN.ihtiyacIsaretleri[s.isaret].uygunluk === 'eksik')
        .map((s) => s.filtre)
    : []

  return (
    <>
      <SonucKutusu
        mekan={mekan}
        dizin={dizin}
        eslesme={eslesme}
        bilgiEkle={() => {
          setFormHedefi(null)
          setForm('bildirim')
        }}
      />
      <section className="detay-bolum" aria-labelledby="detay-giris">
        <h2 id="detay-giris">{M.giris}</h2>
        <Girisler binaId={mekan.bina_id} dizin={dizin} />
      </section>
      <KatErisimi mekan={mekan} dizin={dizin} />
      <Ortam mekan={mekan} dizin={dizin} />
      <TumBilgiler mekan={mekan} dizin={dizin} />
      <Katkilar
        mekan={mekan}
        girisler={girisleriSirala(dizin.girisleri(mekan.bina_id), dizin).map((x) => x.giris)}
        dizin={dizin}
        eksikIhtiyaclar={eksikIhtiyaclar}
        biliyorum={(filtre, donus) => {
          const hedef = eksikBilgiHedefi(filtre, mekan, dizin)
          setFormHedefi(hedef && { ...hedef, donus })
          setForm('bildirim')
        }}
        form={form}
        setForm={setForm}
        formHedefi={formHedefi}
        setFormHedefi={setFormHedefi}
      />
      <KonumOnizleme mekan={mekan} />
    </>
  )
}

/** Mekân sayfası (/mekan/:id): paylaşılabilir; ?f= varsa sonuç o ihtiyaçlara göre. */
export default function MekanSayfasi() {
  const { id } = useParams()
  const { dizin, yukleniyor, hata, yenile } = useVeri()
  const [params] = useSearchParams()
  const location = useLocation()
  const mekan = dizin?.mekan(Number(id))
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
          <Link {...binaGecisi(bina.id, location)}>{bina.ad}</Link> · {METIN.harita.kat(mekan.kat)} · {mekanTuruEtiketi(mekan.tur)}
        </p>
      )}
      {mekan && <Govde key={mekan.id} mekan={mekan} dizin={dizin} filtreler={dizin.tanim.filtreleriCoz(params.get('f'))} bildir={params.get('bildir')} />}
    </div>
  )
}
