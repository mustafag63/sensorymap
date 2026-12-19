import { Suspense, lazy, useMemo, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { useVeri } from '../lib/veriBaglami.js'
import { eslesmeDizini } from '../lib/aralik.js'
import { sonuclariGrupla } from '../lib/eslesme.js'
import { amacaGore, kisiselSirala } from '../lib/kisiselSira.js'
import { karsilamayiGec, secimiAc, tercihKaydet } from '../lib/tercih.js'
import { useIhtiyaclar } from '../lib/useIhtiyaclar.js'
import { mekanAra } from '../lib/arama.js'
import { binaGecisi, kartGecisi } from '../lib/kartGecisi.js'
import { useDuyusalMod } from '../lib/duyusalMod.js'
import { useGenisEkran } from '../lib/useGenisEkran.js'
import { METIN } from '../sabitler.js'
import AramaKutusu from '../components/AramaKutusu.jsx'
import DurumEkrani from '../components/DurumEkrani.jsx'
import IhtiyacSecici from '../components/IhtiyacSecici.jsx'
import Ikon from '../components/Ikon.jsx'
import SecimCubugu from '../components/SecimCubugu.jsx'
import Sihirbaz from '../components/Sihirbaz.jsx'
import SonucListesi from '../components/SonucListesi.jsx'
import TercihOzeti, { BaglantiKopyala } from '../components/TercihOzeti.jsx'

// Leaflet yalnızca harita görünümü açılınca yüklenir (B-13); liste haritasız tam çalışır.
const Harita = lazy(() => import('../components/harita/Harita.jsx'))

// Parametreler çağrı anında okunur: hızlı ardışık tıklamada render'daki eski değer kullanılmasın.
const adres = () => new URLSearchParams(window.location.search)
const sayi = (v) => (v == null ? null : Number(v))

/**
 * Ana ekran: karşılama ya da seçim özeti → sonuçlar. Kişinin seçimi cihazda (lib/tercih.js), gerisi URL'de:
 * ?f=basamaksiz,sessiz (paylaşılan bağlantıdaki ihtiyaçlar; saklı seçimden önceliklidir) &q=kutuphane (arama) &g=harita (görünüm; varsayılan liste)
 * &hepsi=1 (Uygun değil açık) &b=<bina> &m=<mekân> (haritada seçili).
 */
export default function BulSayfasi() {
  const { dizin, yukleniyor, hata, yenile } = useVeri()
  const [params] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const genis = useGenisEkran()
  const tanim = dizin?.tanim
  const { filtreler, amac, baglanti, tercih, gecildi, secimAcik: acik } = useIhtiyaclar(tanim)
  const karsilama = !tercih && !gecildi && !baglanti
  // Duyusal modda harita hiç çizilmez; ?g=harita olsa da liste gösterilir.
  const [duyusal, duyusalAyarla] = useDuyusalMod()
  const harita = !duyusal && params.get('g') === 'harita'

  const guncelle = (degisiklik) => {
    const p = adres()
    for (const [k, v] of Object.entries(degisiklik)) {
      if (v) p.set(k, v)
      else p.delete(k)
    }
    const search = p.toString().replaceAll('%2C', ',') // virgüller okunaklı kalsın
    navigate({ pathname: '/', search: search ? `?${search}` : '' }, { replace: true })
  }
  const odaklan = (secici) => requestAnimationFrame(() => document.querySelector(secici)?.focus())
  // Kişinin kendi seçimi yalnızca cihazda durur; adreste bağlantıdan kalan ?f= varsa kaldırılır.
  const sec = (yeni) => {
    tercihKaydet({ amac, ihtiyaclar: filtreler, ...yeni })
    if (params.has('f')) guncelle({ f: null })
  }
  const degistir = (anahtar) =>
    sec({ ihtiyaclar: tanim.filtreleriCoz((filtreler.includes(anahtar) ? filtreler.filter((x) => x !== anahtar) : [...filtreler, anahtar]).join(',')) })
  const temizle = () => {
    sec({ ihtiyaclar: [] })
    odaklan('#tercih-degistir')
  }
  const kaldir = (anahtar) => {
    // Paylaşılan bağlantıya bakarken saklı seçim değişmez.
    if (baglanti && tercih) guncelle({ f: filtreler.filter((x) => x !== anahtar).join(',') })
    else degistir(anahtar)
    odaklan('#ozet-baslik')
  }
  const bitir = (secim) => {
    sec(secim)
    secimiAc(false)
    odaklan('#ozet-baslik')
  }
  const gec = () => {
    karsilamayiGec()
    odaklan('#ozet-baslik')
  }

  // Arama yalnızca listeyi daraltır; durum ve sıra eslesme.js / ihtiyac.js'ten. Kutudaki metin yerel
  // durumda tutulur (yazarken imleç kaymasın), URL'ye ?q= olarak yansır.
  const [arama, setArama] = useState(() => params.get('q') ?? '')
  const aramaDegistir = (v) => {
    setArama(v)
    guncelle({ q: v.trim() ? v : null })
  }
  const aramaVar = arama.trim() !== ''
  const bulunan = useMemo(() => (dizin ? mekanAra(dizin.mekanlar, arama, dizin) : []), [dizin, arama])
  const gorunur = useMemo(() => (aramaVar ? new Set(bulunan.map((m) => m.id)) : null), [aramaVar, bulunan])
  const git = (gecis, id) => {
    const { to, ...secenek } = gecis(id, { ...location, search: window.location.search })
    navigate(to, secenek)
  }

  const gruplar = useMemo(
    () => (dizin && filtreler.length > 0 ? kisiselSirala(sonuclariGrupla(bulunan, filtreler, eslesmeDizini(dizin), dizin.tanim), { amac, dizin }) : null),
    [dizin, bulunan, filtreler, amac],
  )
  const amacGruplari = useMemo(() => (dizin && !gruplar ? amacaGore(bulunan, amac, dizin) : null), [dizin, gruplar, bulunan, amac])
  // Haritadaki işaretçiler ve alt sayfa için: mekân → { sonuc, ozet }.
  const sonuclar = useMemo(() => new Map(gruplar ? Object.entries(gruplar).flatMap(([sonuc, l]) => l.map((o) => [o.mekan.id, { sonuc, ozet: o.ozet }])) : []), [gruplar])
  const secimAcik = acik && !karsilama && !(baglanti && tercih)
  const [vurgulu, setVurgulu] = useState(null)

  const liste = (
    <SonucListesi
      dizin={dizin}
      mekanlar={bulunan}
      filtreler={filtreler}
      gruplar={gruplar}
      amac={amac}
      amacGruplari={amacGruplari}
      hepsi={params.get('hepsi') === '1'}
      hepsiSec={(h) => guncelle({ hepsi: h ? '1' : null })}
      kaldir={kaldir}
      vurgula={harita ? setVurgulu : undefined}
    />
  )

  return (
    <div className={`bul-sayfasi${harita ? ' bul-haritali' : ''}`}>
      <div className="bul-secim">
        {tanim && karsilama && <Sihirbaz tanim={tanim} bitir={bitir} gec={gec} />}
        {tanim && !karsilama && (
          <>
            <TercihOzeti
              adlar={[...filtreler.map((f) => METIN.ihtiyac.kisaAd(tanim.filtreBul(f))), ...(amac && amac !== 'farketmez' ? [METIN.amac.adlar[amac]] : [])]}
              baglanti={baglanti}
              tercihVar={tercih != null}
              acik={acik}
              acKapat={() => secimiAc(!acik)}
              sihirbaziAc={() => {
                karsilamayiGec(false)
                odaklan('#sihirbaz-baslik')
              }}
              kendineDon={() => {
                guncelle({ f: null })
                odaklan('#ozet-baslik')
              }}
            />
            {secimAcik && (
              <>
                <IhtiyacSecici id="tercih-secimi" tanim={tanim} secili={filtreler} degistir={degistir} amac={amac} amacSec={(a) => sec({ amac: a })} />
                <BaglantiKopyala filtreler={filtreler} />
              </>
            )}
          </>
        )}
        {!tanim && <h1>{METIN.sihirbaz.baslik}</h1>}
        <AramaKutusu
          deger={arama}
          degistir={aramaDegistir}
          temizle={() => {
            aramaDegistir('')
            document.getElementById('arama-kutusu')?.focus()
          }}
          sayi={aramaVar ? bulunan.length : null}
          dizin={dizin}
          mekanSec={(id) => git(kartGecisi, id)}
          binaSec={(id) => git(binaGecisi, id)}
        />
      </div>

      {secimAcik && <SecimCubugu secili={filtreler.length} mekanSayisi={bulunan.length} temizle={temizle} />}

      <div id="sonuclar" className="sonuc-sutunu" tabIndex={-1} aria-label={METIN.liste.baslik} role="region">
        {duyusal ? (
          <div className="duyusal-notu">
            <p>{METIN.duyusal.haritaGizli}</p>
            <button type="button" className="dugme dugme-ikincil" onClick={() => duyusalAyarla(false)}>
              {METIN.duyusal.kapat}
            </button>
          </div>
        ) : (
          <div className="gorunum-secici" role="group" aria-label={METIN.filtre.gorunum}>
            <button type="button" aria-pressed={!harita} onClick={() => guncelle({ g: null, b: null, m: null })}>
              <Ikon ad="liste" boyut={20} /> {METIN.filtre.listeGorunumu}
            </button>
            <button type="button" aria-pressed={harita} onClick={() => guncelle({ g: 'harita' })}>
              <Ikon ad="harita" boyut={20} /> {METIN.filtre.haritaGorunumu}
            </button>
          </div>
        )}
        <p className="visually-hidden" aria-live="polite">
          {gruplar ? METIN.liste.sonucOzeti(bulunan.length, gruplar.uygun.length) : amacGruplari ? METIN.liste.amacOzeti(bulunan.length) : ''}
        </p>
        {!dizin && <DurumEkrani yukleniyor={yukleniyor} hata={hata} yenile={yenile} />}
        {dizin && !harita && liste}
        {dizin && harita && (
          <div className="harita-duzeni">
            {/* Geniş ekranda liste haritanın yanında; dar ekranda bir dokunuş ötede (Liste). */}
            {genis && liste}
            <Suspense fallback={<p className="durum-mesaji">{METIN.harita.yukleniyor}</p>}>
              <Harita
                dizin={dizin}
                sonuclar={sonuclar}
                gorunur={gorunur}
                vurgulu={vurgulu}
                seciliBina={sayi(params.get('b'))}
                seciliMekan={sayi(params.get('m'))}
                sec={(bina, mekan) => guncelle({ b: bina, m: mekan })}
                genis={genis}
              />
            </Suspense>
          </div>
        )}
      </div>
    </div>
  )
}
