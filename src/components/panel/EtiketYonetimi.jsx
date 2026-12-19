import { useEffect, useId, useRef, useState } from 'react'
import { etiketKaydet } from '../../lib/veri.js'
import { useVeri } from '../../lib/veriBaglami.js'
import { anahtarUret } from '../../lib/tanimKorumasi.js'
import { METIN } from '../../sabitler.js'
import SonDegisiklikler from './SonDegisiklikler.jsx'

const T = METIN.panel.tanim
const E = METIN.panel.etiketler

function EtiketFormu({ mevcut, kapat, kirliBildir }) {
  const { dizin, yenile } = useVeri()
  const kimlik = useId()
  const baslikRef = useRef(null)
  const [baslangic] = useState(
    () => mevcut ?? { anahtar: '', etiket: '', nesne: 'mekan', itiraz: null, aktif: true, sira: Math.max(0, ...dizin.etiketTanimlari.map((e) => e.sira)) + 10 },
  )
  const [t, setT] = useState(baslangic)
  const [hata, setHata] = useState(null)
  const [kaydediliyor, setKaydediliyor] = useState(false)
  const kirli = JSON.stringify(t) !== JSON.stringify(baslangic)
  const degis = (ek) => setT((x) => ({ ...x, ...ek }))

  useEffect(() => baslikRef.current?.focus(), [])
  useEffect(() => {
    kirliBildir(kirli && !kaydediliyor)
  }, [kirli, kaydediliyor, kirliBildir])
  useEffect(() => () => kirliBildir(false), [kirliBildir])

  const kriterler = dizin.tanim.kriterler.filter((k) => k.nesne === t.nesne && k.tip === 'secim' && !k.yalnizEkip)
  const kriter = t.itiraz && dizin.tanim.kriterBul(t.itiraz.alan)

  const kaydet = async (e) => {
    e.preventDefault()
    const etiket = t.etiket.trim()
    if (!etiket) return setHata(E.hata.uzunluk)
    setHata(null)
    setKaydediliyor(true)
    try {
      await etiketKaydet({ ...t, etiket, anahtar: mevcut?.anahtar ?? anahtarUret(etiket) }, { yeni: !mevcut })
      await yenile()
      kapat(T.kaydedildi(etiket))
    } catch (err) {
      setHata(err.message)
      setKaydediliyor(false)
    }
  }

  return (
    <form className="tanim-formu" onSubmit={kaydet} noValidate aria-labelledby={`${kimlik}-baslik`}>
      <h3 id={`${kimlik}-baslik`} ref={baslikRef} tabIndex={-1}>
        {mevcut ? E.duzenleBaslik(mevcut.etiket) : E.yeniBaslik}
      </h3>
      <div className="form-alani">
        <label htmlFor={`${kimlik}-etiket`}>{T.etiket}</label>
        <input id={`${kimlik}-etiket`} type="text" maxLength={60} value={t.etiket} onChange={(e) => degis({ etiket: e.target.value })} aria-describedby={`${kimlik}-ipucu`} required />
        <p id={`${kimlik}-ipucu`} className="ipucu">{E.etiketIpucu}</p>
      </div>
      <div className="form-alani">
        <label htmlFor={`${kimlik}-nesne`}>{T.nesneSec}</label>
        <select id={`${kimlik}-nesne`} value={t.nesne} disabled={!!mevcut} onChange={(e) => degis({ nesne: e.target.value, itiraz: null })}>
          {['mekan', 'giris'].map((n) => <option key={n} value={n}>{T.nesne[n]}</option>)}
        </select>
      </div>
      <div className="form-alani">
        <label htmlFor={`${kimlik}-itiraz`}>{E.itiraz}</label>
        <select
          id={`${kimlik}-itiraz`}
          value={t.itiraz?.alan ?? ''}
          onChange={(e) => {
            const k = dizin.tanim.kriterBul(e.target.value)
            degis({ itiraz: k ? { alan: k.anahtar, deger: k.secenekler[0].deger } : null })
          }}
        >
          <option value="">{E.itirazYok}</option>
          {kriterler.map((k) => <option key={k.anahtar} value={k.anahtar}>{k.etiket}</option>)}
        </select>
      </div>
      {kriter && (
        <div className="form-alani">
          <label htmlFor={`${kimlik}-deger`}>{E.itirazDeger}</label>
          <select id={`${kimlik}-deger`} value={t.itiraz.deger} onChange={(e) => degis({ itiraz: { ...t.itiraz, deger: e.target.value } })}>
            {kriter.secenekler.map((s) => <option key={s.deger} value={s.deger}>{s.etiket}</option>)}
          </select>
        </div>
      )}
      {hata && <p className="hata-mesaji" role="alert">{hata}</p>}
      <div className="form-dugmeleri">
        <button type="button" className="dugme dugme-ikincil" onClick={() => kapat('')}>{T.vazgec}</button>
        <button type="submit" className="dugme" disabled={kaydediliyor}>{T.kaydet}</button>
      </div>
    </form>
  )
}

