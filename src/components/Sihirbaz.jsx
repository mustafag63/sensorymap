import { useEffect, useRef, useState } from 'react'
import { filtreGrubu, ihtiyacGruplari } from '../lib/ihtiyac.js'
import { metindenIhtiyac } from '../lib/metindenIhtiyac.js'
import { METIN } from '../sabitler.js'
import { AmacDugmeleri, Anlamlar, FiltreDugmeleri } from './IhtiyacSecici.jsx'
import SecimDugmesi from './SecimDugmesi.jsx'

const S = METIN.sihirbaz

// Adım 2: fiziksel filtreler. Adım 3: kalanların hepsi (ortam ve panelde eklenip gruplanamayanlar).
function adimlariKur(tanim) {
  const gruplar = ihtiyacGruplari(tanim.filtreler, tanim)
  const ulasim = gruplar.filter((g) => g.grup === 'fiziksel').flatMap((g) => g.filtreler)
  const ortam = gruplar.filter((g) => g.grup !== 'fiziksel').flatMap((g) => g.filtreler)
  return [{ ad: 'amac' }, { ad: 'ulasim', filtreler: ulasim }, { ad: 'ortam', filtreler: ortam }].filter((a) => !a.filtreler || a.filtreler.length > 0)
}

/** Kısaca yazma kutusu. Metin yalnızca burada, bellekte işlenir; gönderilmez, saklanmaz, adrese yazılmaz. */
function KisacaYaz({ tanim, amac, amacSec, secili, secimleriKoy, degistir, bitir }) {
  const [metin, setMetin] = useState('')
  const [anlasilan, setAnlasilan] = useState(null) // { amac, ihtiyaclar }: ilk anlaşılan; çipler bunlardan
  const [hepsi, setHepsi] = useState(false)
  const bos = anlasilan && !anlasilan.amac && anlasilan.ihtiyaclar.length === 0

  const anla = (e) => {
    e.preventDefault()
    if (!metin.trim()) return
    const a = metindenIhtiyac(metin, tanim)
    setAnlasilan(a)
    setHepsi(false)
    amacSec(a.amac)
    secimleriKoy(a.ihtiyaclar)
  }
  const gorunen = anlasilan ? tanim.filtreler.filter((f) => hepsi || bos || anlasilan.ihtiyaclar.includes(f.anahtar)) : []
  const adlar = anlasilan && [...anlasilan.ihtiyaclar.map((a) => METIN.ihtiyac.kisaAd(tanim.filtreBul(a))), ...(anlasilan.amac ? [METIN.amac.adlar[anlasilan.amac]] : [])]

  return (
    <>
      <form className="kisaca-yaz" onSubmit={anla}>
        <label htmlFor="kisaca-yaz">{S.yaz}</label>
        <div className="kisaca-yaz-satiri">
          {/* spellCheck kapalı: bazı tarayıcılar yazılanı denetim için dışarı gönderir. */}
          <input id="kisaca-yaz" type="text" value={metin} placeholder={S.yazOrnek} autoComplete="off" spellCheck={false} maxLength={200} onChange={(e) => setMetin(e.target.value)} />
          <button type="submit" className="dugme dugme-ikincil">
            {S.yazGonder}
          </button>
        </div>
      </form>
      <p className="anlasilan-mesaj" role="status">
        {anlasilan && (bos ? S.anlasilmadi : S.anladigim(adlar.join(' · ')))}
      </p>
      {anlasilan && (
        <div className="anlasilan" role="group" aria-label={S.cipler}>
          <ul className="ihtiyaclar">
            {gorunen.map((f) => (
              <li key={f.anahtar}>
                <SecimDugmesi secili={secili.includes(f.anahtar)} ikon="nokta" onClick={() => degistir(f.anahtar)}>
                  {f.etiket}
                </SecimDugmesi>
              </li>
            ))}
            {anlasilan.amac && (
              <li>
                <SecimDugmesi secili={amac === anlasilan.amac} ikon="nokta" onClick={() => amacSec(amac === anlasilan.amac ? null : anlasilan.amac)}>
                  {METIN.amac.adlar[anlasilan.amac]}
                </SecimDugmesi>
              </li>
            )}
          </ul>
          <div className="sihirbaz-eylemler">
            <button type="button" className="dugme" onClick={bitir}>
              {bos ? S.goster : S.evetGoster}
            </button>
            {!bos && !hepsi && (
              <button type="button" className="dugme dugme-ikincil" onClick={() => setHepsi(true)}>
                {S.baskaEkle}
              </button>
            )}
          </div>
        </div>
      )}
    </>
  )
}

