import { useId, useMemo, useState } from 'react'
import { kayitListesi } from '../../lib/panelKriter.js'
import { useVeri } from '../../lib/veriBaglami.js'
import { METIN } from '../../sabitler.js'

const P = METIN.panel
const TURLER = ['tumu', 'binalar', 'girisler', 'mekanlar']
const turAdi = (t) => (t === 'tumu' ? P.tumu : P[t])

/**
 * Aranabilir kayıt listesi (haritanın klavye ve dokunma alternatifi).
 * secim: açık kayıt ('mekanlar:3' …); sec(secim): kaydı aç.
 */
export default function KayitListesi({ secim, sec }) {
  const { dizin } = useVeri()
  const kimlik = useId()
  const [metin, setMetin] = useState('')
  const [tur, setTur] = useState('tumu')
  const [bos, setBos] = useState(false)
  const [dogrulanmamis, setDogrulanmamis] = useState(false)
  const liste = useMemo(() => kayitListesi(dizin, { metin, tur, bos, dogrulanmamis }), [dizin, metin, tur, bos, dogrulanmamis])

  return (
    <section className="kayit-bulucu" aria-labelledby={`${kimlik}-baslik`}>
      <h3 id={`${kimlik}-baslik`}>{P.listeBaslik}</h3>
      <div className="form-alani">
        <label htmlFor={`${kimlik}-ara`}>{P.ara}</label>
        <input
          id={`${kimlik}-ara`}
          type="search"
          autoComplete="off"
          value={metin}
          onChange={(e) => setMetin(e.target.value)}
          aria-describedby={`${kimlik}-ara-ipucu`}
        />
        <p id={`${kimlik}-ara-ipucu`} className="ipucu">
          {P.araIpucu}
        </p>
      </div>
      <div className="tur-secici" role="group" aria-label={P.turFiltre}>
        {TURLER.map((t) => (
          <button key={t} type="button" className="dugme dugme-kucuk" aria-pressed={tur === t} onClick={() => setTur(t)}>
            {turAdi(t)}
          </button>
        ))}
      </div>
      <div className="eksik-filtreleri">
        <label className="onay-kutusu">
          <input type="checkbox" checked={bos} onChange={(e) => setBos(e.target.checked)} />
          {P.bosOlanlar}
        </label>
        <label className="onay-kutusu">
          <input type="checkbox" checked={dogrulanmamis} onChange={(e) => setDogrulanmamis(e.target.checked)} />
          {P.dogrulanmamisOlanlar}
        </label>
      </div>
      <p className="ikincil kayit-sayisi" role="status">
        {P.sonucSayisi(liste.length)}
      </p>
      {liste.length === 0 ? (
        <p>{P.listeBos}</p>
      ) : (
        <ul className="kayit-listesi" aria-label={P.listeEtiketi}>
          {liste.map((x) => {
            const anahtar = `${x.tablo}:${x.kayit.id}`
            const secili = anahtar === secim
            return (
              <li key={anahtar}>
                <button type="button" className="kayit-satiri" aria-current={secili ? 'true' : undefined} onClick={() => sec(anahtar)}>
                  <span className="kayit-satiri-ust">
                    {/* Erişilebilir ad görünen metnin kendisidir; parçalar gizli virgüllerle ayrılır (WCAG 2.5.3). */}
                    <span className={`kayit-turu kayit-turu-${x.tablo}`}>{P.turEtiketi[x.tablo]}</span>
                    <span className="visually-hidden">: </span>
                    <span className="kayit-adi">{x.kayit.ad}</span>
                    {secili && <span className="ikincil"><span className="visually-hidden">,</span> {P.acikKayit}</span>}
                  </span>
                  <span className="kayit-satiri-alt">
                    <span className="visually-hidden">, </span>
                    {x.tablo !== 'binalar' && (
                      <span>
                        {x.binaAd}
                        <span className="visually-hidden">, </span>
                      </span>
                    )}
                    <span>{x.doluluk ? P.doluluk(x.doluluk) : P.binaOzeti(x.girisSayisi, x.mekanSayisi)}</span>
                    {x.eksik.bos && (
                      <span className="eksik-isareti">
                        <span className="visually-hidden">, </span>
                        <span aria-hidden="true">○ </span>
                        {P.eksikIsareti.bos}
                      </span>
                    )}
                    {x.eksik.dogrulanmamis && (
                      <span className="eksik-isareti">
                        <span className="visually-hidden">, </span>
                        <span aria-hidden="true">? </span>
                        {P.eksikIsareti.dogrulanmamis}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
