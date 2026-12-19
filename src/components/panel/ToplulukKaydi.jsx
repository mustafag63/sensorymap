import { useEffect, useState } from 'react'
import { oturumuGeriAl, toplulukGeriAl, toplulukKaydi } from '../../lib/veri.js'
import { useVeri } from '../../lib/veriBaglami.js'
import Ikon from '../Ikon.jsx'
import { METIN, tarihMetni } from '../../sabitler.js'
import { NesneLinki } from './PanelListeleri.jsx'

const K = METIN.panel.kayit
const SAYFA = 100

const degerYaz = (dizin, alan, g) =>
  g?.deger == null ? K.bos : `${dizin.tanim.degerMetni(alan, g.deger) ?? g.deger} (${METIN.guven[g.durum]})`

function ozet(x, dizin) {
  if (x.tur === 'etiket') return dizin.etiketTanimlari.find((e) => e.anahtar === x.yeni.etiket)?.etiket ?? x.yeni.etiket
  const ad = dizin.tanim.kriterBulTum(x.alan_adi)?.etiket ?? x.alan_adi
  return x.tur === 'oy' ? ad : `${ad}: ${degerYaz(dizin, x.alan_adi, x.eski)} → ${degerYaz(dizin, x.alan_adi, x.yeni)}`
}

/** Bir oturumun bütün katkılarını geri alır; iki adımlı (önce sor, sonra yap). */
function OturumGeriAl({ geriAl, pasif }) {
  const [soruldu, setSoruldu] = useState(false)
  if (!soruldu) {
    return (
      <button type="button" className="dugme dugme-ikincil dugme-kucuk" disabled={pasif} onClick={() => setSoruldu(true)}>
        {K.oturumuGeriAl}
      </button>
    )
  }
  return (
    <>
      <button type="button" className="dugme dugme-tehlike dugme-kucuk" autoFocus disabled={pasif} onClick={geriAl}>
        {K.oturumuGeriAlOnay}
      </button>
      <button type="button" className="dugme dugme-ikincil dugme-kucuk" onClick={() => setSoruldu(false)}>
        {METIN.topluluk.vazgec}
      </button>
    </>
  )
}

