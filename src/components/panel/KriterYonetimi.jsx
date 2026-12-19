import { useEffect, useId, useRef, useState } from 'react'
import { aralikMetni, araliklariUret } from '../../lib/aralik.js'
import { kriterKaydet, tanimlariSirala } from '../../lib/veri.js'
import { birimliSayi } from '../../lib/tanimlar.js'
import { useVeri } from '../../lib/veriBaglami.js'
import { anahtarUret, degerUret, kriterDenetle, kriterKilitleri, kriteriKullananFiltreler, siraDegisimi } from '../../lib/tanimKorumasi.js'
import Ikon from '../Ikon.jsx'
import { METIN } from '../../sabitler.js'
import { KilitNotu, SiraDugmeleri, TablolarYokUyarisi } from './TanimOrtak.jsx'
import { useTanimBaglami } from '../../lib/useTanimBaglami.js'
import SonDegisiklikler from './SonDegisiklikler.jsx'

const T = METIN.panel.tanim
const NESNELER = ['giris', 'mekan']
const GRUPLAR = ['fiziksel', 'duyusal']

function bosKriter(sira) {
  return {
    anahtar: '', nesne: 'mekan', grup: 'fiziksel', etiket: '', aciklama: '', tip: 'secim',
    secenekler: [{ deger: 'var', etiket: 'Var' }, { deger: 'yok', etiket: 'Yok' }],
    birim: '', uygun: null, bagli: null, olcum: false, yalnizEkip: false, duzenlenebilir: false, kartta: true, temel: false, aktif: true, sira,
  }
}

// Formdaki taslaktan kaydedilecek tanım (boşlar null, tipe uymayan alanlar temizlenir).
function temizle(t) {
  const sayi = (x) => (x === '' || x == null ? null : Number(x))
  const enAz = sayi(t.uygun?.enAz)
  const enFazla = sayi(t.uygun?.enFazla)
  const uygun = t.tip === 'sayi' && (enAz != null || enFazla != null) ? { ...(enAz != null && { enAz }), ...(enFazla != null && { enFazla }) } : null
  // Sayıda aralıklar önerilen sınırdan üretilir (sınır yoksa tanımdaki kalır); metinde satır satır yazılır.
  const hazir = { sayi: araliklariUret(uygun) ?? t.hazirSecenekler, metin: t.hazirSecenekler?.map((s) => s.trim()).filter(Boolean) }[t.tip]
  const hazirSecenekler = !t.yalnizEkip && hazir?.length ? hazir : null
  return {
    ...t,
    etiket: t.etiket.trim(),
    aciklama: t.aciklama?.trim() || null,
    secenekler: t.tip === 'secim' ? t.secenekler.map((s) => ({ deger: s.deger, etiket: s.etiket.trim() })) : null,
    birim: t.tip === 'sayi' ? t.birim?.trim() || null : null,
    uygun,
    hazirSecenekler,
    bagli: t.bagli?.alan ? t.bagli : null,
    duzenlenebilir: t.duzenlenebilir && !t.yalnizEkip && (t.tip === 'secim' || !!hazirSecenekler),
  }
}

