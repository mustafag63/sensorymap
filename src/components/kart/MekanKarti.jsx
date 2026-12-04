import { useEffect, useId, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import { useVeri } from '../../lib/veriBaglami.js'
import { girisleriSirala } from '../../lib/girisSirasi.js'
import { gurultuNotlari, kriterGorunur, mekanTuruEtiketi } from '../../data/kriterler.js'
import { METIN, tarihMetni } from '../../sabitler.js'
import KriterSatiri from './KriterSatiri.jsx'
import TeyitAlani from './TeyitAlani.jsx'
import KartEylemleri from './KartEylemleri.jsx'
import { useSayfaBasligi } from '../../lib/useSayfaBasligi.js'

function sonGuncelleme(mekan, dizin) {
  const tarihler = dizin.tanim
    .nesneKriterleri('mekan')
    .map((k) => dizin.alan('mekan', mekan.id, k.anahtar)?.guncelleme)
    .filter(Boolean)
  return tarihler.sort().at(-1) ?? mekan.olusturma
}

/**
 * Önce temel kriterler; diğerleri "Tüm ayrıntıları göster (N)" ile açılır.
 * Temel kriter yoksa hepsi gösterilir. satir(k) → <KriterSatiri>.
 */
function KriterListesi({ kriterler, satir }) {
  const kimlik = useId()
  const [tumu, setTumu] = useState(false)
  const temel = kriterler.filter((k) => k.temel)
  const diger = kriterler.filter((k) => !k.temel)
  if (temel.length === 0 || diger.length === 0) return <ul className="kriter-listesi">{kriterler.map(satir)}</ul>
  return (
    <>
      <ul className="kriter-listesi">{temel.map(satir)}</ul>
      <ul id={`${kimlik}-ayrinti`} className="kriter-listesi" hidden={!tumu}>
        {diger.map(satir)}
      </ul>
      <button
        type="button"
        className="dugme dugme-ikincil dugme-kucuk ayrinti-dugmesi"
        aria-expanded={tumu}
        aria-controls={`${kimlik}-ayrinti`}
        onClick={() => setTumu(!tumu)}
      >
        {tumu ? METIN.kart.ayrintilariGizle : METIN.kart.tumAyrintilar(diger.length)}
      </button>
    </>
  )
}

// Mobilde alttan açılan panel, masaüstünde sağ yan panel (SPEC §5.3).
// Açılınca odak başlığa taşınır; Esc ya da Kapat ile kapanır ve odak açan öğeye döner.
export default function MekanKarti() {
  const { id } = useParams()
  const { search } = useLocation()
  const navigate = useNavigate()
  const { dizin } = useVeri()
  const baslikRef = useRef(null)
  const [acan] = useState(() => document.activeElement)

  const kapat = () => navigate({ pathname: '/', search })
  const hazir = dizin != null

  // Doğrudan linkle açılışta başlık ancak veri gelince çizilir.
  useEffect(() => {
    baslikRef.current?.focus()
  }, [id, hazir])

  useEffect(() => {
    const tus = (e) => {
      if (e.key === 'Escape') navigate({ pathname: '/', search })
    }
    document.addEventListener('keydown', tus)
    return () => document.removeEventListener('keydown', tus)
  }, [navigate, search])

  // Kart açıkken açan öğe yeniden çizilmiş olabilir (ör. teyitten sonra mekân başka
  // sonuç grubuna geçti); o zaman aynı mekânın linkine, o da yoksa içeriğe dönülür.
  const sonId = useRef(id)
  useEffect(() => {
    sonId.current = id
  }, [id])
  useEffect(
    () => () => {
      const yedek = document.querySelector(`a[href="/mekan/${sonId.current}"], a[href^="/mekan/${sonId.current}?"]`)
      const hedef = acan?.isConnected && acan !== document.body ? acan : yedek
      ;(hedef ?? document.getElementById('icerik'))?.focus()
    },
    [acan],
  )

  const mekan = dizin?.mekan(Number(id))
  useSayfaBasligi(mekan?.ad ?? (dizin ? METIN.kart.bulunamadi : null))

  if (!dizin) return null
  const bina = mekan && dizin.bina(mekan.bina_id)
  const girisler = mekan ? girisleriSirala(dizin.girisleri(mekan.bina_id), dizin) : []

  return (
    <aside className="mekan-karti" aria-labelledby="kart-baslik">
      <div className="kart-ust">
        <h2 id="kart-baslik" ref={baslikRef} tabIndex={-1}>
          {mekan ? mekan.ad : METIN.kart.bulunamadi}
        </h2>
        <button type="button" className="dugme dugme-ikincil kapat-dugmesi" onClick={kapat}>
          <span aria-hidden="true">✕</span> {METIN.kart.kapat}
        </button>
      </div>

      {mekan && (
        <div className="kart-govde" key={mekan.id}>
          <dl className="kart-bilgi">
            <div><dt>{METIN.kart.tur}</dt><dd>{mekanTuruEtiketi(mekan.tur)}</dd></div>
            <div><dt>{METIN.kart.bina}</dt><dd>{bina?.ad ?? '—'}</dd></div>
            <div><dt>{METIN.kart.kat}</dt><dd>{METIN.harita.kat(mekan.kat)}</dd></div>
            <div>
              <dt>{METIN.kart.sonGuncelleme}</dt>
              <dd><time dateTime={sonGuncelleme(mekan, dizin)}>{tarihMetni(sonGuncelleme(mekan, dizin))}</time></dd>
            </div>
          </dl>

          <section aria-labelledby="kart-giris">
            <h3 id="kart-giris">{METIN.kart.nasilGirilir}</h3>
            {girisler.length === 0 && <p>{METIN.kart.girisYok}</p>}
            {girisler.length > 0 && !girisler.some((x) => x.onerilen) && (
              <p className="kriter-uyari giris-uyarisi">{METIN.kart.dogrulanmisGirisYok}</p>
            )}
            {girisler.map(({ giris, onerilen }) => (
              <article key={giris.id} className="giris-blogu" aria-labelledby={`giris-${giris.id}`}>
                <h4 id={`giris-${giris.id}`}>
                  {giris.ad}
                  {onerilen && <span className="onerilen"> — {METIN.kart.onerilenGiris}</span>}
                </h4>
                <KriterListesi
                  kriterler={dizin.tanim.nesneKriterleri('giris').filter((k) => k.kartta !== false && kriterGorunur(k, (ad) => dizin.alan('giris', giris.id, ad)))}
                  satir={(k) => {
                    const alan = dizin.alan('giris', giris.id, k.anahtar)
                    return (
                      <KriterSatiri key={k.anahtar} kriter={k} alan={alan}>
                        <TeyitAlani nesne_turu="giris" nesne_id={giris.id} alan={alan} />
                      </KriterSatiri>
                    )
                  }}
                />
              </article>
            ))}
          </section>

          <section aria-labelledby="kart-fiziksel">
            <h3 id="kart-fiziksel">{METIN.kart.fiziksel}</h3>
            <KriterListesi
              kriterler={dizin.tanim.nesneKriterleri('mekan', 'fiziksel').filter((k) => k.kartta !== false && kriterGorunur(k, (ad) => dizin.alan('mekan', mekan.id, ad)))}
              satir={(k) => {
                const alan = dizin.alan('mekan', mekan.id, k.anahtar)
                return (
                  <KriterSatiri key={k.anahtar} kriter={k} alan={alan}>
                    <TeyitAlani nesne_turu="mekan" nesne_id={mekan.id} alan={alan} />
                  </KriterSatiri>
                )
              }}
            />
          </section>

          <section aria-labelledby="kart-duyusal">
            <h3 id="kart-duyusal">{METIN.kart.duyusal}</h3>
            <KriterListesi
              kriterler={dizin.tanim.nesneKriterleri('mekan', 'duyusal').filter((k) => k.kartta !== false && kriterGorunur(k, (ad) => dizin.alan('mekan', mekan.id, ad)))}
              satir={(k) => {
                const alan = dizin.alan('mekan', mekan.id, k.anahtar)
                // Yoğun saat gürültüsünde sayısal ölçümden gelen notlar (dB sayısı gösterilmez).
                const notlar =
                  k.anahtar === 'gurultu_yogun' ? gurultuNotlari(alan, dizin.alan('mekan', mekan.id, 'gurultu_yogun_db')) : []
                return (
                  <KriterSatiri key={k.anahtar} kriter={k} alan={alan} notlar={notlar}>
                    <TeyitAlani nesne_turu="mekan" nesne_id={mekan.id} alan={alan} />
                  </KriterSatiri>
                )
              }}
            />
            <p className="ipucu">{METIN.kart.gurultuNotu}</p>
          </section>

          <KartEylemleri key={mekan.id} mekan={mekan} girisler={girisler.map((x) => x.giris)} />
        </div>
      )}
    </aside>
  )
}
