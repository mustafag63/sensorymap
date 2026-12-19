import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { filtreKaydet, tanimlariSirala } from '../../lib/veri.js'
import { useVeri } from '../../lib/veriBaglami.js'
import { eslesmeDizini } from '../../lib/aralik.js'
import { filtreOnizlemesi } from '../../lib/eslesme.js'
import { anahtarUret, filtreDenetle, siraDegisimi } from '../../lib/tanimKorumasi.js'
import { filtreCumlesi } from '../../lib/tanimMetinleri.js'
import { METIN } from '../../sabitler.js'
import { SiraDugmeleri, TablolarYokUyarisi } from './TanimOrtak.jsx'
import { useTanimBaglami } from '../../lib/useTanimBaglami.js'
import SonDegisiklikler from './SonDegisiklikler.jsx'

const T = METIN.panel.tanim
const KAT = 'kat'

const bosKosul = () => ({ alan: '', degerler: [] })
const basitMi = (f) => f.kosullar.length === 1 && f.kosullar[0].length === 1

function bosFiltre(sira) {
  return { anahtar: '', etiket: '', aciklama: '', seviye: 'mekan', kosullar: [[bosKosul()]], olcum: null, aktif: true, sira }
}

// Formdaki taslaktan kaydedilecek filtre.
function temizle(f) {
  return {
    ...f,
    etiket: f.etiket.trim(),
    aciklama: f.aciklama?.trim() || null,
    olcum: f.olcum ? { ...f.olcum, enFazla: f.olcum.enFazla === '' ? NaN : Number(f.olcum.enFazla) } : null,
  }
}

/** Tek koşul: kriter seçimi + kabul edilen değerler (kat için sayı listesi). */
function KosulDuzenleyici({ kosul, seviye, degistir, kaldir, no }) {
  const { tanim } = useVeri().dizin
  const kimlik = useId()
  const adaylar = tanim.kriterler.filter((k) => k.nesne === seviye && k.tip === 'secim')
  const kriter = kosul.alan && kosul.alan !== KAT ? tanim.kriterBulTum(kosul.alan) : null

  return (
    <div className="kosul">
      <div className="form-alani">
        <label htmlFor={`${kimlik}-kriter`}>
          {T.kriter}
          {no && <span className="visually-hidden"> {no}</span>}
        </label>
        <select id={`${kimlik}-kriter`} value={kosul.alan} onChange={(e) => degistir({ alan: e.target.value, degerler: e.target.value === KAT ? [0] : [] })}>
          <option value="">{T.kosulSec}</option>
          {seviye === 'mekan' && <option value={KAT}>{T.kat}</option>}
          {adaylar.map((k) => <option key={k.anahtar} value={k.anahtar}>{k.etiket}</option>)}
        </select>
      </div>
      {kosul.alan === KAT && (
        <div className="form-alani">
          <label htmlFor={`${kimlik}-kat`}>{T.katDegerleri}</label>
          <input
            id={`${kimlik}-kat`}
            type="text"
            inputMode="numeric"
            value={kosul.degerler.join(', ')}
            onChange={(e) => degistir({ ...kosul, degerler: e.target.value.split(',').map((x) => x.trim()).filter(Boolean).map(Number) })}
          />
        </div>
      )}
      {kriter && (
        <fieldset className="deger-secimi">
          <legend>{T.kabulEdilen}</legend>
          {kriter.secenekler.map((s) => (
            <label key={s.deger} className="onay-kutusu">
              <input
                type="checkbox"
                checked={kosul.degerler.includes(s.deger)}
                onChange={(e) =>
                  degistir({ ...kosul, degerler: e.target.checked ? [...kosul.degerler, s.deger] : kosul.degerler.filter((d) => d !== s.deger) })
                }
              />
              {s.etiket}
            </label>
          ))}
        </fieldset>
      )}
      {kaldir && (
        <button type="button" className="dugme dugme-ikincil dugme-kucuk" onClick={kaldir}>
          {T.kosulKaldir}
        </button>
      )}
    </div>
  )
}