function KriterFormu({ mevcut, kapat, kirliBildir }) {
  const { dizin, yenile } = useVeri()
  const { tanim } = dizin
  const baglam = useTanimBaglami()
  const kimlik = useId()
  const baslikRef = useRef(null)
  const [baslangic] = useState(() =>
    mevcut ? structuredClone(mevcut) : bosKriter(Math.max(0, ...tanim.tumKriterler.map((k) => k.sira)) + 10),
  )
  const [t, setT] = useState(baslangic)
  const [anahtarElle, setAnahtarElle] = useState(false)
  const [hata, setHata] = useState(null)
  const [kaydediliyor, setKaydediliyor] = useState(false)
  const kilit = mevcut ? kriterKilitleri(mevcut, baglam) : null
  const kirli = JSON.stringify(t) !== JSON.stringify(baslangic)

  useEffect(() => baslikRef.current?.focus(), [])
  useEffect(() => {
    kirliBildir(kirli && !kaydediliyor)
  }, [kirli, kaydediliyor, kirliBildir])
  useEffect(() => () => kirliBildir(false), [kirliBildir])

  const degis = (ek) => setT((x) => ({ ...x, ...ek }))
  const etiketDegis = (etiket) => degis({ etiket, ...(!mevcut && !anahtarElle && { anahtar: anahtarUret(etiket) }) })
  const secenekDegis = (i, ek) => degis({ secenekler: t.secenekler.map((s, n) => (n === i ? { ...s, ...ek } : s)) })
  const secenekTasi = (i, yon) => {
    const l = [...t.secenekler]
    ;[l[i], l[i + yon]] = [l[i + yon], l[i]]
    degis({ secenekler: l })
  }
  // Mevcut bir seçenek değeri kaldırılabilir mi? (filtrede, kayıtta ya da bağlı kriterde kullanılıyorsa hayır)
  const kaldirmaEngeli = (deger) => {
    if (!mevcut?.secenekler?.some((s) => s.deger === deger)) return null
    return kriterDenetle(mevcut, { ...mevcut, secenekler: mevcut.secenekler.filter((s) => s.deger !== deger) }, baglam)
  }
  const ustAdaylari = tanim.kriterler.filter((k) => k.nesne === t.nesne && k.tip === 'secim' && k.anahtar !== t.anahtar)
  const ust = t.bagli?.alan ? tanim.kriterBulTum(t.bagli.alan) : null

  const kaydet = async (e) => {
    e.preventDefault()
    const yeni = temizle(t)
    const sorun = kriterDenetle(mevcut, yeni, baglam)
    if (sorun) return setHata(sorun)
    setHata(null)
    setKaydediliyor(true)
    try {
      await kriterKaydet(yeni, { yeni: !mevcut })
      await yenile()
      kapat(T.kaydedildi(yeni.etiket))
    } catch (err) {
      setHata(err.message)
      setKaydediliyor(false)
    }
  }

  const { hazirSecenekler } = temizle(t)
  const acilabilir = !t.yalnizEkip && (t.tip === 'secim' || !!hazirSecenekler)
  const id = (ad) => `${kimlik}-${ad}`
  const aciklamaId = (...l) => l.filter(Boolean).join(' ') || undefined

  return (
    <form className="tanim-formu" onSubmit={kaydet} noValidate aria-labelledby={id('baslik')}>
      <h3 id={id('baslik')} ref={baslikRef} tabIndex={-1}>
        {mevcut ? T.kriterDuzenle(mevcut.etiket) : T.yeniKriterBaslik}
      </h3>
      {mevcut?.sistem && (
        <p className="rozet-satiri">
          <span className="rozet rozet-sistem">{T.sistem}</span>
        </p>
      )}

      <div className="form-alani">
        <label htmlFor={id('etiket')}>{T.etiket}</label>
        <input id={id('etiket')} type="text" maxLength={120} value={t.etiket} onChange={(e) => etiketDegis(e.target.value)} aria-describedby={id('etiket-ipucu')} required />
        <p id={id('etiket-ipucu')} className="ipucu">{T.etiketIpucu}</p>
      </div>

      <div className="form-alani">
        <label htmlFor={id('anahtar')}>{T.anahtar}</label>
        <input
          id={id('anahtar')}
          type="text"
          className="kod-girdisi"
          maxLength={50}
          value={t.anahtar}
          disabled={!!mevcut}
          onChange={(e) => {
            setAnahtarElle(true)
            degis({ anahtar: e.target.value })
          }}
          aria-describedby={aciklamaId(!mevcut && id('anahtar-ipucu'), mevcut && id('anahtar-kilit'))}
        />
        {mevcut ? <KilitNotu id={id('anahtar-kilit')} neden={kilit.anahtar} /> : <p id={id('anahtar-ipucu')} className="ipucu">{T.anahtarIpucu}</p>}
      </div>

      <div className="form-satiri">
        <div className="form-alani">
          <label htmlFor={id('nesne')}>{T.nesneSec}</label>
          <select id={id('nesne')} value={t.nesne} disabled={!!kilit?.nesne} onChange={(e) => degis({ nesne: e.target.value, bagli: null })} aria-describedby={kilit?.nesne ? id('yapi-kilit') : undefined}>
            {NESNELER.map((n) => <option key={n} value={n}>{T.nesne[n]}</option>)}
          </select>
        </div>
        <div className="form-alani">
          <label htmlFor={id('grup')}>{T.grupSec}</label>
          <select id={id('grup')} value={t.grup} onChange={(e) => degis({ grup: e.target.value })}>
            {GRUPLAR.map((g) => <option key={g} value={g}>{T.grup[g]}</option>)}
          </select>
        </div>
        <div className="form-alani">
          <label htmlFor={id('tip')}>{T.tipSec}</label>
          <select
            id={id('tip')}
            value={t.tip}
            disabled={!!kilit?.tip}
            onChange={(e) => degis({ tip: e.target.value, secenekler: e.target.value === 'secim' ? (t.secenekler?.length ? t.secenekler : bosKriter(0).secenekler) : t.secenekler })}
            aria-describedby={kilit?.tip ? id('yapi-kilit') : undefined}
          >
            {Object.keys(T.tip).map((x) => <option key={x} value={x}>{T.tip[x]}</option>)}
          </select>
        </div>
      </div>
      <KilitNotu id={id('yapi-kilit')} neden={kilit?.nesne} />

      {t.tip === 'secim' && (
        <fieldset className="secenek-listesi">
          <legend>{T.secenekler}</legend>
          <ol>
            {t.secenekler.map((s, i) => {
              const yeniSecenek = !mevcut?.secenekler?.some((x) => x.deger === s.deger) || s.yeni
              const engel = kaldirmaEngeli(s.deger)
              const ad = s.etiket || s.deger || String(i + 1)
              return (
                <li key={i} className="secenek-satiri">
                  <div className="form-alani">
                    <label htmlFor={id(`sec-${i}`)}>{T.secenekEtiket} {i + 1}</label>
                    <input
                      id={id(`sec-${i}`)}
                      type="text"
                      maxLength={120}
                      value={s.etiket}
                      onChange={(e) => secenekDegis(i, { etiket: e.target.value, ...(yeniSecenek && { deger: degerUret(e.target.value), yeni: true }) })}
                      aria-describedby={id(`sec-${i}-deger`)}
                    />
                    <p id={id(`sec-${i}-deger`)} className="ipucu">
                      {T.secenekDeger}: <code>{s.deger || T.bos}</code>
                    </p>
                  </div>
                  <span className="sira-dugmeleri">
                    <button type="button" className="dugme dugme-ikincil dugme-kucuk" aria-label={T.secenekYukari(ad)} disabled={i === 0} onClick={() => secenekTasi(i, -1)}>
                      <span aria-hidden="true">↑</span>
                    </button>
                    <button type="button" className="dugme dugme-ikincil dugme-kucuk" aria-label={T.secenekAsagi(ad)} disabled={i === t.secenekler.length - 1} onClick={() => secenekTasi(i, 1)}>
                      <span aria-hidden="true">↓</span>
                    </button>
                    <button
                      type="button"
                      className="dugme dugme-ikincil dugme-kucuk"
                      aria-label={T.secenekKaldir(ad)}
                      disabled={!!engel}
                      aria-describedby={engel ? id(`sec-${i}-kilit`) : undefined}
                      onClick={() => degis({ secenekler: t.secenekler.filter((_, n) => n !== i) })}
                    >
                      <Ikon ad="kapat" />
                    </button>
                  </span>
                  <KilitNotu id={id(`sec-${i}-kilit`)} neden={engel} />
                </li>
              )
            })}
          </ol>
          <button type="button" className="dugme dugme-ikincil dugme-kucuk" onClick={() => degis({ secenekler: [...t.secenekler, { deger: '', etiket: '', yeni: true }] })}>
            {T.secenekEkle}
          </button>
        </fieldset>
      )}

      {t.tip === 'sayi' && (
        <div className="form-satiri">
          <div className="form-alani">
            <label htmlFor={id('birim')}>{T.birim}</label>
            <input id={id('birim')} type="text" maxLength={20} value={t.birim ?? ''} onChange={(e) => degis({ birim: e.target.value })} />
          </div>
          <div className="form-alani">
            <label htmlFor={id('enaz')}>{T.enAz}</label>
            <input id={id('enaz')} type="number" inputMode="decimal" step="0.01" value={t.uygun?.enAz ?? ''} onChange={(e) => degis({ uygun: { ...t.uygun, enAz: e.target.value } })} aria-describedby={id('sinir-ipucu')} />
          </div>
          <div className="form-alani">
            <label htmlFor={id('enfazla')}>{T.enFazla}</label>
            <input id={id('enfazla')} type="number" inputMode="decimal" step="0.01" value={t.uygun?.enFazla ?? ''} onChange={(e) => degis({ uygun: { ...t.uygun, enFazla: e.target.value } })} aria-describedby={id('sinir-ipucu')} />
          </div>
          <p id={id('sinir-ipucu')} className="ipucu tam-genislik">{T.sinirIpucu}</p>
        </div>
      )}

      {t.tip === 'sayi' && !t.yalnizEkip && (
        <p className="ipucu">
          {hazirSecenekler
            ? T.hazirSayi(hazirSecenekler.map((s) => aralikMetni(t.anahtar, s, (n) => birimliSayi(t, n))).join(' · '))
            : T.hazirSayiYok}
        </p>
      )}
      {t.tip === 'metin' && !t.yalnizEkip && (
        <div className="form-alani">
          <label htmlFor={id('hazir')}>{T.hazir}</label>
          <textarea id={id('hazir')} value={(t.hazirSecenekler ?? []).join('\n')} onChange={(e) => degis({ hazirSecenekler: e.target.value ? e.target.value.split('\n') : null })} aria-describedby={id('hazir-ipucu')} />
          <p id={id('hazir-ipucu')} className="ipucu">{T.hazirIpucu}</p>
        </div>
      )}

      <div className="form-alani">
        <label htmlFor={id('aciklama')}>{T.aciklama}</label>
        <textarea id={id('aciklama')} maxLength={1000} value={t.aciklama ?? ''} onChange={(e) => degis({ aciklama: e.target.value })} aria-describedby={id('aciklama-ipucu')} />
        <p id={id('aciklama-ipucu')} className="ipucu">{T.aciklamaIpucu}</p>
      </div>

      <label className="onay-kutusu">
        <input type="checkbox" checked={t.kartta} onChange={(e) => degis({ kartta: e.target.checked })} />
        {T.kartta}
      </label>
      <label className="onay-kutusu">
        <input type="checkbox" checked={t.temel} onChange={(e) => degis({ temel: e.target.checked })} />
        {T.temelSec}
      </label>
      <label className="onay-kutusu">
        <input
          type="checkbox"
          checked={t.duzenlenebilir && acilabilir}
          disabled={!acilabilir}
          onChange={(e) => degis({ duzenlenebilir: e.target.checked })}
        />
        {T.duzenlenebilir}
      </label>

      <details className="gelismis-ayarlar" open={!!(t.bagli || t.olcum || t.yalnizEkip) || undefined}>
        <summary>{T.gelismis}</summary>
        <div className="form-alani">
          <label htmlFor={id('bagli')}>{T.bagliAlan}</label>
          <select
            id={id('bagli')}
            value={t.bagli?.alan ?? ''}
            onChange={(e) => {
              const k = tanim.kriterBulTum(e.target.value)
              degis({ bagli: k ? { alan: k.anahtar, degerler: k.secenekler.slice(0, 1).map((s) => s.deger) } : null })
            }}
          >
            <option value="">{T.bagliYok}</option>
            {ustAdaylari.map((k) => <option key={k.anahtar} value={k.anahtar}>{k.etiket}</option>)}
          </select>
        </div>
        {ust && (
          <fieldset className="deger-secimi">
            <legend>{T.bagliDegerler}</legend>
            {ust.secenekler.map((s) => (
              <label key={s.deger} className="onay-kutusu">
                <input
                  type="checkbox"
                  checked={t.bagli.degerler.includes(s.deger)}
                  onChange={(e) =>
                    degis({ bagli: { ...t.bagli, degerler: e.target.checked ? [...t.bagli.degerler, s.deger] : t.bagli.degerler.filter((d) => d !== s.deger) } })
                  }
                />
                {s.etiket}
              </label>
            ))}
          </fieldset>
        )}
        <label className="onay-kutusu">
          <input type="checkbox" checked={t.olcum} onChange={(e) => degis({ olcum: e.target.checked })} />
          {T.olcum}
        </label>
        <label className="onay-kutusu">
          <input type="checkbox" checked={t.yalnizEkip} onChange={(e) => degis({ yalnizEkip: e.target.checked })} />
          {T.yalnizEkip}
        </label>
      </details>

      {hata && (
        <p className="hata-mesaji" role="alert">
          {hata}
        </p>
      )}
      <div className="kaydet-cubugu">
        <div className="kaydet-cubugu-ic">
          <button type="button" className="dugme dugme-ikincil" onClick={() => kapat('')}>
            {T.vazgec}
          </button>
          <button type="submit" className="dugme" disabled={kaydediliyor}>
            {T.kaydet}
          </button>
        </div>
      </div>
    </form>
  )
}

