import { Suspense, lazy, useMemo, useState } from 'react'
import { Outlet, useLocation, useMatch, useNavigate, useSearchParams } from 'react-router'
import { useVeri } from '../lib/veriBaglami.js'
import { sonuclariGrupla } from '../lib/eslesme.js'
import { sonuclariSirala } from '../lib/ihtiyac.js'
import { mekanAra } from '../lib/arama.js'
import { binaGecisi, kartGecisi } from '../lib/kartGecisi.js'
import { useDuyusalMod } from '../lib/duyusalMod.js'
import { METIN } from '../sabitler.js'
import IhtiyacSecici from '../components/IhtiyacSecici.jsx'
import SonucListesi from '../components/SonucListesi.jsx'
import Ikon from '../components/Ikon.jsx'
import GirisBandi from '../components/GirisBandi.jsx'
import AramaKutusu from '../components/AramaKutusu.jsx'

// Leaflet yalnızca harita görünümü açılınca yüklenir (B-13); liste haritasız tam çalışır.
const Harita = lazy(() => import('../components/harita/Harita.jsx'))

// Mobilde ihtiyaç listesi uzun: sonuçlara atlayıp odağı oraya taşır.
function sonuclaraGec(e) {
  e.preventDefault()
  const hedef = document.getElementById('sonuclar')
  hedef?.focus()
  hedef?.scrollIntoView({ block: 'start' })
}

