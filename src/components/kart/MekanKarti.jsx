import { useEffect, useId, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import { useVeri } from '../../lib/veriBaglami.js'
import { mekanEslesmesi } from '../../lib/eslesme.js'
import { gurultuZamanlari, tumBilgiler } from '../../lib/kartOzeti.js'
import { geriGidilebilir } from '../../lib/kartGecisi.js'
import KartOzeti from './KartOzeti.jsx'
import KartPratik from './KartPratik.jsx'
import { gurultuNotlari, mekanTuruEtiketi } from '../../data/kriterler.js'
import { METIN, tarihMetni } from '../../sabitler.js'
import KriterSatiri from './KriterSatiri.jsx'
import TeyitAlani from './TeyitAlani.jsx'
import KartEylemleri from './KartEylemleri.jsx'
import BekleyenDogrulamalar from './BekleyenDogrulamalar.jsx'
import { eksikBilgiHedefi } from '../../lib/bildirimHedefi.js'
import Ikon from '../Ikon.jsx'
import { useSayfaBasligi } from '../../lib/useSayfaBasligi.js'

function sonGuncelleme(mekan, dizin) {
  const tarihler = dizin.tanim
    .nesneKriterleri('mekan')
    .map((k) => dizin.alan('mekan', mekan.id, k.anahtar)?.guncelleme)
    .filter(Boolean)
  return tarihler.sort().at(-1) ?? mekan.olusturma
}

/**
 * "Tüm bilgiler" katlı bölümünün içinde: önce temel kriterler (veri yoksa da "Veri yok" ile);
 * temel olmayanlar yalnızca verisi varsa "Ayrıntılar (N)" altında katlı. Temel kriter yoksa hepsi açık.
 * liste: tumBilgiler() → { temel, diger }, satir(k) → <KriterSatiri>.
 */
function KriterListesi({ liste, satir }) {
  const kimlik = useId()
  const [acik, setAcik] = useState(false)
  const { temel, diger } = liste
  if (temel.length === 0 || diger.length === 0) return <ul className="kriter-listesi">{[...temel, ...diger].map(satir)}</ul>
  return (
    <>
      <ul className="kriter-listesi">{temel.map(satir)}</ul>
      <button
        type="button"
        className="dugme dugme-ikincil dugme-kucuk ayrinti-dugmesi"
        aria-expanded={acik}
        aria-controls={`${kimlik}-ayrinti`}
        onClick={() => setAcik(!acik)}
      >
        <span aria-hidden="true">{acik ? '▾' : '▸'}</span> {METIN.kart.ayrintilar(diger.length)}
      </button>
      <ul id={`${kimlik}-ayrinti`} className="kriter-listesi" hidden={!acik}>
        {diger.map(satir)}
      </ul>
    </>
  )
}

/** Önerilen (ya da sıradaki ilk) giriş açık; diğer girişler "Diğer girişler (N)" altında katlı. */
function Girisler({ girisler, blok }) {
  const kimlik = useId()
  const [acik, setAcik] = useState(false)
  const [ilk, ...diger] = girisler
  return (
    <>
      {blok(ilk)}
      {diger.length > 0 && (
        <>
          <button
            type="button"
            className="dugme dugme-ikincil dugme-kucuk ayrinti-dugmesi"
            aria-expanded={acik}
            aria-controls={`${kimlik}-girisler`}
            onClick={() => setAcik(!acik)}
          >
            <span aria-hidden="true">{acik ? '▾' : '▸'}</span> {METIN.kart.digerGirisler(diger.length)}
          </button>
          <div id={`${kimlik}-girisler`} hidden={!acik}>
            {diger.map(blok)}
          </div>
        </>
      )}
    </>
  )
}

/**
 * Kart gövdesi (mekân değişince sıfırlanır): özet → "Tüm bilgiler (N)" (katlı; giriş, fiziksel,
 * duyusal listesi olduğu gibi) → eylemler. Boş kriterler yalnızca katlı bölümde görünür (2026-12-11).
 */
function KartGovdesi({ mekan, dizin, eslesme, bildir }) {
  const kimlik = useId()
  const [tumu, setTumu] = useState(false)
  // ?bildir=<filtre> (listedeki "Bu bilgiyi biliyorum"): form o ihtiyacın eksik bilgisiyle açık gelir.
  const [formHedefi, setFormHedefi] = useState(() => {
    const f = bildir && dizin.tanim.filtreBul(bildir)
    return f ? eksikBilgiHedefi(f, mekan, dizin) : null
  })
  const [eylem, setEylem] = useState(() => (bildir && dizin.tanim.filtreBul(bildir) ? 'bildirim' : null)) // 'bildirim' | 'hata' | 'ses' | null
  // Formu belirli bir kriterle açar; kapanınca odak açan düğmeye (donus) döner.
  const formuAc = (hedef) => {
    setFormHedefi(hedef)
    setEylem('bildirim')
  }
  const biliyorum = (filtre) => formuAc({ ...eksikBilgiHedefi(filtre, mekan, dizin), donus: document.activeElement })
  const tum = tumBilgiler(mekan, dizin)
  const girisler = tum.girisler
  const okuMekan = (ad) => dizin.alan('mekan', mekan.id, ad)
  const mekanSatiri = (k) => {
    const alan = okuMekan(k.anahtar)
    // Yoğun saat gürültüsünde sayısal ölçümden gelen notlar (dB sayısı gösterilmez).
    const notlar = k.anahtar === 'gurultu_yogun' ? gurultuNotlari(alan, okuMekan('gurultu_yogun_db')) : []
    return (
      <KriterSatiri key={k.anahtar} kriter={k} alan={alan} notlar={notlar}>
        <TeyitAlani nesne_turu="mekan" nesne_id={mekan.id} alan={alan} />
      </KriterSatiri>
    )
  }
  const girisBlogu = ({ giris, onerilen, kriterler }) => (
    <article key={giris.id} className={`giris-blogu${onerilen ? ' giris-onerilen' : ''}`} aria-labelledby={`giris-${giris.id}`}>
      <h4 id={`giris-${giris.id}`}>
        {giris.ad}
        {onerilen && <span className="onerilen"> — {METIN.kart.onerilenGiris}</span>}
      </h4>
      <KriterListesi
        liste={kriterler}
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
  )

  return (
    <div className="kart-govde">
      <KartOzeti
        mekan={mekan}
        dizin={dizin}
        eslesme={eslesme}
        bilgiEkle={() => formuAc(null)}
        biliyorum={biliyorum}
      />
      <BekleyenDogrulamalar mekan={mekan} girisler={girisler.map((x) => x.giris)} dizin={dizin} duzelt={formuAc} />
      <KartPratik mekan={mekan} dizin={dizin} />

      <button
        type="button"
        className="dugme dugme-ikincil tum-bilgiler-dugmesi"
        aria-expanded={tumu}
        aria-controls={`${kimlik}-tum`}
        onClick={() => setTumu(!tumu)}
      >
        <span aria-hidden="true">{tumu ? '▾' : '▸'}</span> {METIN.kart.ozet.tumBilgiler(tum.satir)}
      </button>
      <div id={`${kimlik}-tum`} className="tum-bilgiler" hidden={!tumu}>
        <p className="kart-alt">
          {mekanTuruEtiketi(mekan.tur)} · {METIN.harita.kat(mekan.kat)} · {METIN.kart.sonGuncelleme}:{' '}
          <time dateTime={sonGuncelleme(mekan, dizin)}>{tarihMetni(sonGuncelleme(mekan, dizin))}</time>
        </p>

        <section aria-labelledby="kart-giris">
          <h3 id="kart-giris">{METIN.kart.nasilGirilir}</h3>
          {girisler.length === 0 && <p>{METIN.kart.girisYok}</p>}
          {girisler.length > 0 && !girisler.some((x) => x.onerilen) && (
            <p className="kriter-uyari giris-uyarisi">{METIN.kart.dogrulanmisGirisYok}</p>
          )}
          {girisler.length > 0 && <Girisler girisler={girisler} blok={girisBlogu} />}
        </section>

        <section aria-labelledby="kart-fiziksel">
          <h3 id="kart-fiziksel">{METIN.kart.fiziksel}</h3>
          <KriterListesi liste={tum.fiziksel} satir={mekanSatiri} />
        </section>

        <section aria-labelledby="kart-duyusal">
          <h3 id="kart-duyusal">{METIN.kart.duyusal}</h3>
          <KriterListesi liste={tum.duyusal} satir={mekanSatiri} />
          <p className="ipucu">{METIN.kart.gurultuNotu}</p>
        </section>
      </div>

      <KartEylemleri
        mekan={mekan}
        girisler={girisler.map((x) => x.giris)}
        acik={eylem}
        setAcik={setEylem}
        formHedefi={formHedefi}
        setFormHedefi={setFormHedefi}
        kayitliGurultu={gurultuZamanlari(mekan, dizin).yogun}
      />
    </div>
  )
}

// Mobilde alttan açılan panel, masaüstünde sağ yan panel (SPEC §5.3).
// Açılınca odak başlığa taşınır; Esc ya da Kapat ile kapanır ve odak açan öğeye döner.
export default function MekanKarti() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { dizin } = useVeri()
  const [params] = useSearchParams()
  const baslikRef = useRef(null)
  const [acan] = useState(() => document.activeElement)

  const location = useLocation()
  const { search } = location
  // Listeden açıldıysa geri git (geri tuşu kartı yeniden açmasın); değilse liste kartın yerine geçer.
  const kapat = () => (geriGidilebilir(location) ? navigate(-1) : navigate({ pathname: '/', search }, { replace: true }))
  const kapatRef = useRef(kapat)
  useEffect(() => {
    kapatRef.current = kapat
  })
  const hazir = dizin != null

  // Doğrudan linkle açılışta başlık ancak veri gelince çizilir.
  useEffect(() => {
    baslikRef.current?.focus()
  }, [id, hazir])

  useEffect(() => {
    const tus = (e) => {
      if (e.key === 'Escape') kapatRef.current()
    }
    document.addEventListener('keydown', tus)
    return () => document.removeEventListener('keydown', tus)
  }, [])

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
  // Seçili ihtiyaçlara göre durum ve oran eslesme.js'ten.
  const filtreler = dizin.tanim.filtreleriCoz(params.get('f'))
  const eslesme = mekan && filtreler.length > 0 ? mekanEslesmesi(mekan, filtreler, dizin, dizin.tanim) : null

  return (
    <aside className="mekan-karti" aria-labelledby="kart-baslik">
      {/* "Kapat" kendi satırında ve panelin içinde yapışkan: başlık ne kadar uzun, yazı ne kadar
          büyük olursa olsun erişilebilir (K-2). */}
      <div className="kart-ust">
        <button type="button" className="dugme dugme-ikincil kapat-dugmesi" onClick={kapat}>
          <Ikon ad="kapat" boyut={20} /> {METIN.kart.kapat}
        </button>
      </div>
      <h2 id="kart-baslik" className="kart-baslik" ref={baslikRef} tabIndex={-1}>
        {mekan ? mekan.ad : METIN.kart.bulunamadi}
        {bina && (
          <span className="kart-bina">
            <span className="visually-hidden">, </span>
            {bina.ad}
          </span>
        )}
      </h2>
      {mekan && <KartGovdesi key={mekan.id} mekan={mekan} dizin={dizin} eslesme={eslesme} bildir={params.get('bildir')} />}
    </aside>
  )
}