function KriterSatiri({ k, liste, i, duzenle, mesajVer, yazilabilir }) {
  const { yenile } = useVeri()
  const baglam = useTanimBaglami()
  const [hata, setHata] = useState(null)
  const kullanan = kriteriKullananFiltreler(k.anahtar, baglam.filtreler)
  const dolu = baglam.doluSayisi(k.anahtar)

  const tasi = async (yon) => {
    try {
      await tanimlariSirala('kriter', siraDegisimi(liste, k.anahtar, yon))
      await yenile()
      mesajVer(T.siraKaydedildi)
    } catch (e) {
      setHata(e.message)
    }
  }
  const arsivle = async () => {
    const yeni = { ...k, aktif: false }
    const sorun = kriterDenetle(k, yeni, baglam)
    if (sorun) return setHata(sorun)
    try {
      await kriterKaydet(yeni)
      await yenile()
      mesajVer(T.arsivlendi(k.etiket))
    } catch (e) {
      setHata(e.message)
    }
  }

  return (
    <li className="tanim-satiri">
      <div className="tanim-satiri-ust">
        <span className="tanim-adi">{k.etiket}</span>
        <span className="tanim-rozetleri">
          <span className="rozet rozet-tip">{T.tip[k.tip]}</span>
          {k.temel && <span className="rozet rozet-temel">{T.temel}</span>}
          {k.duzenlenebilir && <span className="rozet rozet-tip">{T.duzenlenebilirRozet}</span>}
          {k.sistem && <span className="rozet rozet-sistem"><Ikon ad="kilit" /> {T.sistem}</span>}
        </span>
      </div>
      <p className="tanim-satiri-alt">
        <span>{T.doluSayisi(dolu)}</span>
        <span>{kullanan.length ? T.filtrelerde(kullanan.map((f) => f.etiket).join(', ')) : T.filtredeYok}</span>
      </p>
      {yazilabilir && (
        <div className="tanim-eylemleri">
          <SiraDugmeleri etiket={k.etiket} ilk={i === 0} son={i === liste.length - 1} tasi={tasi} />
          <button type="button" className="dugme dugme-ikincil dugme-kucuk" aria-label={T.duzenleEtiket(k.etiket)} onClick={() => duzenle(k.anahtar)}>
            {T.duzenle}
          </button>
          <button type="button" className="dugme dugme-ikincil dugme-kucuk" aria-label={T.arsivleEtiket(k.etiket)} onClick={arsivle}>
            {T.arsivle}
          </button>
        </div>
      )}
      {hata && (
        <p className="hata-mesaji" role="alert">
          {hata}
        </p>
      )}
    </li>
  )
}