function Satir({ e, duzenle, mesajVer }) {
  const { dizin, yenile } = useVeri()
  const [hata, setHata] = useState(null)
  const k = e.itiraz && dizin.tanim.kriterBulTum(e.itiraz.alan)
  const aktiflik = async (aktif) => {
    try {
      await etiketKaydet({ ...e, aktif })
      await yenile()
      mesajVer(aktif ? T.geriAlindi(e.etiket) : T.arsivlendi(e.etiket))
    } catch (err) {
      setHata(err.message)
    }
  }
  return (
    <li className="tanim-satiri">
      <div className="tanim-satiri-ust">
        <span className="tanim-adi">{e.etiket}</span>
        <span className="rozet rozet-tip">{T.nesne[e.nesne]}</span>
      </div>
      {k && <p className="tanim-satiri-alt">{E.itirazOzeti(k.etiket, dizin.tanim.degerMetni(k.anahtar, e.itiraz.deger))}</p>}
      <div className="tanim-eylemleri">
        {e.aktif ? (
          <>
            <button type="button" className="dugme dugme-ikincil dugme-kucuk" aria-label={T.duzenleEtiket(e.etiket)} onClick={() => duzenle(e.anahtar)}>{T.duzenle}</button>
            <button type="button" className="dugme dugme-ikincil dugme-kucuk" aria-label={T.arsivleEtiket(e.etiket)} onClick={() => aktiflik(false)}>{T.arsivle}</button>
          </>
        ) : (
          <button type="button" className="dugme dugme-ikincil dugme-kucuk" aria-label={T.geriAlEtiket(e.etiket)} onClick={() => aktiflik(true)}>{T.geriAl}</button>
        )}
      </div>
      {hata && <p className="hata-mesaji" role="alert">{hata}</p>}
    </li>
  )
}

/** "Etiketler" sekmesi: "Bir şey mi fark ettin?" listesi. Silme yok, arşiv var; değişiklikler kayda geçer. */
export default function EtiketYonetimi({ koru, kirliBildir }) {
  const { dizin } = useVeri()
  const [duzenlenen, setDuzenlenen] = useState(null) // null | 'yeni' | anahtar
  const [mesaj, setMesaj] = useState('')
  const [yenileme, setYenileme] = useState(0)
  const listeRef = useRef(null)
  if (!dizin.toplulukAcik) return <p className="uyari-kutusu" role="note">{E.tabloYok}</p>

  const mesajVer = (m) => {
    setMesaj(m)
    setYenileme((n) => n + 1)
  }
  const kapat = (m) => {
    setDuzenlenen(null)
    if (m) mesajVer(m)
    requestAnimationFrame(() => listeRef.current?.focus())
  }
  if (duzenlenen) {
    const mevcut = dizin.etiketTanimlari.find((e) => e.anahtar === duzenlenen) ?? null
    return <EtiketFormu mevcut={mevcut} kapat={(m) => (m ? kapat(m) : koru(() => kapat('')))} kirliBildir={kirliBildir} />
  }
  const satirlar = (aktif) => dizin.etiketTanimlari.filter((e) => e.aktif === aktif).map((e) => <Satir key={e.anahtar} e={e} duzenle={setDuzenlenen} mesajVer={mesajVer} />)
  const arsiv = satirlar(false)
  return (
    <div className="tanim-yonetimi">
      <p className="ipucu">{E.aciklama}</p>
      <p className="basari-mesaji" role="status">{mesaj}</p>
      <button type="button" className="dugme" onClick={() => setDuzenlenen('yeni')}>{E.yeni}</button>
      <ul className="tanim-listesi" ref={listeRef} tabIndex={-1}>{satirlar(true)}</ul>
      {arsiv.length > 0 && (
        <details className="arsiv-bolumu">
          <summary>{T.arsiv(arsiv.length)}</summary>
          <ul className="tanim-listesi">{arsiv}</ul>
        </details>
      )}
      <SonDegisiklikler tablo="etiket_tanimlari" yenileme={yenileme} />
    </div>
  )
}
