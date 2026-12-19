import { gurultuNotlari } from '../../data/kriterler.js'
import { tumBilgiler } from '../../lib/kartOzeti.js'
import { METIN, tarihMetni } from '../../sabitler.js'
import Katlanir from '../Katlanir.jsx'
import KriterSatiri from './KriterSatiri.jsx'
import TeyitAlani from './TeyitAlani.jsx'

function sonGuncelleme(mekan, dizin) {
  const tarihler = dizin.tanim
    .nesneKriterleri('mekan')
    .map((k) => dizin.alan('mekan', mekan.id, k.anahtar)?.guncelleme)
    .filter(Boolean)
  return tarihler.sort().at(-1) ?? mekan.olusturma
}

// Önce temel kriterler (veri yoksa da "Bilgi yok" ile); diğerleri yalnızca verisi varsa, katlı.
function KriterListesi({ liste: { temel, diger }, satir }) {
  if (temel.length === 0 || diger.length === 0) return <ul className="kriter-listesi">{[...temel, ...diger].map(satir)}</ul>
  return (
    <>
      <ul className="kriter-listesi">{temel.map(satir)}</ul>
      <Katlanir baslik={METIN.kart.ayrintilar(diger.length)}>
        <ul className="kriter-listesi">{diger.map(satir)}</ul>
      </Katlanir>
    </>
  )
}

/** "Tüm bilgiler (N)": girişler, fiziksel ve ortam kriterlerinin tamamı; varsayılan kapalı. */
export default function TumBilgiler({ mekan, dizin }) {
  const tum = tumBilgiler(mekan, dizin)
  const tarih = sonGuncelleme(mekan, dizin)
  const satir = (nesne, id) => (k) => {
    const alan = dizin.alan(nesne, id, k.anahtar)
    // Yoğun saat gürültüsünde sayısal ölçümden gelen notlar (dB sayısı gösterilmez).
    const notlar = k.anahtar === 'gurultu_yogun' ? gurultuNotlari(alan, dizin.alan(nesne, id, 'gurultu_yogun_db')) : []
    return (
      <KriterSatiri key={k.anahtar} kriter={k} alan={alan} notlar={notlar}>
        <TeyitAlani nesne_turu={nesne} nesne_id={id} alan={alan} />
      </KriterSatiri>
    )
  }
  return (
    <Katlanir baslik={METIN.kart.tumBilgiler(tum.satir)} sinif="tum-bilgiler">
      {tarih && (
        <p className="ipucu">
          {METIN.kart.sonGuncelleme}: <time dateTime={tarih}>{tarihMetni(tarih)}</time>
        </p>
      )}
      {tum.girisler.map(({ giris, kriterler }) => (
        <section key={giris.id} aria-labelledby={`tum-giris-${giris.id}`}>
          <h3 id={`tum-giris-${giris.id}`}>{giris.ad}</h3>
          <KriterListesi liste={kriterler} satir={satir('giris', giris.id)} />
        </section>
      ))}
      <section aria-labelledby="tum-fiziksel">
        <h3 id="tum-fiziksel">{METIN.ihtiyac.gruplar.fiziksel}</h3>
        <KriterListesi liste={tum.fiziksel} satir={satir('mekan', mekan.id)} />
      </section>
      <section aria-labelledby="tum-duyusal">
        <h3 id="tum-duyusal">{METIN.ihtiyac.gruplar.duyusal}</h3>
        <KriterListesi liste={tum.duyusal} satir={satir('mekan', mekan.id)} />
      </section>
    </Katlanir>
  )
}
