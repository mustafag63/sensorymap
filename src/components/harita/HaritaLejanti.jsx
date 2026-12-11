import { METIN } from '../../sabitler.js'
import { BASAMAKSIZ_SVG, KAPI_SVG } from './ikonlar.js'

const H = METIN.harita
const L = H.lejantOgeler

/**
 * İşaretçilerin anlamı. Örnekler haritadaki işaretçilerle aynı sınıflarla çizilir (renk + kenar
 * biçimi + metin). Açılır kapanır (details): haritayı örtmesin; klavyeyle açılır.
 */
export default function HaritaLejanti() {
  const ornek = (sinif, metin) => (
    <span className={`isaret ${sinif} lejant-ornek`} aria-hidden="true">
      {metin}
    </span>
  )
  const svg = (s) => <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: s }} />
  return (
    <details className="harita-lejant">
      <summary>{H.lejant}</summary>
      <ul>
        <li>
          <span className="isaret isaret-bina lejant-ornek" aria-hidden="true">
            <span className="isaret-rozet">3</span>
          </span>
          {L.bina}
        </li>
        <li>{ornek('isaret-mekan sonuc-uygun', 'A')} {L.uygun}</li>
        <li>{ornek('isaret-mekan sonuc-eksik', 'A')} {L.eksik}</li>
        <li>{ornek('isaret-mekan sonuc-uygun_degil', 'A')} {L.uygun_degil}</li>
        <li>
          <span className="isaret isaret-giris lejant-ornek" aria-hidden="true">{svg(KAPI_SVG)}</span> {L.giris}
        </li>
        <li>
          <span className="isaret isaret-giris basamaksiz lejant-ornek" aria-hidden="true">{svg(BASAMAKSIZ_SVG)}</span> {L.basamaksiz}
        </li>
        <li>
          <span className="isaret isaret-giris onerilen lejant-ornek" aria-hidden="true">{svg(KAPI_SVG)}</span> {L.onerilen}
        </li>
      </ul>
      <p>{H.lejantNot}</p>
    </details>
  )
}
