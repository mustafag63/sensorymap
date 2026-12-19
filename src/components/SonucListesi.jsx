import { Link, useLocation } from 'react-router'
import { binaGecisi } from '../lib/kartGecisi.js'
import { METIN, SONUC_GRUPLARI } from '../sabitler.js'
import Ikon from './Ikon.jsx'
import { UygunlukSekli } from './SonucRozeti.jsx'
import SonucSatiri from './SonucSatiri.jsx'

const L = METIN.liste

function Grup({ anahtar, ogeler, dizin, vurgula, acik = true, acKapat }) {
  const { baslik, aciklama } = SONUC_GRUPLARI[anahtar]
  const ad = (
    <>
      {baslik} <span className="grup-sayi">({ogeler.length})</span>
    </>
  )
  return (
    <section className={`sonuc-grubu grup-${anahtar}`} aria-labelledby={`grup-${anahtar}`}>
      <h2 id={`grup-${anahtar}`} data-uygunluk={anahtar}>
        {acKapat ? (
          <button type="button" id={`grup-dugmesi-${anahtar}`} className="grup-dugmesi" aria-expanded={acik} aria-controls={`grup-icerik-${anahtar}`} onClick={acKapat}>
            <Ikon ad="ok" boyut={20} />
            <UygunlukSekli sonuc={anahtar} />
            <span>{ad}</span>
          </button>
        ) : (
          <>
            <UygunlukSekli sonuc={anahtar} />
            <span>{ad}</span>
          </>
        )}
      </h2>
      {/* Bilgi eksik ↔ Uygun değil farkı her grupta tek cümle (K-1). */}
      <p className="grup-aciklama">{aciklama}</p>
      <div id={`grup-icerik-${anahtar}`}>
        {acik && (
          <ul className="sonuc-ogeleri">
            {ogeler.map((o) => (
              <SonucSatiri key={o.mekan.id} {...o} bina={dizin.bina(o.mekan.bina_id)} dizin={dizin} vurgula={vurgula} />
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

// Hepsini karşılayan mekân yoksa: seçili ihtiyaçlar tek tek kaldırılabilir.
function UygunYok({ filtreler, tanim, kaldir }) {
  return (
    <div className="liste-notu">
      <p>
        <strong>{L.uygunYokNotu}</strong>
      </p>
      <p id="kaldir-baslik">{L.birIhtiyaciKaldir}</p>
      <ul className="kaldir-cipleri" aria-labelledby="kaldir-baslik">
        {filtreler.map((f) => {
          const ad = tanim.filtreBul(f).etiket
          return (
            <li key={f}>
              <button type="button" className="dugme dugme-ikincil" aria-label={METIN.ihtiyac.kaldir(ad)} onClick={() => kaldir(f)}>
                {ad} <Ikon ad="kapat" />
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** İhtiyaç seçilmemişken: binaya göre gruplanmış sade liste (bina ada, mekân kata ve ada göre). */
function BinayaGore({ mekanlar, dizin, vurgula }) {
  const location = useLocation()
  const binalar = [...new Set(mekanlar.map((m) => m.bina_id))].map((id) => dizin.bina(id)).sort((a, b) => a.ad.localeCompare(b.ad, 'tr'))
  return binalar.map((b) => {
    const { to, replace, state } = binaGecisi(b.id, location)
    return (
      <section key={b.id} className="bina-grubu" aria-labelledby={`bina-grubu-${b.id}`}>
        <h2 id={`bina-grubu-${b.id}`}>
          <Link to={to} replace={replace} state={state}>
            {b.ad}
          </Link>
        </h2>
        <ul className="sonuc-ogeleri">
          {mekanlar
            .filter((m) => m.bina_id === b.id)
            .sort((x, y) => x.kat - y.kat || x.ad.localeCompare(y.ad, 'tr'))
            .map((m) => (
              <SonucSatiri key={m.id} mekan={m} dizin={dizin} vurgula={vurgula} />
            ))}
        </ul>
      </section>
    )
  })
}

/**
 * Sonuçlar: Uygun → Bilgi eksik → Uygun değil (varsayılan kapalı). Harita ekran okuyucuyla
 * kullanılamadığı için bu liste her zaman erişilebilir alternatiftir (SPEC §5.1).
 * gruplar: sonuclariSirala() çıktısı (ihtiyaç seçilmemişse null). mekanlar: aramayla daraltılmış mekânlar;
 * arama sonuç vermezse liste boş kalır, "bulunamadı" ve temizleme düğmesi arama kutusunun altındadır.
 */
export default function SonucListesi({ dizin, mekanlar, filtreler, gruplar, hepsi, hepsiSec, kaldir, vurgula }) {
  if (mekanlar.length === 0) return <div className="sonuc-listesi" />
  if (!gruplar) {
    return (
      <div className="sonuc-listesi">
        <BinayaGore mekanlar={mekanlar} dizin={dizin} vurgula={vurgula} />
      </div>
    )
  }
  return (
    <div className="sonuc-listesi">
      {gruplar.uygun.length > 0 ? (
        <Grup anahtar="uygun" ogeler={gruplar.uygun} dizin={dizin} vurgula={vurgula} />
      ) : (
        <UygunYok filtreler={filtreler} tanim={dizin.tanim} kaldir={kaldir} />
      )}
      {gruplar.eksik.length > 0 && <Grup anahtar="eksik" ogeler={gruplar.eksik} dizin={dizin} vurgula={vurgula} />}
      {gruplar.uygun_degil.length > 0 && (
        <Grup anahtar="uygun_degil" ogeler={gruplar.uygun_degil} dizin={dizin} vurgula={vurgula} acik={hepsi} acKapat={() => hepsiSec(!hepsi)} />
      )}
    </div>
  )
}
