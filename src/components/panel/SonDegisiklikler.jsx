import { useEffect, useId, useState } from 'react'
import { degisiklikleriGetir, ornekVeriModu } from '../../lib/veri.js'
import { useVeri } from '../../lib/veriBaglami.js'
import { degisiklikOzeti } from '../../lib/tanimMetinleri.js'
import { METIN, tarihMetni } from '../../sabitler.js'

const T = METIN.panel.tanim

/** degisiklik_kaydi'ndan son 20 kayıt: kim, ne zaman, ne. yenileme: değişince yeniden yükler. */
export default function SonDegisiklikler({ tablo, yenileme }) {
  const { dizin } = useVeri()
  const kimlik = useId()
  const [liste, setListe] = useState(null)
  const [hata, setHata] = useState(null)

  useEffect(() => {
    let iptal = false
    degisiklikleriGetir({ tablo, sinir: 20 }).then(
      (l) => !iptal && setListe(l),
      (e) => !iptal && setHata(e.message),
    )
    return () => {
      iptal = true
    }
  }, [tablo, yenileme])

  return (
    <section className="son-degisiklikler" aria-labelledby={`${kimlik}-baslik`}>
      <h3 id={`${kimlik}-baslik`}>{T.sonDegisiklikler}</h3>
      {hata ? (
        <p className="hata-mesaji" role="alert">{`${METIN.islemHatasi}: ${hata}`}</p>
      ) : !liste ? (
        <p>{METIN.yukleniyor}</p>
      ) : liste.length === 0 ? (
        <p className="ikincil">{T.degisiklikYok}</p>
      ) : (
        <ol className="degisiklik-listesi">
          {liste.map((d) => {
            const etiket = d.yeni?.etiket ?? d.eski?.etiket ?? d.anahtar
            const ozet = degisiklikOzeti(d, dizin.tanim)
            return (
              <li key={d.id}>
                <p>
                  <strong>{etiket}</strong> · <span className={`islem islem-${d.islem}`}>{T.islem[d.islem]}</span>
                </p>
                {ozet && <p className="degisiklik-ozeti">{ozet}</p>}
                <p className="ikincil">
                  <time dateTime={d.tarih}>{tarihMetni(d.tarih)}</time> · {d.eposta ?? (ornekVeriModu ? T.ornekKim : T.kimBilinmiyor)}
                </p>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
