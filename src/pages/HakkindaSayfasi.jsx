import { METIN, SONUC_GRUPLARI } from '../sabitler.js'
import { useSayfaBasligi } from '../lib/useSayfaBasligi.js'
import DurumRozeti from '../components/DurumRozeti.jsx'
import SonucRozeti from '../components/SonucRozeti.jsx'
import TercihSil from '../components/TercihSil.jsx'

export default function HakkindaSayfasi() {
  const h = METIN.hakkinda
  useSayfaBasligi(h.baslik)

  return (
    <div className="metin-sayfasi">
      <h1>{h.baslik}</h1>
      {h.amac.map((p) => (
        <p key={p}>{p}</p>
      ))}

      <h2>{h.kiminBaslik}</h2>
      <p>{h.kimin}</p>

      <h2>{h.nasilBaslik}</h2>
      <ol>
        {h.nasil.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ol>

      <h2>{h.sonucBaslik}</h2>
      <p>{h.sonucGiris}</p>
      <ul className="durum-aciklamalari">
        {Object.entries(SONUC_GRUPLARI).map(([sonuc, g]) => (
          <li key={sonuc}>
            <SonucRozeti sonuc={sonuc} /> <span>{g.aciklama}</span>
          </li>
        ))}
      </ul>

      <h2>{h.durumBaslik}</h2>
      <p>{h.durumGiris}</p>
      <ul className="durum-aciklamalari">
        {Object.entries(h.durumlar).map(([durum, aciklama]) => (
          <li key={durum}>
            <DurumRozeti durum={durum} /> <span>{aciklama}</span>
          </li>
        ))}
      </ul>

      <h2>{h.sesBaslik}</h2>
      <p>{h.ses}</p>

      <h2>{h.tercihBaslik}</h2>
      <p>{h.tercih}</p>
      <div className="tercih-sil">
        <TercihSil />
      </div>

      <h2>{h.sinirlilikBaslik}</h2>
      <ul>
        {h.sinirliliklar.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>

      <h2>{h.ekipBaslik}</h2>
      <dl className="ekip-listesi">
        {h.ekip.map(([ad, rol]) => (
          <div key={ad}>
            <dt>{ad}</dt>
            <dd>{rol}</dd>
          </div>
        ))}
      </dl>

      <p className="ipucu">{h.haritaVerisi}</p>
    </div>
  )
}
