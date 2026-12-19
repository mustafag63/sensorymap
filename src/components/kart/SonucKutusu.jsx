import { Link } from 'react-router'
import { dogrulamaOzeti, dogrulanmisBilgiVar } from '../../lib/kartOzeti.js'
import { ihtiyacOzeti } from '../../lib/ihtiyac.js'
import { METIN, SONUC_GRUPLARI, kisaTarih } from '../../sabitler.js'
import Oran from '../Oran.jsx'
import SonucRozeti, { UygunlukSekli } from '../SonucRozeti.jsx'

/**
 * Mekân sayfasının üstündeki sonuç. İhtiyaç seçiliyse plaka, farkı anlatan cümle ve her ihtiyaç bir
 * satır; değilse ihtiyaç seçmeye çağrı ("Uygun" sözcüğü yok, K-1). Altında bilgiyi kimin doğruladığı.
 * eslesme: mekanEslesmesi() sonucu ya da null.
 */
export default function SonucKutusu({ mekan, dizin, eslesme, bilgiEkle }) {
  const ozet = eslesme && ihtiyacOzeti(eslesme.detay)
  const dogrulama = dogrulamaOzeti(mekan, dizin)
  return (
    <section className={`sonuc-kutusu${eslesme ? ` sonuc-kutusu-${eslesme.sonuc}` : ''}`} aria-label={METIN.mekan.sonuc}>
      {eslesme ? (
        <>
          <p className="sonuc-kutusu-ust">
            <SonucRozeti sonuc={eslesme.sonuc} buyuk /> <Oran ozet={ozet} />
          </p>
          <p className="plaka-aciklama">{SONUC_GRUPLARI[eslesme.sonuc].aciklama}</p>
          <ul className="ihtiyac-durumlari" aria-label={METIN.liste.ihtiyaclar}>
            {ozet.satirlar.map(({ filtre, isaret }) => {
              const i = METIN.ihtiyacIsaretleri[isaret]
              return (
                <li key={filtre.anahtar} className="ihtiyac-durumu" data-uygunluk={i.uygunluk}>
                  <UygunlukSekli sonuc={i.uygunluk} />
                  <span>
                    {filtre.etiket}: {i.metin}
                  </span>
                </li>
              )
            })}
          </ul>
        </>
      ) : (
        <p>
          {METIN.mekan.ihtiyacYok} <Link to="/">{METIN.mekan.ihtiyacSec}</Link>
        </p>
      )}
      {dogrulama && <p className="ipucu">{METIN.kart.dogrulama(dogrulama, kisaTarih(dogrulama.son))}</p>}
      {!dogrulanmisBilgiVar(mekan, dizin) && (
        <p>
          {METIN.kart.dogrulanmisYok}{' '}
          {bilgiEkle && (
            <button type="button" className="metin-dugmesi" onClick={bilgiEkle}>
              {METIN.kart.bilgiEkle}
            </button>
          )}
        </p>
      )}
    </section>
  )
}