// URL: ?f=basamaksiz,sessiz (filtreler) &q=kutuphane (arama) &g=harita (görünüm; varsayılan liste) &hepsi=1 (uygun olmayanlar)
export default function HaritaSayfasi() {
  const { dizin, yukleniyor, hata } = useVeri()
  const [params] = useSearchParams()
  const location = useLocation()
  const { pathname } = location
  const navigate = useNavigate()
  const fParam = params.get('f')
  const tanim = dizin?.tanim
  // Veri gelmeden filtre bilinmez; arşivlenmiş ya da bilinmeyen filtre URL'de olsa da yok sayılır.
  const filtreler = useMemo(() => (tanim ? tanim.filtreleriCoz(fParam) : []), [tanim, fParam])
  // Ana akış liste: her ekranda varsayılan Liste, harita ikinci planda (?g=harita).
  // Duyusal modda harita hiç çizilmez; ?g=harita olsa da liste gösterilir.
  const [duyusal, duyusalAyarla] = useDuyusalMod()
  const liste = duyusal || params.get('g') !== 'harita'
  const hepsi = params.get('hepsi') === '1'

  // Açık kart kapanmasın diye yol korunur; virgüller okunaklı kalsın diye kodlanmaz.
  // Parametreler çağrı anında okunur: hızlı ardışık tıklamada render'daki eski değer kullanılmasın.
  const guncelle = (degisiklik) => {
    const p = new URLSearchParams(window.location.search)
    for (const [k, v] of Object.entries(degisiklik)) {
      if (v) p.set(k, v)
      else p.delete(k)
    }
    const search = p.toString().replaceAll('%2C', ',')
    navigate({ pathname, search: search ? `?${search}` : '' }, { replace: true })
  }

  const degistir = (anahtar) => {
    const simdiki = tanim.filtreleriCoz(new URLSearchParams(window.location.search).get('f'))
    const yeni = simdiki.includes(anahtar) ? simdiki.filter((x) => x !== anahtar) : [...simdiki, anahtar]
    guncelle({ f: tanim.filtreleriCoz(yeni.join(',')).join(',') })
  }

  // Arama yalnızca listeyi daraltır; durum ve sıra yine eslesme.js / ihtiyac.js'ten.
  // Kutudaki metin yerel durumda tutulur (yazarken imleç kaymasın), URL'ye ?q= olarak yansır.
  const [arama, setArama] = useState(() => params.get('q') ?? '')
  const aramaDegistir = (v) => {
    setArama(v)
    guncelle({ q: v.trim() ? v : null })
  }
  const aramaVar = arama.trim() !== ''
  const bulunan = useMemo(() => (dizin ? mekanAra(dizin.mekanlar, arama, dizin) : []), [dizin, arama])
  const gorunur = useMemo(() => (aramaVar ? new Set(bulunan.map((m) => m.id)) : null), [aramaVar, bulunan])
  // Açık kartın mekânı: haritada o mekâna yakınlaşılır.
  const kartEslesmesi = useMatch('/mekan/:id')
  const secili = kartEslesmesi ? Number(kartEslesmesi.params.id) : null
  const binaEslesmesi = useMatch('/bina/:id')
  const panelAcik = secili != null || binaEslesmesi != null

  const gruplar = useMemo(() => (dizin ? sonuclariGrupla(bulunan, filtreler, dizin, dizin.tanim) : null), [dizin, bulunan, filtreler])
  const sirali = useMemo(() => (gruplar && filtreler.length > 0 ? sonuclariSirala(gruplar) : null), [gruplar, filtreler])
  const sonuclar = useMemo(() => {
    const m = new Map()
    if (gruplar) for (const [sonuc, ogeler] of Object.entries(gruplar)) for (const o of ogeler) m.set(o.mekan.id, sonuc)
    return m
  }, [gruplar])

  return (
    <div className="harita-sayfasi">
      <GirisBandi
        arama={
          <AramaKutusu
            deger={arama}
            degistir={aramaDegistir}
            temizle={() => {
              aramaDegistir('')
              document.getElementById('arama-kutusu')?.focus()
            }}
            sayi={aramaVar ? bulunan.length : null}
            dizin={dizin}
            // Mekân önerisi: kart açılır (haritadaysa HaritaOdagi o mekâna yakınlaşır).
            mekanSec={(id) => {
              const { to, ...secenek } = kartGecisi(id, { ...location, search: window.location.search })
              navigate(to, secenek)
            }}
            // Bina önerisi: bina paneli açılır (önerilen giriş, diğer girişler, mekânlar; K-4).
            binaSec={(id) => {
              const { to, ...secenek } = binaGecisi(id, { ...location, search: window.location.search })
              navigate(to, secenek)
            }}
          />
        }
      />
      <div className={`harita-govde${panelAcik ? ' kart-acik' : ''}`}>
        <div className="ihtiyac-sutunu">
          <IhtiyacSecici
            secili={filtreler}
            degistir={degistir}
            temizle={() => guncelle({ f: null })}
            sonu={
              <a href="#sonuclar" className="sonuclara-gec" onClick={sonuclaraGec}>
                {METIN.ihtiyac.sonuclaraGec}
              </a>
            }
          />
        </div>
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
              <button type="button" className="dugme" aria-pressed={liste} onClick={() => guncelle({ g: null })}>
                <Ikon ad="liste" /> {METIN.filtre.listeGorunumu}
              </button>
              <button type="button" className="dugme" aria-pressed={!liste} onClick={() => guncelle({ g: 'harita' })}>
                <Ikon ad="harita" /> {METIN.filtre.haritaGorunumu}
              </button>
            </div>
          )}
          <p className="visually-hidden" aria-live="polite">
            {filtreler.length > 0 && gruplar
              ? METIN.liste.sonucOzeti(gruplar.uygun.length, gruplar.eksik.length, gruplar.uygun_degil.length)
              : ''}
          </p>
          {yukleniyor && <p className="durum-mesaji">{METIN.yukleniyor}</p>}
          {hata && (
            <p className="durum-mesaji hata-mesaji" role="alert">
              {METIN.veriHatasi}
            </p>
          )}
          {dizin && (
            <div className="harita-alani">
              {liste ? (
                <SonucListesi
                  dizin={dizin}
                  mekanlar={bulunan}
                  aramaVar={aramaVar}
                  seciliSayisi={filtreler.length}
                  gruplar={sirali}
                  hepsi={hepsi}
                  hepsiSec={(h) => guncelle({ hepsi: h ? '1' : null })}
                  temizle={() => guncelle({ f: null })}
                />
              ) : (
                <Suspense fallback={<p className="durum-mesaji">{METIN.harita.yukleniyor}</p>}>
                  <Harita dizin={dizin} sonuclar={sonuclar} gorunur={gorunur} secili={secili} />
                </Suspense>
              )}
            </div>
          )}
        </div>
        {/* Kart / bina paneli: masaüstünde sonuçların yanında üçüncü sütun, mobilde tam ekran panel. */}
        {dizin && <Outlet />}
      </div>
    </div>
  )
}
