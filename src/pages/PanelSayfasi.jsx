import { useCallback, useEffect, useId, useState } from 'react'
import { ekipCikisi, ekipGirisi, ekipOturumu, ornekVeriModu, sifreDegistir } from '../lib/veri.js'
import { useVeri } from '../lib/veriBaglami.js'
import { METIN } from '../sabitler.js'
import { useSayfaBasligi } from '../lib/useSayfaBasligi.js'
import KayitDuzenleme from '../components/panel/KayitFormu.jsx'
import PanelHaritasi from '../components/panel/PanelHaritasi.jsx'
import { BekleyenListesi, HataListesi } from '../components/panel/PanelListeleri.jsx'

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

// secim: 'yeni:<tablo>' | 'yeni:<tablo>:<binaId>' | '<tablo>:<id>'
function KayitDuzenleyici() {
  const { dizin } = useVeri()
  const kimlik = useId()
  const [secim, setSecim] = useState('yeni:binalar')
  const [mesaj, setMesaj] = useState('')
  const [bas, ikinci, ucuncu] = secim.split(':')
  const yeni = bas === 'yeni'
  const gercekTablo = yeni ? ikinci : bas
  const mevcut = yeni ? null : dizin[gercekTablo].find((x) => x.id === Number(ikinci))
  const varsayilanBina = yeni && ucuncu ? Number(ucuncu) : undefined

  const ac = useCallback(
    (yeniSecim, yeniMesaj = '') => {
      setSecim(yeniSecim)
      setMesaj(typeof yeniMesaj === 'string' ? yeniMesaj : '')
      // Form haritanın altında; açılan kaydın başına kaydır.
      requestAnimationFrame(() => document.getElementById(`${kimlik}-secim`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
    },
    [kimlik],
  )

  return (
    <>
      <PanelHaritasi secim={secim} sec={ac} />
      <div className="form-alani">
        <label htmlFor={`${kimlik}-secim`}>{METIN.panel.kayitSec}</label>
        <select id={`${kimlik}-secim`} value={secim} onChange={(e) => ac(e.target.value)}>
          <optgroup label={METIN.panel.yeniKayit}>
            <option value="yeni:binalar">{METIN.panel.yeniBina}</option>
            <option value="yeni:girisler">{METIN.panel.yeniGiris}</option>
            <option value="yeni:mekanlar">{METIN.panel.yeniMekan}</option>
            {varsayilanBina && (
              <option value={secim}>
                {`${secim.startsWith('yeni:girisler') ? METIN.panel.yeniGiris : METIN.panel.yeniMekan} (${dizin.bina(varsayilanBina)?.ad ?? ''})`}
              </option>
            )}
          </optgroup>
          {['binalar', 'girisler', 'mekanlar'].map((t) => (
            <optgroup key={t} label={METIN.panel[t]}>
              {dizin[t].map((x) => (
                <option key={x.id} value={`${t}:${x.id}`}>
                  {t === 'binalar' ? x.ad : `${x.ad} (${dizin.bina(x.bina_id)?.ad ?? ''})`}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>
      <p className="basari-mesaji" role="status">
        {mesaj}
      </p>
      <KayitDuzenleme
        key={secim}
        tablo={gercekTablo}
        mevcut={mevcut}
        varsayilanBina={varsayilanBina}
        ac={ac}
        kaydedildi={(t, id) => ac(`${t}:${id}`, METIN.kaydedildi)}
        silindi={() => ac('yeni:binalar', METIN.panel.silindi)}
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
const BOLUMLER = ['kayitlar', 'hatalar', 'bekleyen', ...(ornekVeriModu ? [] : ['sifre'])]
const sekmeAdi = (b) => (b === 'sifre' ? METIN.panel.sifreDegisimi.sekme : METIN.panel.sekmeler[b])

export default function PanelSayfasi() {
  useSayfaBasligi(METIN.panel.baslik)
  const { dizin } = useVeri()
  const [oturum, setOturum] = useState(null)
  const [bolum, setBolum] = useState('kayitlar')

  const oturumuYukle = () => ekipOturumu().then(setOturum)
  useEffect(() => {
    let iptal = false
    ekipOturumu().then((o) => !iptal && setOturum(o))
    return () => {
      iptal = true
    }
  }, [])

  const cikis = async () => {
    await ekipCikisi()
    await oturumuYukle()
  }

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
              <button key={b} type="button" className="dugme dugme-kucuk" aria-pressed={bolum === b} onClick={() => setBolum(b)}>
                {sekmeAdi(b)}
              </button>
            ))}
          </div>
          <section aria-labelledby="panel-bolum-baslik">
            <h2 id="panel-bolum-baslik">{sekmeAdi(bolum)}</h2>
            {bolum === 'kayitlar' && <KayitDuzenleyici />}
            {bolum === 'hatalar' && <HataListesi />}
            {bolum === 'bekleyen' && <BekleyenListesi />}
            {bolum === 'sifre' && <SifreFormu />}
          </section>
        </>
      )}
    </div>
  )
}
