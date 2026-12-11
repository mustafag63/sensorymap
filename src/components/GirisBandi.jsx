import { Link } from 'react-router'
import { METIN } from '../sabitler.js'
import Ikon from './Ikon.jsx'

const B = METIN.bant

/**
 * Ana sayfanın üstündeki tam genişlikte giriş bandı: başlık (sayfanın h1'i), alt başlık,
 * arama kutusu (arama), üç adım ve "Kimin için?" satırı. Her zaman görünür; gölge ve animasyon yok.
 */
export default function GirisBandi({ arama }) {
  return (
    <section className="giris-bandi" aria-labelledby="bant-baslik">
      <div className="giris-bandi-ic">
        <h1 id="bant-baslik">{B.baslik}</h1>
        <p className="bant-alt">{B.alt}</p>
        {arama}
        <ol className="bant-adimlar" aria-label={B.adimlarEtiketi}>
          {B.adimlar.map(([ikon, metin]) => (
            <li key={metin}>
              <Ikon ad={ikon} boyut={22} />
              <span>{metin}</span>
            </li>
          ))}
        </ol>
        <p className="bant-kimin">
          <strong>{B.kiminIcin}</strong> {B.kiminIcinMetin} <Link to="/hakkinda">{B.nasilCalisir}</Link>
        </p>
      </div>
    </section>
  )
}
