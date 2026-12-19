import { olcumCihaziEtiketi, sinirDisi } from '../../data/kriterler.js'
import { useVeri } from '../../lib/veriBaglami.js'
import { durumu } from '../../lib/dizin.js'
import { degerKaynagi } from '../../lib/kartOzeti.js'
import { gorunenDeger } from '../../lib/gorunenDeger.js'
import { METIN, kisaTarih, tarihMetni } from '../../sabitler.js'
import OzellikSatiri from '../OzellikSatiri.jsx'

/** Değerin kaynağı: kim, ne zaman ("Ekip yerinde kontrol etti · 3 Ara"). */
export function Kaynak({ alan }) {
  const kaynak = degerKaynagi(alan)
  return kaynak && <p className="kriter-kaynak">{METIN.kart.kaynak[kaynak](kisaTarih(alan.guncelleme))}</p>
}

/**
 * Bir kriterin etiketi, değeri, güvenilirliği, kaynağı ve (varsa) uyarısı. children: doğrulama/itiraz alanı.
 * notlar: METIN.kart.gurultuNot anahtarları (yoğun saat gürültüsü için ±3 dB notları).
 */
export default function KriterSatiri({ kriter, alan, notlar = [], children }) {
  const { tanim } = useVeri().dizin
  const { degerMetni } = tanim
  const sinir = sinirDisi(kriter, alan?.deger)
  const cihaz = olcumCihaziEtiketi(alan?.olcum_cihazi)

  return (
    <OzellikSatiri
      ozellik={kriter.anahtar}
      etiket={kriter.etiket}
      deger={alan?.deger != null ? gorunenDeger(tanim, kriter.anahtar, alan.deger) : null}
      durum={durumu(alan)}
      uzun={kriter.tip === 'metin'}
    >
      {sinir && (
        <p className="kriter-uyari">
          ⚠{' '}
          {sinir.enAz != null
            ? METIN.kart.sinirAz(degerMetni(kriter.anahtar, String(sinir.enAz)))
            : METIN.kart.sinirFazla(degerMetni(kriter.anahtar, String(sinir.enFazla)))}
        </p>
      )}
      <Kaynak alan={alan} />
      {notlar.map((n) => (
        <p key={n} className="kriter-not">
          {METIN.kart.gurultuNot[n]}
        </p>
      ))}
      {kriter.olcum && alan?.olcum_zamani && (
        <p className="kriter-not">
          {METIN.kart.olcum}: <time dateTime={alan.olcum_zamani}>{tarihMetni(alan.olcum_zamani)}</time>
          {cihaz && ` · ${METIN.kart.olcumCihazi}: ${cihaz}`}
        </p>
      )}
      {children}
    </OzellikSatiri>
  )
}
