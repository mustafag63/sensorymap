import { useState } from 'react'
import { dokunmaAnahtari } from '../../lib/topluluk.js'
import { olcumGecerli } from '../../lib/dizin.js'
import { gurultuMetni } from '../../lib/gorunenDeger.js'
import { gurultuZamanlari } from '../../lib/kartOzeti.js'
import { METIN, tamTarih } from '../../sabitler.js'
import Ikon from '../Ikon.jsx'
import OzellikSatiri from '../OzellikSatiri.jsx'
import KriterSatiri, { Kaynak } from './KriterSatiri.jsx'
import { useAnlikOy } from '../../lib/useAnlikOy.js'
import { ORTAM_KRITERLERI } from '../../lib/detayBolumleri.js'
import SatirKatkisi, { KatkiMesaji } from './SatirKatkisi.jsx'
import SesOlcumu from './SesOlcumu.jsx'
import SuAn from './SuAn.jsx'

const O = METIN.mekan

/** Ortam: gürültü (yalnızca kategori ve "sınıra yakın"; dB yok), ışık, oturma ve "Ortam sesini ölç". */
export default function Ortam({ mekan, dizin }) {
  const [olcum, setOlcum] = useState(false)
  const oku = (a) => dizin.alan('mekan', mekan.id, a)
  const { yogun, sakin } = gurultuZamanlari(mekan, dizin)
  const db = oku('gurultu_yogun_db')
  // En yeni bilgi geçerli: kullanıcı ölçümden sonra değiştirdiyse ölçüm gösterilmez.
  const olcumVar = olcumGecerli(oku('gurultu_yogun'), db)
  const anlikOy = useAnlikOy(mekan.id)
  const katki = (a) => ({ yer: 'ortam', nesne_turu: 'mekan', nesne_id: mekan.id, kriter: dizin.tanim.kriterBul(a) })
  return (
    <section className="detay-bolum" aria-labelledby="detay-ortam">
      <h2 id="detay-ortam">{O.ortam}</h2>
      <ul className="kriter-listesi">
        <OzellikSatiri ozellik="gurultu_yogun" etiket={O.gurultuYogun} deger={yogun && gurultuMetni(yogun)} durum={yogun?.durum} ac={dokunmaAnahtari(dizin, katki('gurultu_yogun'))}>
          {/* Doğrulanmış ölçüm varsa kaynak ölçümdür; yalnızca tarihi yazılır, sayı yazılmaz. */}
          <SatirKatkisi {...katki('gurultu_yogun')}>{yogun && <Kaynak alan={olcumVar ? db : oku('gurultu_yogun')} />}</SatirKatkisi>
          {yogun && olcumVar && db.olcum_zamani && <p className="kriter-kaynak">{O.olcumTarihi(tamTarih(db.olcum_zamani))}</p>}
        </OzellikSatiri>
        {sakin && (
          <OzellikSatiri ozellik="gurultu_sakin" etiket={O.gurultuSakin} deger={gurultuMetni(sakin)} durum={sakin.durum} ac={dokunmaAnahtari(dizin, katki('gurultu_sakin'))}>
            <SatirKatkisi {...katki('gurultu_sakin')}>
              <Kaynak alan={oku('gurultu_sakin')} />
            </SatirKatkisi>
          </OzellikSatiri>
        )}
        {ORTAM_KRITERLERI.map((a) => dizin.tanim.kriterBul(a))
          .filter(Boolean)
          .map((k) => (
            <KriterSatiri key={k.anahtar} alan={oku(k.anahtar)} {...katki(k.anahtar)} />
          ))}
      </ul>
      {dizin.toplulukAcik && <SuAn mekanId={mekan.id} />}
      {/* Bölüm kapanınca bileşen kaldırılır ve mikrofon kapanır. */}
      <button type="button" className="dugme dugme-ikincil" aria-expanded={olcum} aria-controls="ses-bolumu" onClick={() => setOlcum(!olcum)}>
        <Ikon ad="ses" boyut={20} />
        {METIN.kart.ses.olc}
      </button>
      <div id="ses-bolumu">{olcum && <SesOlcumu kayitli={yogun} oyaEkle={dizin.toplulukAcik ? (kategori) => anlikOy('gurultu', kategori, 'ses_olcumu', 'ses') : null} />}</div>
      <KatkiMesaji satir="ses" />
    </section>
  )
}
