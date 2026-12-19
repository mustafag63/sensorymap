import { gurultuNotlari, kriterGorunur } from '../../data/kriterler.js'
import { tumBilgiler } from '../../lib/kartOzeti.js'
import { useTopluluk } from '../../lib/toplulukBaglami.js'
import { METIN, tarihMetni } from '../../sabitler.js'
import Katlanir from '../Katlanir.jsx'
import KriterSatiri from './KriterSatiri.jsx'

function sonGuncelleme(mekan, dizin) {
  const tarihler = dizin.tanim
    .nesneKriterleri('mekan')
    .map((k) => dizin.alan('mekan', mekan.id, k.anahtar)?.guncelleme)
    .filter(Boolean)
  return tarihler.sort().at(-1) ?? mekan.olusturma
}

// Önce temel kriterler (veri yoksa da "Bilgi yok" ile); diğerleri yalnızca verisi varsa, katlı. Verisi
// olmayan diğer bilgiler kullanıcı doldurabilsin diye ayrı, katlı bir listededir (eksik).
function KriterListesi({ liste: { temel, diger }, eksik, satir, konu, onek }) {
  const icinde = (l) => l.some((k) => konu === onek + k.anahtar)
  const katli = temel.length > 0 && diger.length > 0
  return (
    <>
      <ul className="kriter-listesi">{(katli ? temel : [...temel, ...diger]).map(satir)}</ul>
      {katli && (
        <Katlanir baslik={METIN.kart.ayrintilar(diger.length)} zorla={icinde(diger)}>
          <ul className="kriter-listesi">{diger.map(satir)}</ul>
        </Katlanir>
      )}
      {eksik.length > 0 && (
        <Katlanir baslik={METIN.kart.eksikBilgiler(eksik.length)} zorla={icinde(eksik)}>
          <ul className="kriter-listesi">{eksik.map(satir)}</ul>
        </Katlanir>
      )}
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
      <KriterSatiri key={k.anahtar} kriter={k} alan={alan} notlar={notlar} yer="tum" nesne_turu={nesne} nesne_id={id} />
    )
  }
  const t = useTopluluk()
  const konu = t?.acik ?? t?.bildirim?.satir ?? ''
  const listeProps = (nesne, id, grup, liste) => ({
    liste,
    satir: satir(nesne, id),
    konu,
    onek: `tum|${nesne}|${id}|`,
    eksik: dizin.toplulukAcik
      ? dizin.tanim
          .nesneKriterleri(nesne, grup)
          .filter((k) => k.duzenlenebilir && k.kartta !== false && !liste.temel.includes(k) && !liste.diger.includes(k) && kriterGorunur(k, (a) => dizin.alan(nesne, id, a)))
      : [],
  })
  return (
    <Katlanir baslik={METIN.kart.tumBilgiler(tum.satir)} sinif="tum-bilgiler" zorla={konu.startsWith('tum|')}>
      {tarih && (
        <p className="ipucu">
          {METIN.kart.sonGuncelleme}: <time dateTime={tarih}>{tarihMetni(tarih)}</time>
        </p>
      )}
      {tum.girisler.map(({ giris, kriterler }) => (
        <section key={giris.id} aria-labelledby={`tum-giris-${giris.id}`}>
          <h3 id={`tum-giris-${giris.id}`}>{giris.ad}</h3>
          <KriterListesi {...listeProps('giris', giris.id, undefined, kriterler)} />
        </section>
      ))}
      <section aria-labelledby="tum-fiziksel">
        <h3 id="tum-fiziksel">{METIN.ihtiyac.gruplar.fiziksel}</h3>
        <KriterListesi {...listeProps('mekan', mekan.id, 'fiziksel', tum.fiziksel)} />
      </section>
      <section aria-labelledby="tum-duyusal">
        <h3 id="tum-duyusal">{METIN.ihtiyac.gruplar.duyusal}</h3>
        <KriterListesi {...listeProps('mekan', mekan.id, 'duyusal', tum.duyusal)} />
      </section>
    </Katlanir>
  )
}