/**
 * İlk giriş: "Nasıl bir yer arıyorsun?" Sonuç listesinin üstünde, sayfanın içinde. Seçimler bitene kadar
 * yalnızca burada durur. bitir({ amac, ihtiyaclar }), gec(): "Şimdilik geç" (Esc de aynı).
 */
export default function Sihirbaz({ tanim, bitir, gec }) {
  const [no, setNo] = useState(0)
  const [amac, setAmac] = useState(null)
  const [secili, setSecili] = useState([])
  const [yok, setYok] = useState([]) // "İhtiyacım yok" / "Fark etmez" denen adımlar
  const adimBasligi = useRef(null)
  const sonAdim = useRef(no)

  const adimlar = adimlariKur(tanim)
  const adim = adimlar[no]
  const son = no === adimlar.length - 1

  // Her adımda odak adımın başlığına; ilk açılışta sayfanın odağı çalınmaz.
  useEffect(() => {
    if (sonAdim.current === no) return
    sonAdim.current = no
    adimBasligi.current?.focus()
  }, [no])

  const tamamla = (ihtiyaclar = secili) => bitir({ amac, ihtiyaclar: tanim.filtreleriCoz(ihtiyaclar.join(',')) })
  const ilerle = (ihtiyaclar) => (son ? tamamla(ihtiyaclar) : setNo(no + 1))
  const degistir = (a) => {
    setSecili((s) => (s.includes(a) ? s.filter((x) => x !== a) : [...s, a]))
    setYok((y) => y.filter((x) => !adimlar.find((z) => z.ad === x)?.filtreler.some((f) => f.anahtar === a)))
  }
  const adimsiz = () => secili.filter((a) => !adim.filtreler.some((f) => f.anahtar === a))
  const hicbiri = () => {
    setSecili(adimsiz())
    setYok((y) => (y.includes(adim.ad) ? y.filter((x) => x !== adim.ad) : [...y, adim.ad]))
  }
  // Atla: bu adımda seçim yapmadan ilerler.
  const atla = () => {
    if (adim.ad === 'amac') {
      setAmac(null)
      ilerle(secili)
      return
    }
    setSecili(adimsiz())
    ilerle(adimsiz())
  }

  return (
    <section
      className="sihirbaz"
      aria-labelledby="sihirbaz-baslik"
      onKeyDown={(e) => {
        if (e.key === 'Escape') gec()
      }}
    >
      <div className="sihirbaz-ust">
        <h1 id="sihirbaz-baslik" tabIndex={-1}>
          {S.baslik}
        </h1>
        <p className="sihirbaz-ilerleme">
          <span aria-hidden="true">
            {no + 1} / {adimlar.length}
          </span>
          <span className="visually-hidden">{S.ilerleme(no + 1, adimlar.length)}</span>
        </p>
      </div>
      <fieldset key={adim.ad} className="ihtiyac-grubu">
        <legend>
          <h2 ref={adimBasligi} tabIndex={-1}>
            {S.sorular[adim.ad]}
          </h2>
        </legend>
        {adim.ad === 'amac' ? (
          <AmacDugmeleri
            secili={amac}
            sec={(a) => {
              setAmac(a)
              ilerle()
            }}
          />
        ) : (
          <>
            <p className="ihtiyac-giris">{METIN.ihtiyac.giris}</p>
            <FiltreDugmeleri filtreler={adim.filtreler} grup={filtreGrubu(adim.filtreler[0], tanim)} secili={secili} degistir={degistir}>
              <SecimDugmesi secili={yok.includes(adim.ad)} ikon="nokta" onClick={hicbiri}>
                {S.hicbiri[adim.ad]}
              </SecimDugmesi>
            </FiltreDugmeleri>
            <Anlamlar filtreler={adim.filtreler} />
          </>
        )}
      </fieldset>
      {adim.ad === 'amac' && (
        <KisacaYaz tanim={tanim} amac={amac} amacSec={setAmac} secili={secili} secimleriKoy={setSecili} degistir={degistir} bitir={() => tamamla()} />
      )}
      <div className="sihirbaz-eylemler">
        {adim.ad !== 'amac' && (
          <button type="button" className="dugme" onClick={() => ilerle(secili)}>
            {son ? S.goster : S.devam}
          </button>
        )}
        {no > 0 && (
          <button type="button" className="dugme dugme-ikincil" onClick={() => setNo(no - 1)}>
            {METIN.geri}
          </button>
        )}
        <button type="button" className="dugme dugme-ikincil" onClick={atla}>
          {S.atla}
        </button>
      </div>
      <button type="button" className="metin-dugmesi sihirbaz-gec" onClick={gec}>
        {S.gec}
      </button>
    </section>
  )
}
