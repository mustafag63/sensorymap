import { useVeri } from '../lib/veriBaglami.js'
import { filtreAciklamasi, filtreIkonu, ihtiyacGruplari } from '../lib/ihtiyac.js'
import { METIN } from '../sabitler.js'
import Ikon from './Ikon.jsx'

const M = METIN.ihtiyac

// İhtiyaç (filtre) seçimi: iki grup, büyük aç/kapa düğmeleri (aria-pressed).
// Filtreler, sırası ve etiketleri tanımlardan (dizin.tanim) gelir.
// arama: ihtiyaç düğmelerinin hemen üstünde gösterilen arama kutusu.
export default function IhtiyacSecici({ secili, degistir, temizle, arama }) {
  const { dizin } = useVeri()
  const tanim = dizin?.tanim
  if (!tanim) return null

  return (
    <section className="ihtiyac-secici" aria-labelledby="ihtiyac-baslik">
      <h2 id="ihtiyac-baslik">{M.baslik}</h2>
      <p className="ihtiyac-giris">{M.giris}</p>
      {arama}
      {ihtiyacGruplari(tanim.filtreler, tanim).map(({ grup, filtreler }) => (
        <fieldset key={grup} className="ihtiyac-grubu">
          <legend>{M.gruplar[grup]}</legend>
          <ul className="ihtiyaclar">
            {filtreler.map((f) => {
              const acik = secili.includes(f.anahtar)
              const aciklama = filtreAciklamasi(f)
              const id = `ihtiyac-${f.anahtar}`
              return (
                <li key={f.anahtar}>
                  <button
                    type="button"
                    className="ihtiyac"
                    aria-pressed={acik}
                    aria-labelledby={`${id}-etiket`}
                    aria-describedby={aciklama ? `${id}-aciklama` : undefined}
                    onClick={() => degistir(f.anahtar)}
                  >
                    <Ikon ad={filtreIkonu(f, grup)} />
                    <span className="ihtiyac-metin">
                      <span id={`${id}-etiket`} className="ihtiyac-etiket">
                        {f.etiket}
                      </span>
                      {aciklama && (
                        <span id={`${id}-aciklama`} className="ihtiyac-aciklama">
                          {aciklama}
                        </span>
                      )}
                    </span>
                    <span className="ihtiyac-isaret" aria-hidden="true">
                      {acik ? '✓' : '+'}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </fieldset>
      ))}
      <div className="ihtiyac-alt">
        <span>{M.secili(secili.length)}</span>
        <button type="button" className="dugme dugme-ikincil dugme-kucuk" onClick={temizle} disabled={secili.length === 0}>
          {M.temizle}
        </button>
      </div>
    </section>
  )
}
