import { useState } from 'react'
import { gurultuMetni } from '../../lib/gorunenDeger.js'
import { gurultuZamanlari } from '../../lib/kartOzeti.js'
import { METIN, kisaTarih } from '../../sabitler.js'
import Ikon from '../Ikon.jsx'
import OzellikSatiri from '../OzellikSatiri.jsx'
import KriterSatiri, { Kaynak } from './KriterSatiri.jsx'
import SesOlcumu from './SesOlcumu.jsx'

const O = METIN.mekan

/** Ortam: gürültü (yalnızca kategori ve "sınıra yakın"; dB yok), ışık, oturma ve "Ortam sesini ölç". */
export default function Ortam({ mekan, dizin }) {
  const [olcum, setOlcum] = useState(false)
  const oku = (a) => dizin.alan('mekan', mekan.id, a)
  const { yogun, sakin } = gurultuZamanlari(mekan, dizin)
  const db = oku('gurultu_yogun_db')
  return (
    <section className="detay-bolum" aria-labelledby="detay-ortam">
      <h2 id="detay-ortam">{O.ortam}</h2>
      <ul className="kriter-listesi">
        <OzellikSatiri ozellik="gurultu_yogun" etiket={O.gurultuYogun} deger={yogun && gurultuMetni(yogun)} durum={yogun?.durum}>
          {/* Doğrulanmış ölçüm varsa kaynak ölçümdür; yalnızca tarihi yazılır, sayı yazılmaz. */}
          {yogun && <Kaynak alan={db?.durum === 'dogrulanmis' ? db : oku('gurultu_yogun')} />}
          {yogun && db?.olcum_zamani && <p className="kriter-kaynak">{O.olcumTarihi(kisaTarih(db.olcum_zamani))}</p>}
        </OzellikSatiri>
        {sakin && (
          <OzellikSatiri ozellik="gurultu_sakin" etiket={O.gurultuSakin} deger={gurultuMetni(sakin)} durum={sakin.durum}>
            <Kaynak alan={oku('gurultu_sakin')} />
          </OzellikSatiri>
        )}
        {['baskin_isik', 'acik_floresan', 'oturma']
          .map((a) => dizin.tanim.kriterBul(a))
          .filter(Boolean)
          .map((k) => (
            <KriterSatiri key={k.anahtar} kriter={k} alan={oku(k.anahtar)} />
          ))}
      </ul>
      {/* Bölüm kapanınca bileşen kaldırılır ve mikrofon kapanır. */}
      <button type="button" className="dugme dugme-ikincil" aria-expanded={olcum} aria-controls="ses-bolumu" onClick={() => setOlcum(!olcum)}>
        <Ikon ad="ses" boyut={20} />
        {METIN.kart.ses.olc}
      </button>
      <div id="ses-bolumu">{olcum && <SesOlcumu kayitli={yogun} />}</div>
    </section>
  )
}
