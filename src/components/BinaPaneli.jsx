import { Link, useLocation, useParams } from 'react-router'
import { useVeri } from '../lib/veriBaglami.js'
import { girisleriSirala } from '../lib/girisSirasi.js'
import { kartGecisi } from '../lib/kartGecisi.js'
import { yolTarifiAdresi } from '../lib/kartOzeti.js'
import { durumu } from '../lib/dizin.js'
import { gorunenDeger } from '../lib/gorunenDeger.js'
import { mekanTuruEtiketi } from '../data/kriterler.js'
import { KONUMLAR_YAKLASIK, METIN } from '../sabitler.js'
import DurumRozeti from './DurumRozeti.jsx'
import Ikon from './Ikon.jsx'
import PanelKabugu from './PanelKabugu.jsx'

const B = METIN.bina
// Bina düzeyinde her giriş için gösterilen bilgiler (veri yoksa "Bilgi yok").
const GIRIS_KRITERLERI = ['basamaksiz', 'rampa_var', 'kapi_genisligi_cm', 'esik_cm']

function GirisBlogu({ giris, onerilen, dizin }) {
  const { tanim } = dizin
  const adres = yolTarifiAdresi(giris)
  return (
    <article className={`giris-blogu${onerilen ? ' giris-onerilen' : ''}`} aria-labelledby={`bina-giris-${giris.id}`}>
      <h4 id={`bina-giris-${giris.id}`}>{giris.ad}</h4>
      <ul className="olgu-satirlari">
        {GIRIS_KRITERLERI.filter((a) => tanim.kriterBul(a)).map((a) => {
          const alan = dizin.alan('giris', giris.id, a)
          const durum = durumu(alan)
          return (
            <li key={a} className="olgu-satiri olgu-satiri-ikonsuz">
              <div className="olgu-govde">
                <span className="olgu-metni">
                  <span className="olgu-etiket">{tanim.kriterBul(a).etiket}:</span>{' '}
                  {durum !== 'veri_yok' && gorunenDeger(tanim, a, alan.deger)}
                </span>{' '}
                <DurumRozeti durum={durum} />
              </div>
            </li>
          )
        })}
      </ul>
      {adres && (
        <p>
          <a className="yol-tarifi" href={adres} target="_blank" rel="noopener noreferrer">
            <Ikon ad="konum" boyut={20} /> {METIN.kart.pratik.yolTarifi}
            <span className="visually-hidden">: {giris.ad}</span>
          </a>
        </p>
      )}
    </article>
  )
}

/**
 * Bina paneli (K-4, /bina/:id): önerilen giriş ve diğer girişler bina düzeyinde, sonra binadaki
 * mekânlar. Önerilen giriş yalnızca girisSirasi.js'e göre doğrulanmış basamaksız ya da rampalı
 * girişse; yoksa sabit metin. Kabuk, odak ve kapatma mekân kartıyla aynı (PanelKabugu).
 */
export default function BinaPaneli() {
  const { id } = useParams()
  const { dizin } = useVeri()
  const location = useLocation()
  const bina = dizin?.bina(Number(id))

  let govde = null
  if (bina) {
    const sirali = girisleriSirala(dizin.girisleri(bina.id), dizin)
    const onerilen = sirali.find((x) => x.onerilen)?.giris ?? null
    const digerleri = sirali.filter((x) => x.giris !== onerilen).map((x) => x.giris)
    const mekanlar = [...dizin.mekanlari(bina.id)].sort((a, b) => a.kat - b.kat || a.ad.localeCompare(b.ad, 'tr'))
    const katlar = [...new Set(mekanlar.map((m) => m.kat))]

    govde = (
      <div className="kart-govde">
        <section aria-labelledby="bina-onerilen">
          <h3 id="bina-onerilen">{onerilen ? B.onerilenGiris : B.giris}</h3>
          {onerilen ? (
            <GirisBlogu giris={onerilen} onerilen dizin={dizin} />
          ) : (
            <p className="kriter-uyari giris-uyarisi">{METIN.kart.dogrulanmisGirisYok}</p>
          )}
        </section>

        {digerleri.length > 0 && (
          <section aria-labelledby="bina-diger">
            <h3 id="bina-diger">{onerilen ? B.digerGirisler(digerleri.length) : B.girisler(digerleri.length)}</h3>
            {digerleri.map((g) => (
              <GirisBlogu key={g.id} giris={g} dizin={dizin} />
            ))}
          </section>
        )}
        {sirali.length === 0 && <p>{METIN.kart.girisYok}</p>}
        {KONUMLAR_YAKLASIK && sirali.length > 0 && <p className="ipucu">{METIN.kart.pratik.konumYaklasik}</p>}

        <section aria-labelledby="bina-mekanlar">
          <h3 id="bina-mekanlar">{B.mekanlar(mekanlar.length)}</h3>
          {katlar.map((kat) => (
            <section key={kat} className="kat-grubu" aria-label={METIN.harita.kat(kat)}>
              <h4>{METIN.harita.kat(kat)}</h4>
              <ul>
                {mekanlar
                  .filter((m) => m.kat === kat)
                  .map((m) => {
                    const g = kartGecisi(m.id, location)
                    return (
                      <li key={m.id}>
                        <Link to={g.to} replace={g.replace} state={g.state}>
                          {m.ad}
                        </Link>{' '}
                        <span className="ikincil">({mekanTuruEtiketi(m.tur)})</span>
                      </li>
                    )
                  })}
              </ul>
            </section>
          ))}
        </section>
      </div>
    )
  }

  return (
    <PanelKabugu
      anahtar={`bina-${id}`}
      hazir={dizin != null}
      baslikMetni={bina?.ad ?? (dizin ? B.bulunamadi : null)}
      yedekSecici={`a[href^="/bina/${id}"]`}
      sinif="bina-paneli"
      baslik={bina ? bina.ad : dizin ? B.bulunamadi : ''}
    >
      {govde}
    </PanelKabugu>
  )
}
