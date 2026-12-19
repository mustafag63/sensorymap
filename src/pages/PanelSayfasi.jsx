import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { ekipCikisi, ekipGirisi, ekipOturumu, ornekVeriModu, sifreDegistir } from '../lib/veri.js'
import { useVeri } from '../lib/veriBaglami.js'
import { METIN } from '../sabitler.js'
import { useSayfaBasligi } from '../lib/useSayfaBasligi.js'
import Ikon from '../components/Ikon.jsx'
import KayitDuzenleme from '../components/panel/KayitFormu.jsx'
import KayitListesi from '../components/panel/KayitListesi.jsx'
import KriterYonetimi from '../components/panel/KriterYonetimi.jsx'
import FiltreYonetimi from '../components/panel/FiltreYonetimi.jsx'
import PanelHaritasi from '../components/panel/PanelHaritasi.jsx'
import EtiketYonetimi from '../components/panel/EtiketYonetimi.jsx'
import ToplulukKaydi from '../components/panel/ToplulukKaydi.jsx'
import { HataListesi } from '../components/panel/PanelListeleri.jsx'

// Hesaplar Supabase'de elle açılır; kayıt formu yoktur (SPEC §5.4).
function GirisFormu({ girdi }) {
  const kimlik = useId()
  const [eposta, setEposta] = useState('')
  const [sifre, setSifre] = useState('')
  const [hata, setHata] = useState(null)

  const gonder = async (e) => {
    e.preventDefault()
    try {
      await ekipGirisi(eposta, sifre)
      girdi()
    } catch (err) {
      setHata(err.message)
    }
  }

  return (
    <form className="giris-formu" onSubmit={gonder}>
      <h2>{METIN.panel.girisBaslik}</h2>
      <div className="form-alani">
        <label htmlFor={`${kimlik}-eposta`}>{METIN.panel.eposta}</label>
        <input id={`${kimlik}-eposta`} type="email" autoComplete="username" value={eposta} onChange={(e) => setEposta(e.target.value)} required />
      </div>
      <div className="form-alani">
        <label htmlFor={`${kimlik}-sifre`}>{METIN.panel.sifre}</label>
        <input id={`${kimlik}-sifre`} type="password" autoComplete="current-password" value={sifre} onChange={(e) => setSifre(e.target.value)} required />
      </div>
      {hata && (
        <p className="hata-mesaji" role="alert">
          {hata}
        </p>
      )}
      <button type="submit" className="dugme">
        {METIN.panel.girisYap}
      </button>
    </form>
  )
}

// Kaydedilmemiş değişiklik varken başka kayda ya da bölüme geçmeden önce sorar.
// Form kirliBildir(true/false) ile durumunu bildirir; koru(eylem) gerekirse onay ister.
function useKaydedilmemisKoruma() {
  const kirliRef = useRef(false)
  const [bekleyen, setBekleyen] = useState(null)
  const kirliBildir = useCallback((k) => {
    kirliRef.current = k
  }, [])
  const koru = useCallback((eylem) => (kirliRef.current ? setBekleyen(() => eylem) : eylem()), [])

  // Sekme kapanırken ya da sayfa yenilenirken tarayıcının kendi uyarısı.
  useEffect(() => {
    const uyar = (e) => {
      if (kirliRef.current) e.preventDefault()
    }
    window.addEventListener('beforeunload', uyar)
    return () => window.removeEventListener('beforeunload', uyar)
  }, [])

  const at = () => {
    kirliRef.current = false
    setBekleyen(null)
    bekleyen()
  }
  return { kirliBildir, koru, uyari: bekleyen && <KirliUyarisi at={at} kal={() => setBekleyen(null)} /> }
}

