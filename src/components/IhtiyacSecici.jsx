import { useState } from 'react'
import { useVeri } from '../lib/veriBaglami.js'
import { filtreAciklamasi, filtreIkonu, ihtiyacGruplari } from '../lib/ihtiyac.js'
import { METIN } from '../sabitler.js'
import Ikon from './Ikon.jsx'

const M = METIN.ihtiyac

// İhtiyaç (filtre) seçimi: iki grup, büyük aç/kapa düğmeleri (aria-pressed).
// Filtreler, sırası ve etiketleri tanımlardan (dizin.tanim) gelir.
// Mobilde (≤ 700 px) liste katlıdır: başlık düğmesi seçili ihtiyaçları gösterir ve listeyi açar;
// böylece sonuçlar bandın hemen altında görünür. Masaüstünde liste her zaman açıktır.
// sonu: listenin sonuna eklenen öğe (mobilde "Sonuçlara geç").
export default function IhtiyacSecici({ secili, degistir, temizle, sonu }) {
  const { dizin } = useVeri()
  const [acikMobil, setAcikMobil] = useState(false)
  const tanim = dizin?.tanim
  if (!tanim) return null
  const seciliAdlar = secili.map((a) => tanim.filtreBul(a)?.etiket).filter(Boolean)

  return (
    <section className="ihtiyac-secici" aria-labelledby="ihtiyac-baslik">
      <h2 id="ihtiyac-baslik" className="ihtiyac-baslik">
        <span className="ihtiyac-baslik-metin">{M.baslik}</span>
        <button
          type="button"
          className="ihtiyac-ac"
          aria-expanded={acikMobil}
          aria-controls="ihtiyac-icerik"
          onClick={() => setAcikMobil(!acikMobil)}
        >
          <span className="ihtiyac-ac-metin">
            <span>{M.baslik}</span>
            <span className="ihtiyac-ac-ozet">{seciliAdlar.length ? seciliAdlar.join(', ') : M.secili(0)}</span>
          </span>
          <span className="ihtiyac-ac-isaret" aria-hidden="true">
            {acikMobil ? '▾' : '▸'}
          </span>
        </button>
      </h2>
      <div id="ihtiyac-icerik" className={`ihtiyac-icerik${acikMobil ? ' acik' : ''}`}>
        <p className="ihtiyac-giris">{M.giris}</p>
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
                      // Erişilebilir ad görünen metnin tamamı: ad + açıklama (WCAG 2.5.3).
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
                      {/* Seçili olduğu kutu + sözcükle gösterilir; ✓ yalnızca "Uygun" içindir (K-1).
                          Durumu ekran okuyucuya aria-pressed bildirir. */}
                      <span className="ihtiyac-isaret" aria-hidden="true">
                        <span className="ihtiyac-kutu" />
                        {acik ? M.seciliIsaret : M.secIsaret}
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
        {sonu}
      </div>
    </section>
  )
}