/** "Son değişiklikler": topluluk katkıları zaman sırasıyla; mekân/giriş ve oturum süzgeci, geri alma. */
export default function ToplulukKaydi() {
  const { dizin, yenile } = useVeri()
  const [yer, setYer] = useState('') // '' | 'mekan:3' | 'giris:7'
  const [oturum, setOturum] = useState(null)
  const [dususler, setDususler] = useState(false)
  const [sinir, setSinir] = useState(SAYFA)
  const [surum, setSurum] = useState(0)
  const [liste, setListe] = useState(null)
  const [mesaj, setMesaj] = useState('')
  const [hata, setHata] = useState(null)
  const [suruyor, setSuruyor] = useState(false)

  useEffect(() => {
    if (!dizin.toplulukAcik) return undefined
    let iptal = false
    const [nesne_turu, id] = yer ? yer.split(':') : [null, null]
    toplulukKaydi({ nesne_turu, nesne_id: id && Number(id), oturum, sinir }).then(
      (l) => !iptal && setListe(l),
      (e) => !iptal && setHata(e.message),
    )
    return () => {
      iptal = true
    }
  }, [yer, oturum, sinir, surum, dizin.toplulukAcik])

  if (!dizin.toplulukAcik) return <p className="uyari-kutusu" role="note">{METIN.panel.etiketler.tabloYok}</p>

  const yap = async (islem, metin) => {
    setSuruyor(true)
    setHata(null)
    setMesaj('')
    try {
      const sonuc = await islem()
      setMesaj(metin(sonuc))
    } catch (e) {
      setHata(e.message)
    }
    setSurum((n) => n + 1)
    setSuruyor(false)
    await yenile()
  }
  const gorunen = liste?.filter((x) => !dususler || x.islem === 'dustu')

  return (
    <div className="topluluk-kaydi">
      <p className="ipucu">{K.aciklama}</p>
      <div className="form-alani">
        <label htmlFor="kayit-yer">{K.yer}</label>
        <select id="kayit-yer" value={yer} onChange={(e) => setYer(e.target.value)}>
          <option value="">{K.tumYerler}</option>
          {dizin.binalar.map((b) => (
            <optgroup key={b.id} label={b.ad}>
              {dizin.mekanlar.filter((m) => m.bina_id === b.id).map((m) => <option key={`m${m.id}`} value={`mekan:${m.id}`}>{m.ad}</option>)}
              {dizin.girisler.filter((g) => g.bina_id === b.id).map((g) => <option key={`g${g.id}`} value={`giris:${g.id}`}>{g.ad}</option>)}
            </optgroup>
          ))}
        </select>
      </div>
      <label className="onay-kutusu">
        <input type="checkbox" checked={dususler} onChange={(e) => setDususler(e.target.checked)} />
        {K.yalnizDususler}
      </label>
      {oturum && (
        <div className="uyari-kutusu oturum-suzgeci">
          <p>{K.oturumGorunumu(oturum)}</p>
          <div className="dugme-grubu">
            <button type="button" className="dugme dugme-ikincil dugme-kucuk" onClick={() => setOturum(null)}>
              {K.suzmeyiKaldir}
            </button>
            <OturumGeriAl key={`${oturum}#${surum}`} pasif={suruyor} geriAl={() => yap(() => oturumuGeriAl(oturum), K.oturumSonucu)} />
          </div>
        </div>
      )}
      <p className="basari-mesaji" role="status">{mesaj}</p>
      {hata && <p className="hata-mesaji" role="alert">{hata}</p>}
      {!gorunen ? (
        !hata && <p>{METIN.yukleniyor}</p>
      ) : gorunen.length === 0 ? (
        <p>{K.yok}</p>
      ) : (
        <ol className="degisiklik-listesi">
          {gorunen.map((x) => {
            const ne = ozet(x, dizin)
            return (
              <li key={`${x.tur}:${x.id}`} data-islem={x.islem}>
                <p>
                  <NesneLinki dizin={dizin} nesne_turu={x.nesne_turu} nesne_id={x.nesne_id} /> · <span className="islem">{K.islem[x.islem]}</span>
                  {x.islem === 'dustu' && <span className="rozet rozet-dusus"><Ikon ad="uyari" /> {K.dususRozeti}</span>}
                </p>
                <p className="degisiklik-ozeti">{ne}</p>
                <p className="ikincil">
                  <time dateTime={x.tarih}>{tarihMetni(x.tarih)}</time>
                  {x.oturum ? (
                    oturum !== x.oturum && (
                      <button type="button" className="metin-dugmesi" aria-label={K.oturumSuz(x.oturum)} onClick={() => setOturum(x.oturum)}>
                        {K.oturum(x.oturum)}
                      </button>
                    )
                  ) : (
                    <> · {K.ekip}</>
                  )}
                </p>
                {x.geri_alindi && <p className="ikincil">{K.geriAlindiEtiket}</p>}
                {x.geri_alinabilir && (
                  <button
                    type="button"
                    className="dugme dugme-ikincil dugme-kucuk"
                    aria-label={K.geriAlEtiket(ne)}
                    disabled={suruyor}
                    onClick={() => yap(() => toplulukGeriAl(x.tur, x.id), () => K.geriAlindi)}
                  >
                    {K.geriAl}
                  </button>
                )}
              </li>
            )
          })}
        </ol>
      )}
      {liste?.length === sinir && (
        <button type="button" className="dugme dugme-ikincil" onClick={() => setSinir(sinir + SAYFA)}>
          {K.dahaFazla}
        </button>
      )}
    </div>
  )
}