function FiltreFormu({ mevcut, kapat, kirliBildir }) {
  const { dizin, yenile } = useVeri()
  const { tanim } = dizin
  const baglam = useTanimBaglami()
  const kimlik = useId()
  const baslikRef = useRef(null)
  const [baslangic] = useState(() => (mevcut ? structuredClone(mevcut) : bosFiltre(Math.max(0, ...tanim.tumFiltreler.map((f) => f.sira)) + 10)))
  const [f, setF] = useState(baslangic)
  const [gelismis, setGelismis] = useState(() => !basitMi(baslangic))
  const [anahtarElle, setAnahtarElle] = useState(false)
  const [hata, setHata] = useState(null)
  const [kaydediliyor, setKaydediliyor] = useState(false)
  const kirli = JSON.stringify(f) !== JSON.stringify(baslangic)

  useEffect(() => baslikRef.current?.focus(), [])
  useEffect(() => {
    kirliBildir(kirli && !kaydediliyor)
  }, [kirli, kaydediliyor, kirliBildir])
  useEffect(() => () => kirliBildir(false), [kirliBildir])

  const degis = (ek) => setF((x) => ({ ...x, ...ek }))
  const kosulDegis = (a, k, yeni) => degis({ kosullar: f.kosullar.map((alt, i) => (i === a ? alt.map((x, j) => (j === k ? yeni : x)) : alt)) })
  const taslak = temizle(f)
  const sorun = filtreDenetle(mevcut, taslak, baglam)
  const onizleme = sorun ? null : filtreOnizlemesi(taslak, dizin.mekanlar, eslesmeDizini(dizin, [taslak]))
  const sayiKriterleri = tanim.kriterler.filter((k) => k.nesne === 'mekan' && k.tip === 'sayi')

  const kaydet = async (e) => {
    e.preventDefault()
    if (sorun) return setHata(sorun)
    setHata(null)
    setKaydediliyor(true)
    try {
      await filtreKaydet(taslak, { yeni: !mevcut })
      await yenile()
      kapat(T.kaydedildi(taslak.etiket))
    } catch (err) {
      setHata(err.message)
      setKaydediliyor(false)
    }
  }
  const id = (ad) => `${kimlik}-${ad}`

  return (
    <form className="tanim-formu" onSubmit={kaydet} noValidate aria-labelledby={id('baslik')}>
      <h3 id={id('baslik')} ref={baslikRef} tabIndex={-1}>
        {mevcut ? T.filtreDuzenle(mevcut.etiket) : T.yeniFiltreBaslik}
      </h3>

      <div className="form-alani">
        <label htmlFor={id('etiket')}>{T.etiket}</label>
        <input
          id={id('etiket')}
          type="text"
          maxLength={120}
          value={f.etiket}
          onChange={(e) => degis({ etiket: e.target.value, ...(!mevcut && !anahtarElle && { anahtar: anahtarUret(e.target.value) }) })}
          required
        />
      </div>
      <div className="form-alani">
        <label htmlFor={id('anahtar')}>{T.anahtar}</label>
        <input
          id={id('anahtar')}
          type="text"
          className="kod-girdisi"
          maxLength={50}
          value={f.anahtar}
          disabled={!!mevcut}
          onChange={(e) => {
            setAnahtarElle(true)
            degis({ anahtar: e.target.value })
          }}
          aria-describedby={id('anahtar-ipucu')}
        />
        <p id={id('anahtar-ipucu')} className="ipucu">{mevcut ? METIN.koruma.anahtarDegismez : T.anahtarIpucu}</p>
      </div>
      <div className="form-alani">
        <label htmlFor={id('aciklama')}>{T.aciklama}</label>
        <textarea id={id('aciklama')} maxLength={1000} value={f.aciklama ?? ''} onChange={(e) => degis({ aciklama: e.target.value })} />
      </div>

      <fieldset className="secim-grubu">
        <legend>{T.seviye}</legend>
        {['mekan', 'giris'].map((s) => (
          <label key={s} className="onay-kutusu">
            <input
              type="radio"
              name={id('seviye')}
              value={s}
              checked={f.seviye === s}
              onChange={() => degis({ seviye: s, kosullar: [[bosKosul()]], olcum: s === 'mekan' ? f.olcum : null })}
            />
            {T.seviyeAd[s]}
          </label>
        ))}
      </fieldset>

      <fieldset className="secim-grubu">
        <legend>{T.mod}</legend>
        <label className="onay-kutusu">
          <input type="radio" name={id('mod')} checked={!gelismis} disabled={!basitMi(f)} onChange={() => setGelismis(false)} aria-describedby={!basitMi(f) ? id('mod-kilit') : undefined} />
          {T.basit}
        </label>
        <label className="onay-kutusu">
          <input type="radio" name={id('mod')} checked={gelismis} onChange={() => setGelismis(true)} />
          {T.gelismisMod}
        </label>
        {!basitMi(f) && <p id={id('mod-kilit')} className="ipucu">{T.basitKilitli}</p>}
      </fieldset>

      {!gelismis ? (
        <KosulDuzenleyici kosul={f.kosullar[0][0]} seviye={f.seviye} degistir={(k) => kosulDegis(0, 0, k)} />
      ) : (
        <div className="alternatifler">
          {f.kosullar.map((alt, a) => (
            <div key={a}>
              {a > 0 && <p className="mantik-ayraci" aria-hidden="true">{T.veya}</p>}
              <fieldset className="alternatif">
                <legend>{T.alternatif(a + 1)}</legend>
                {alt.map((kosul, k) => (
                  <div key={k}>
                    {k > 0 && <p className="mantik-ayraci kucuk" aria-hidden="true">{T.ve}</p>}
                    <KosulDuzenleyici
                      kosul={kosul}
                      seviye={f.seviye}
                      no={`${a + 1}.${k + 1}`}
                      degistir={(y) => kosulDegis(a, k, y)}
                      kaldir={alt.length > 1 ? () => degis({ kosullar: f.kosullar.map((x, i) => (i === a ? x.filter((_, j) => j !== k) : x)) }) : null}
                    />
                  </div>
                ))}
                <div className="dugme-grubu">
                  <button type="button" className="dugme dugme-ikincil dugme-kucuk" onClick={() => degis({ kosullar: f.kosullar.map((x, i) => (i === a ? [...x, bosKosul()] : x)) })}>
                    {T.veKosulEkle}
                  </button>
                  {f.kosullar.length > 1 && (
                    <button type="button" className="dugme dugme-ikincil dugme-kucuk" onClick={() => degis({ kosullar: f.kosullar.filter((_, i) => i !== a) })}>
                      {T.alternatifKaldir(a + 1)}
                    </button>
                  )}
                </div>
              </fieldset>
            </div>
          ))}
          <button type="button" className="dugme dugme-ikincil dugme-kucuk" onClick={() => degis({ kosullar: [...f.kosullar, [bosKosul()]] })}>
            {T.veyaEkle}
          </button>
        </div>
      )}

      {f.seviye === 'mekan' && (
        <details className="gelismis-ayarlar" open={!!f.olcum || undefined}>
          <summary>{T.olcumKurali}</summary>
          <p className="ipucu">{T.olcumAciklama}</p>
          <label className="onay-kutusu">
            <input
              type="checkbox"
              checked={!!f.olcum}
              onChange={(e) => degis({ olcum: e.target.checked ? { alan: sayiKriterleri[0]?.anahtar ?? '', enFazla: '', kapsayici: false } : null })}
            />
            {T.olcumKullan}
          </label>
          {f.olcum && (
            <div className="form-satiri">
              <div className="form-alani">
                <label htmlFor={id('olcum-alan')}>{T.olcumAlan}</label>
                <select id={id('olcum-alan')} value={f.olcum.alan} onChange={(e) => degis({ olcum: { ...f.olcum, alan: e.target.value } })}>
                  {sayiKriterleri.map((k) => <option key={k.anahtar} value={k.anahtar}>{k.etiket}</option>)}
                </select>
              </div>
              <div className="form-alani">
                <label htmlFor={id('olcum-sinir')}>{T.olcumSinir}</label>
                <input id={id('olcum-sinir')} type="number" inputMode="decimal" step="0.1" value={f.olcum.enFazla} onChange={(e) => degis({ olcum: { ...f.olcum, enFazla: e.target.value } })} />
              </div>
              <label className="onay-kutusu">
                <input type="checkbox" checked={f.olcum.kapsayici} onChange={(e) => degis({ olcum: { ...f.olcum, kapsayici: e.target.checked } })} />
                {T.olcumKapsayici}
              </label>
            </div>
          )}
        </details>
      )}

      <section className="filtre-onizleme" aria-labelledby={id('onizleme')}>
        <h4 id={id('onizleme')}>{T.onizleme}</h4>
        <div role="status">
          {sorun ? (
            <p className="ikincil">
              {T.onizlemeYok} {sorun}
            </p>
          ) : (
            <>
              <p className="filtre-cumlesi">{filtreCumlesi(taslak, tanim)}</p>
              <p>
                <strong>{T.onizlemeSayilari(onizleme)}</strong>
              </p>
            </>
          )}
        </div>
      </section>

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

function FiltreSatiri({ f, liste, i, duzenle, mesajVer, yazilabilir, arsivde }) {
  const { dizin, yenile } = useVeri()
  const baglam = useTanimBaglami()
  const [hata, setHata] = useState(null)
  const onizleme = useMemo(() => (arsivde ? null : filtreOnizlemesi(f, dizin.mekanlar, eslesmeDizini(dizin, [f]))), [f, dizin, arsivde])

  const tasi = async (yon) => {
    try {
      await tanimlariSirala('filtre', siraDegisimi(liste, f.anahtar, yon))
      await yenile()
      mesajVer(T.siraKaydedildi)
    } catch (e) {
      setHata(e.message)
    }
  }
  const aktifYap = async (aktif) => {
    const yeni = { ...f, aktif }
    const sorun = filtreDenetle(f, yeni, baglam)
    if (sorun) return setHata(sorun)
    try {
      await filtreKaydet(yeni)
      await yenile()
      mesajVer(aktif ? T.geriAlindi(f.etiket) : T.arsivlendi(f.etiket))
    } catch (e) {
      setHata(e.message)
    }
  }

  return (
    <li className="tanim-satiri">
      <div className="tanim-satiri-ust">
        <span className="tanim-adi">{f.etiket}</span>
        <span className="tanim-rozetleri">
          <span className="rozet rozet-tip">{T.nesne[f.seviye]}</span>
          {f.olcum && <span className="rozet rozet-tip">{T.olcumRozet}</span>}
        </span>
      </div>
      <p className="tanim-satiri-alt filtre-cumlesi">{filtreCumlesi(f, dizin.tanim)}</p>
      {onizleme && <p className="tanim-satiri-alt">{T.onizlemeSayilari(onizleme)}</p>}
      {yazilabilir && (
        <div className="tanim-eylemleri">
          {!arsivde && <SiraDugmeleri etiket={f.etiket} ilk={i === 0} son={i === liste.length - 1} tasi={tasi} />}
          {!arsivde && (
            <button type="button" className="dugme dugme-ikincil dugme-kucuk" aria-label={T.duzenleEtiket(f.etiket)} onClick={() => duzenle(f.anahtar)}>
              {T.duzenle}
            </button>
          )}
          <button
            type="button"
            className="dugme dugme-ikincil dugme-kucuk"
            aria-label={arsivde ? T.geriAlEtiket(f.etiket) : T.arsivleEtiket(f.etiket)}
            onClick={() => aktifYap(arsivde)}
          >
            {arsivde ? T.geriAl : T.arsivle}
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

/** "Filtreler" sekmesi: sıralı liste (sitedeki filtre çubuğuyla aynı sıra), kurucu, arşiv, son değişiklikler. */
export default function FiltreYonetimi({ koru, kirliBildir }) {
  const { dizin } = useVeri()
  const { tanim } = dizin
  const kimlik = useId()
  const [duzenlenen, setDuzenlenen] = useState(null)
  const [mesaj, setMesaj] = useState('')
  const [yenileme, setYenileme] = useState(0)
  const yazilabilir = dizin.tanimTablolari
  const arsiv = tanim.tumFiltreler.filter((f) => f.aktif === false)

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
    const mevcut = duzenlenen === 'yeni' ? null : tanim.tumFiltreler.find((f) => f.anahtar === duzenlenen)
    return <FiltreFormu key={duzenlenen} mevcut={mevcut} kapat={(m) => (m ? kapat(m) : koru(() => kapat('')))} kirliBildir={kirliBildir} />
  }

  return (
    <div className="tanim-yonetimi">
      <TablolarYokUyarisi />
      <p className="basari-mesaji" role="status">
        {mesaj}
      </p>
      {yazilabilir && (
        <button type="button" className="dugme" onClick={() => setDuzenlenen('yeni')}>
          {T.yeniFiltre}
        </button>
      )}
      <ul id={`${kimlik}-liste`} tabIndex={-1} className="tanim-listesi" aria-label={METIN.panel.sekmeler.filtreler}>
        {tanim.filtreler.map((f, i) => (
          <FiltreSatiri key={f.anahtar} f={f} liste={tanim.filtreler} i={i} duzenle={setDuzenlenen} mesajVer={mesajVer} yazilabilir={yazilabilir} />
        ))}
      </ul>
      {arsiv.length > 0 && (
        <details className="arsiv-bolumu">
          <summary>{T.arsiv(arsiv.length)}</summary>
          <p className="ipucu">{T.arsivAciklama}</p>
          <ul className="tanim-listesi">
            {arsiv.map((f) => <FiltreSatiri key={f.anahtar} f={f} arsivde mesajVer={mesajVer} yazilabilir={yazilabilir} />)}
          </ul>
        </details>
      )}
      {yazilabilir && <SonDegisiklikler tablo="filtre_tanimlari" yenileme={yenileme} />}
    </div>
  )
}
