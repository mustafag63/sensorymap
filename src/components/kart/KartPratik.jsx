import { sinirDisi } from '../../data/kriterler.js'
import { dogrulamaOzeti, girisOlculeri, girisOzeti, gurultuZamanlari, yolTarifiAdresi } from '../../lib/kartOzeti.js'
import { KONUMLAR_YAKLASIK, METIN, kisaTarih } from '../../sabitler.js'
import Ikon from '../Ikon.jsx'

const O = METIN.kart.ozet
const P = METIN.kart.pratik

/**
 * "Gitmeden önce": hangi kapıdan (önerilen giriş, kapı genişliği, eşik, yol tarifi), ne zaman
 * (yoğun / sakin saat gürültüsü; dB yok) ve bilgiyi kim doğruladı. İhtiyaç seçili olsun ya da
 * olmasın görünür. Önerilen giriş girisSirasi.js'ten (girisOzeti); hiçbir şey yoksa çizilmez.
 */
export default function KartPratik({ mekan, dizin }) {
  const { degerMetni, kriterBulTum } = dizin.tanim
  const giris = girisOzeti(mekan, dizin)
  const { yogun, sakin } = gurultuZamanlari(mekan, dizin)
  const dogrulama = dogrulamaOzeti(mekan, dizin)
  if (giris.durum === 'bilgi_yok' && !yogun && !sakin && !dogrulama) return null

  const teyit = (durum) => (durum === 'dogrulanmis' ? '' : ` (${O.teyitEdilmedi})`)
  const olcu = (alan, metin) => {
    if (!alan) return null
    const sinir = sinirDisi(kriterBulTum(alan.alan_adi), alan.deger)
    const uyari = sinir
      ? ` (⚠ ${sinir.enAz != null ? METIN.kart.sinirAz(degerMetni(alan.alan_adi, String(sinir.enAz))) : METIN.kart.sinirFazla(degerMetni(alan.alan_adi, String(sinir.enFazla)))})`
      : ''
    return metin(degerMetni(alan.alan_adi, alan.deger)) + uyari + teyit(alan.durum)
  }
  const olculer = giris.giris ? girisOlculeri(giris.giris, dizin) : null
  const olcuMetni = olculer ? [olcu(olculer.kapi, P.kapi), olcu(olculer.esik, P.esik)].filter(Boolean).join(' · ') : ''
  const adres = giris.giris ? yolTarifiAdresi(giris.giris) : null
  const gurultu = (x) => (O.gurultu[x.deger] ?? degerMetni(x.alan ?? 'gurultu_sakin', x.deger)) + (x.sinirYakin ? ` (${O.sinirYakin})` : '') + teyit(x.durum)

  return (
    <section className="kart-pratik" aria-labelledby="pratik-baslik">
      <h3 id="pratik-baslik">{P.baslik}</h3>
      <ul>
        <li>
          <Ikon ad={giris.tur === 'rampa' ? 'rampa' : 'kapi'} />
          <div>
            <span className="pratik-baslik">{giris.giris ? P.girisBaslik : P.girisBaslikYok}</span>
            {giris.giris ? (
              <span>{`${giris.giris.ad} (${P.girisTur[giris.tur]})`}</span>
            ) : (
              <>
                <span>{METIN.kart.dogrulanmisGirisYok}</span>
                {giris.durum !== 'bilgi_yok' && <span>{O.girisMetni[giris.durum]}</span>}
              </>
            )}
            {olcuMetni && <span>{olcuMetni}</span>}
            {adres && (
              <>
                <a className="yol-tarifi" href={adres} target="_blank" rel="noopener noreferrer">
                  <Ikon ad="konum" boyut={20} /> {P.yolTarifi}
                </a>
                <span className="pratik-not">
                  {P.yolTarifiEk}.{KONUMLAR_YAKLASIK && ` ${P.konumYaklasik}`}
                </span>
              </>
            )}
          </div>
        </li>
        {(yogun || sakin) && (
          <li>
            <Ikon ad="ses" />
            <div>
              <span className="pratik-baslik">{P.gurultuBaslik}</span>
              <span>{[yogun && P.yogun(gurultu(yogun)), sakin && P.sakin(gurultu({ ...sakin, alan: 'gurultu_sakin' }))].filter(Boolean).join(' · ')}</span>
            </div>
          </li>
        )}
        {dogrulama && (
          <li>
            <Ikon ad="secim" />
            <div>
              <span className="pratik-baslik">{P.dogrulamaBaslik}</span>
              <span>{P.dogrulama(dogrulama, kisaTarih(dogrulama.son))}</span>
            </div>
          </li>
        )}
      </ul>
    </section>
  )
}