function ArsivSatiri({ k, mesajVer, yazilabilir }) {
  const { yenile } = useVeri()
  const baglam = useTanimBaglami()
  const [hata, setHata] = useState(null)
  const geriAl = async () => {
    const yeni = { ...k, aktif: true }
    const sorun = kriterDenetle(k, yeni, baglam)
    if (sorun) return setHata(sorun)
    try {
      await kriterKaydet(yeni)
      await yenile()
      mesajVer(T.geriAlindi(k.etiket))
    } catch (e) {
      setHata(e.message)
    }
  }
  return (
    <li className="tanim-satiri">
      <div className="tanim-satiri-ust">
        <span className="tanim-adi">{k.etiket}</span>
        <span className="ikincil">{T.nesne[k.nesne]} · {T.doluSayisi(baglam.doluSayisi(k.anahtar))}</span>
      </div>
      {yazilabilir && (
        <div className="tanim-eylemleri">
          <button type="button" className="dugme dugme-ikincil dugme-kucuk" aria-label={T.geriAlEtiket(k.etiket)} onClick={geriAl}>
            {T.geriAl}
          </button>
        </div>
      )}
      {hata && <p className="hata-mesaji" role="alert">{hata}</p>}
    </li>
  )
}

/** "Kriterler" sekmesi: giriş/mekân ve fiziksel/duyusal gruplu liste, form, arşiv, son değişiklikler. */
export default function KriterYonetimi({ koru, kirliBildir }) {
  const { dizin } = useVeri()
  const { tanim } = dizin
  const kimlik = useId()
  const [duzenlenen, setDuzenlenen] = useState(null) // null | 'yeni' | anahtar
  const [mesaj, setMesaj] = useState('')
  const [yenileme, setYenileme] = useState(0)
  const yazilabilir = dizin.tanimTablolari
  const arsiv = tanim.tumKriterler.filter((k) => k.aktif === false)

  const mesajVer = (m) => {
    setMesaj(m)
    setYenileme((n) => n + 1)
  }
  const kapat = (m) => {
    setDuzenlenen(null)
    if (m) mesajVer(m)
    requestAnimationFrame(() => document.getElementById(`${kimlik}-liste`)?.focus())
  }

  if (duzenlenen) {
    const mevcut = duzenlenen === 'yeni' ? null : tanim.kriterBulTum(duzenlenen)
    return <KriterFormu key={duzenlenen} mevcut={mevcut} kapat={(m) => (m ? kapat(m) : koru(() => kapat('')))} kirliBildir={kirliBildir} />
  }

  return (
    <div className="tanim-yonetimi">
      <TablolarYokUyarisi />
      <p className="basari-mesaji" role="status">
        {mesaj}
      </p>
      {yazilabilir && (
        <button type="button" className="dugme" onClick={() => setDuzenlenen('yeni')}>
          {T.yeniKriter}
        </button>
      )}
      <div id={`${kimlik}-liste`} tabIndex={-1} className="tanim-listeleri">
        {NESNELER.map((nesne) => (
          <section key={nesne} aria-labelledby={`${kimlik}-${nesne}`}>
            <h3 id={`${kimlik}-${nesne}`}>{T.nesneBaslik[nesne]}</h3>
            {GRUPLAR.map((grup) => {
              const liste = tanim.nesneKriterleri(nesne, grup)
              if (liste.length === 0) return null
              return (
                <div key={grup}>
                  <h4>{T.grup[grup]}</h4>
                  <ul className="tanim-listesi">
                    {liste.map((k, i) => (
                      <KriterSatiri key={k.anahtar} k={k} liste={liste} i={i} duzenle={setDuzenlenen} mesajVer={mesajVer} yazilabilir={yazilabilir} />
                    ))}
                  </ul>
                </div>
              )
            })}
          </section>
        ))}
      </div>
      {arsiv.length > 0 && (
        <details className="arsiv-bolumu">
          <summary>{T.arsiv(arsiv.length)}</summary>
          <p className="ipucu">{T.arsivAciklama}</p>
          <ul className="tanim-listesi">
            {arsiv.map((k) => <ArsivSatiri key={k.anahtar} k={k} mesajVer={mesajVer} yazilabilir={yazilabilir} />)}
          </ul>
        </details>
      )}
      {yazilabilir && <SonDegisiklikler tablo="kriter_tanimlari" yenileme={yenileme} />}
    </div>
  )
}
