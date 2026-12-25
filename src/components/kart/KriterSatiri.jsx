import { olcumCihaziEtiketi, sinirDisi } from '../../data/kriterler.js'
import { useVeri } from '../../lib/veriBaglami.js'
import { durumu } from '../../lib/dizin.js'
import { degerKaynagi } from '../../lib/kartOzeti.js'
import { dokunmaAnahtari } from '../../lib/topluluk.js'
import { gorunenDeger } from '../../lib/gorunenDeger.js'
import { METIN, tamTarih, tarihMetni } from '../../sabitler.js'
import Ikon from '../Ikon.jsx'
import OzellikSatiri from '../OzellikSatiri.jsx'
import SatirKatkisi from './SatirKatkisi.jsx'

/** Değerin kaynağı: kim, ne zaman ("Ekip yerinde kontrol etti · 3 Aralık 2026, 14:32"). */
export function Kaynak({ alan }) {
  const kaynak = degerKaynagi(alan)
  return kaynak && <p className="kriter-kaynak">{METIN.kart.kaynak[kaynak](tamTarih(alan.guncelleme))}</p>
}

/**
 * Bir kriterin etiketi, değeri, güvenilirliği, kaynağı, (varsa) uyarısı ve katkı eylemleri (SatirKatkisi).
 * yer: satırın sayfadaki bölümü ('giris' | 'kat' | 'ortam' | 'tum' | 'bekleyen'); ek: etiketin yanındaki ad (ör. giriş).
 * notlar: METIN.kart.gurultuNot anahtarları (yoğun saat gürültüsü için ±3 dB notları).
 */
export default function KriterSatiri({ kriter, alan, yer, nesne_turu, nesne_id, ek = null, notlar = [] }) {
  const { dizin } = useVeri()
  const { tanim } = dizin
  const { degerMetni } = tanim
  const sinir = sinirDisi(kriter, alan?.deger)
  const cihaz = olcumCihaziEtiketi(alan?.olcum_cihazi)

  return (
    <OzellikSatiri
      ozellik={kriter.anahtar}
      etiket={ek ? `${kriter.etiket} (${ek})` : kriter.etiket}
      deger={alan?.deger != null ? gorunenDeger(tanim, kriter.anahtar, alan.deger) : null}
      durum={durumu(alan)}
      uzun={kriter.tip === 'metin'}
      ac={dokunmaAnahtari(dizin, { yer, nesne_turu, nesne_id, kriter })}
    >
      {sinir && (
        <p className="kriter-uyari">
          <Ikon ad="uyari" />
          <span>
            {sinir.enAz != null
              ? METIN.kart.sinirAz(degerMetni(kriter.anahtar, String(sinir.enAz)))
              : METIN.kart.sinirFazla(degerMetni(kriter.anahtar, String(sinir.enFazla)))}
          </span>
        </p>
      )}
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
      <SatirKatkisi yer={yer} nesne_turu={nesne_turu} nesne_id={nesne_id} kriter={kriter}>
        <Kaynak alan={alan} />
      </SatirKatkisi>
    </OzellikSatiri>
  )
}