// Erişilebilir kalıcı iletişim kutusu (<dialog>): odak içeride kalır, Esc "kal" demektir.
function KirliUyarisi({ at, kal }) {
  const ref = useRef(null)
  useEffect(() => {
    const d = ref.current
    const onceki = document.activeElement // kapanınca odak buraya döner
    if (!d.open) d.showModal()
    return () => {
      if (d.open) d.close()
      if (onceki?.isConnected) onceki.focus()
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className="kirli-uyarisi"
      aria-labelledby="kirli-baslik"
      aria-describedby="kirli-metin"
      onCancel={(e) => {
        e.preventDefault()
        kal()
      }}
    >
      <h2 id="kirli-baslik">
        <Ikon ad="uyari" />
        {METIN.panel.kirliBaslik}
      </h2>
      <p id="kirli-metin">{METIN.panel.kirliMetin}</p>
      <div className="dugme-grubu">
        <button type="button" className="dugme" onClick={kal} autoFocus>
          {METIN.panel.kirliKal}
        </button>
        <button type="button" className="dugme dugme-tehlike" onClick={at}>
          {METIN.panel.kirliAt}
        </button>
      </div>
    </dialog>
  )
}

function kayitBasligi(dizin, secim) {
  const [bas, ikinci, ucuncu] = secim.split(':')
  const P = METIN.panel
  if (bas === 'yeni') {
    const yeniAd = { binalar: P.yeniBina, girisler: P.yeniGiris, mekanlar: P.yeniMekan }[ikinci]
    return ucuncu ? `${yeniAd} (${dizin.bina(Number(ucuncu))?.ad ?? ''})` : yeniAd
  }
  const kayit = dizin[bas]?.find((x) => x.id === Number(ikinci))
  if (!kayit) return ''
  const bina = bas === 'binalar' ? '' : ` (${dizin.bina(kayit.bina_id)?.ad ?? ''})`
  return P.duzenlenen(P.turEtiketi[bas], `${kayit.ad}${bina}`)
}

// secim: 'yeni:<tablo>' | 'yeni:<tablo>:<binaId>' | '<tablo>:<id>'
function KayitDuzenleyici({ koru, kirliBildir }) {
  const { dizin } = useVeri()
  const kimlik = useId()
  const [secim, setSecim] = useState('yeni:binalar')
  const [surum, setSurum] = useState(0) // kayıttan sonra formu yeni değerlerle yeniden kurmak için
  const [mesaj, setMesaj] = useState('')
  const [bas, ikinci, ucuncu] = secim.split(':')
  const yeni = bas === 'yeni'
  const gercekTablo = yeni ? ikinci : bas
  const mevcut = yeni ? null : dizin[gercekTablo].find((x) => x.id === Number(ikinci))
  const varsayilanBina = yeni && ucuncu ? Number(ucuncu) : undefined

  const gec = useCallback(
    (yeniSecim, yeniMesaj = '') => {
      setSecim(yeniSecim)
      setSurum((n) => n + 1)
      setMesaj(typeof yeniMesaj === 'string' ? yeniMesaj : '')
      // Form haritanın ve listenin altında; açılan kaydın başlığına odaklan ve kaydır.
      requestAnimationFrame(() => {
        const baslik = document.getElementById(`${kimlik}-baslik`)
        baslik?.focus({ preventScroll: true })
        baslik?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      })
    },
    [kimlik],
  )
  // Kullanıcının başka kayda geçmesi: kaydedilmemiş değişiklik varsa önce sorulur.
  const ac = useCallback((yeniSecim) => yeniSecim !== secim && koru(() => gec(yeniSecim)), [koru, gec, secim])

  return (
    <>
      <div className="panel-bulucu">
        <PanelHaritasi secim={secim} sec={ac} />
        <KayitListesi secim={secim} sec={ac} />
      </div>
      <div className="dugme-grubu yeni-kayit-dugmeleri" role="group" aria-label={METIN.panel.yeniKayit}>
        <button type="button" className="dugme dugme-ikincil dugme-kucuk" onClick={() => ac('yeni:binalar')}>
          + {METIN.panel.yeniBina}
        </button>
        <button type="button" className="dugme dugme-ikincil dugme-kucuk" onClick={() => ac('yeni:girisler')}>
          + {METIN.panel.yeniGiris}
        </button>
        <button type="button" className="dugme dugme-ikincil dugme-kucuk" onClick={() => ac('yeni:mekanlar')}>
          + {METIN.panel.yeniMekan}
        </button>
      </div>
      <h3 id={`${kimlik}-baslik`} className="duzenlenen-baslik" tabIndex={-1}>
        {kayitBasligi(dizin, secim)}
      </h3>
      <p className="basari-mesaji" role="status">
        {mesaj}
      </p>
      <KayitDuzenleme
        key={`${secim}#${surum}`}
        tablo={gercekTablo}
        mevcut={mevcut}
        varsayilanBina={varsayilanBina}
        ac={ac}
        kirliBildir={kirliBildir}
        kaydedildi={(t, id) => gec(`${t}:${id}`, METIN.kaydedildi)}
        silindi={() => gec('yeni:binalar', METIN.panel.silindi)}
      />
    </>
  )
}

const SIFRE_EN_AZ = 8

function SifreFormu() {
  const kimlik = useId()
  const m = METIN.panel.sifreDegisimi
  const [mevcut, setMevcut] = useState('')
  const [yeni, setYeni] = useState('')
  const [tekrar, setTekrar] = useState('')
  const [hata, setHata] = useState(null)
  const [mesaj, setMesaj] = useState('')
  const [gonderiliyor, setGonderiliyor] = useState(false)

  const gonder = async (e) => {
    e.preventDefault()
    setMesaj('')
    if (yeni.length < SIFRE_EN_AZ) return setHata(m.kisa)
    if (yeni !== tekrar) return setHata(m.eslesmiyor)
    if (yeni === mevcut) return setHata(m.ayni)
    setHata(null)
    setGonderiliyor(true)
    try {
      await sifreDegistir(mevcut, yeni)
      setMevcut('')
      setYeni('')
      setTekrar('')
      setMesaj(m.basarili)
    } catch (err) {
      setHata(err.message)
    } finally {
      setGonderiliyor(false)
    }
  }

  const alan = (ad, etiket, deger, degistir, autoComplete, ipucu) => (
    <div className="form-alani">
      <label htmlFor={`${kimlik}-${ad}`}>{etiket}</label>
      <input
        id={`${kimlik}-${ad}`}
        type="password"
        autoComplete={autoComplete}
        value={deger}
        onChange={(e) => degistir(e.target.value)}
        minLength={ad === 'mevcut' ? undefined : SIFRE_EN_AZ}
        aria-describedby={ipucu ? `${kimlik}-ipucu` : undefined}
        required
      />
      {ipucu && (
        <p id={`${kimlik}-ipucu`} className="ipucu">
          {ipucu}
        </p>
      )}
    </div>
  )

  return (
    <form className="giris-formu" onSubmit={gonder} noValidate>
      {alan('mevcut', m.mevcut, mevcut, setMevcut, 'current-password')}
      {alan('yeni', m.yeni, yeni, setYeni, 'new-password', m.ipucu)}
      {alan('tekrar', m.yeniTekrar, tekrar, setTekrar, 'new-password')}
      {hata && (
        <p className="hata-mesaji" role="alert">
          {hata}
        </p>
      )}
      <p className="basari-mesaji" role="status">
        {mesaj}
      </p>
      <button type="submit" className="dugme" disabled={gonderiliyor}>
        {m.kaydet}
      </button>
    </form>
  )
}

// Örnek veri modunda hesap olmadığı için şifre bölümü gösterilmez.
const BOLUMLER = ['kayitlar', 'kriterler', 'filtreler', 'etiketler', 'degisiklikler', 'hatalar', ...(ornekVeriModu ? [] : ['sifre'])]
const sekmeAdi = (b) => (b === 'sifre' ? METIN.panel.sifreDegisimi.sekme : METIN.panel.sekmeler[b])

export default function PanelSayfasi() {
  useSayfaBasligi(METIN.panel.baslik)
  const { dizin } = useVeri()
  const [oturum, setOturum] = useState(null)
  const [bolum, setBolum] = useState('kayitlar')
  const { kirliBildir, koru, uyari } = useKaydedilmemisKoruma()

  const oturumuYukle = () => ekipOturumu().then(setOturum)
  useEffect(() => {
    let iptal = false
    ekipOturumu().then((o) => !iptal && setOturum(o))
    return () => {
      iptal = true
    }
  }, [])

  const cikis = () =>
    koru(async () => {
      await ekipCikisi()
      await oturumuYukle()
    })

  return (
    <div className="metin-sayfasi panel-sayfasi">
      <h1>{METIN.panel.baslik}</h1>
      {ornekVeriModu && (
        <p className="uyari-kutusu" role="note">
          <strong>{METIN.panel.ornekUyari}</strong>
        </p>
      )}
      {!oturum || !dizin ? (
        <p>{METIN.yukleniyor}</p>
      ) : !oturum.girisYapildi ? (
        <GirisFormu girdi={oturumuYukle} />
      ) : !oturum.ekip ? (
        <>
          <p className="hata-mesaji" role="alert">
            {METIN.panel.ekipDegil}
          </p>
          <button type="button" className="dugme dugme-ikincil" onClick={cikis}>
            {METIN.panel.cikis}
          </button>
        </>
      ) : (
        <>
          {!ornekVeriModu && (
            <p className="panel-oturum">
              {oturum.eposta}{' '}
              <button type="button" className="dugme dugme-ikincil dugme-kucuk" onClick={cikis}>
                {METIN.panel.cikis}
              </button>
            </p>
          )}
          <div className="bolum-secici" role="group" aria-label={METIN.panel.bolumler}>
            {BOLUMLER.map((b) => (
              <button key={b} type="button" className="dugme dugme-kucuk" aria-pressed={bolum === b} onClick={() => b !== bolum && koru(() => setBolum(b))}>
                {sekmeAdi(b)}
              </button>
            ))}
          </div>
          <section aria-labelledby="panel-bolum-baslik">
            <h2 id="panel-bolum-baslik">{sekmeAdi(bolum)}</h2>
            {bolum === 'kayitlar' && <KayitDuzenleyici koru={koru} kirliBildir={kirliBildir} />}
            {bolum === 'kriterler' && <KriterYonetimi koru={koru} kirliBildir={kirliBildir} />}
            {bolum === 'filtreler' && <FiltreYonetimi koru={koru} kirliBildir={kirliBildir} />}
            {bolum === 'etiketler' && <EtiketYonetimi koru={koru} kirliBildir={kirliBildir} />}
            {bolum === 'degisiklikler' && <ToplulukKaydi />}
            {bolum === 'hatalar' && <HataListesi />}
            {bolum === 'sifre' && <SifreFormu />}
          </section>
          {uyari}
        </>
      )}
    </div>
  )
}
