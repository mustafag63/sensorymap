import { girisOzeti, katOzeti, ortamOzeti, temelBilgiSayisi, dogrulanmisBilgiVar } from '../../lib/kartOzeti.js'
import { ihtiyacOzeti } from '../../lib/ihtiyac.js'
import { METIN } from '../../sabitler.js'
import { SonucRozeti } from '../IhtiyacOzeti.jsx'
import Ikon from '../Ikon.jsx'

const O = METIN.kart.ozet

function ortamMetni({ parcalar }, degerMetni) {
  return parcalar
    .map((p) => {
      let m =
        p.alan === 'gurultu_yogun'
          ? O.gurultu[p.deger] ?? degerMetni(p.alan, p.deger)
          : p.alan === 'baskin_isik'
            ? O.isik(degerMetni(p.alan, p.deger))
            : O.oturma(degerMetni(p.alan, p.deger))
      if (p.sinirYakin) m += ` (${O.sinirYakin})`
      if (p.durum !== 'dogrulanmis') m += ` (${O.teyitEdilmedi})`
      return m
    })
    .join(' · ')
}

/**
 * İkon + başlık + kısa sonuç + ✓ / ? / ✗. Bilgi yoksa yalnızca "Bilgi yok".
 * yaziyla: ✓ yerine "Doğrulandı" yazısı (ortam satırı, ihtiyaç seçili değilken: ✓ "ihtiyacını
 * karşılıyor" gibi okunmasın; burada yalnızca bilginin doğrulandığını söyler).
 */
function Satir({ ikon, baslik, durum, metin, yaziyla = false }) {
  const bilgiYok = durum === 'bilgi_yok'
  const i = METIN.ihtiyacIsaretleri[durum]
  return (
    <li className={`ozet-satiri ihtiyac-durumu-${durum}`}>
      <Ikon ad={ikon} />
      <span className="ozet-metni">
        <span className="ozet-baslik">{baslik}</span>
        <span>{bilgiYok ? O.bilgiYok : metin}</span>
      </span>
      {!bilgiYok && yaziyla && durum === 'dogrulandi' && <span className="ozet-isaret-yazi">{i.metin}</span>}
      {!bilgiYok && !(yaziyla && durum === 'dogrulandi') && (
        <span className="ozet-isaret">
          <span className="ihtiyac-durumu-ikon" aria-hidden="true">
            {i.ikon}
          </span>
          <span className="visually-hidden">{i.metin}</span>
        </span>
      )}
    </li>
  )
}

/**
 * Kartın üst özeti: büyük durum rozeti + tek cümle, üç özet satırı (giriş, kat erişimi, ortam).
 * eslesme: seçili ihtiyaç varsa mekanEslesmesi() sonucu, yoksa null.
 * bilgiEkle: hiç doğrulanmış bilgi yokken "Bilgi ekle" düğmesi.
 */
export default function KartOzeti({ mekan, dizin, eslesme, bilgiEkle }) {
  const degerMetni = dizin.tanim.degerMetni
  const oran = eslesme ? ihtiyacOzeti(eslesme.detay) : null
  const bilgi = eslesme ? null : temelBilgiSayisi(mekan, dizin)
  const giris = girisOzeti(mekan, dizin)
  const kat = katOzeti(mekan, dizin)
  const ortam = ortamOzeti(mekan, dizin)
  const katAdi = METIN.harita.kat(kat.kat)

  return (
    <section className="kart-ozet" aria-label={O.satirlar}>
      <div className="kart-ozet-ust">
        {eslesme && <SonucRozeti sonuc={eslesme.sonuc} buyuk />}
        <p className="kart-ozet-cumle">
          <span aria-hidden="true">
            {oran ? O.ihtiyacOrani(oran.dogrulanan, oran.toplam) : O.bilgiOrani(bilgi.dogrulanan, bilgi.toplam)}
          </span>
          <span className="visually-hidden">
            {oran ? O.ihtiyacOraniSesli(oran.dogrulanan, oran.toplam) : O.bilgiOraniSesli(bilgi.dogrulanan, bilgi.toplam)}
          </span>
        </p>
      </div>
      {dogrulanmisBilgiVar(mekan, dizin) ? (
        <ul className="ozet-satirlari">
          <Satir
            ikon={giris.tur === 'rampa' ? 'rampa' : 'kapi'}
            baslik={O.giris}
            durum={giris.durum}
            metin={giris.tur ? O.girisMetni[giris.tur](giris.giris.ad) : O.girisMetni[giris.durum]}
          />
          <Satir
            ikon="asansor"
            baslik={O.kat}
            durum={kat.durum}
            metin={kat.tur === 'giris_kati' ? O.katMetni.giris_kati : O.katMetni[kat.durum]?.(katAdi)}
          />
          <Satir ikon="ses" baslik={O.ortam} durum={ortam.durum} metin={ortamMetni(ortam, degerMetni)} yaziyla={!eslesme} />
        </ul>
      ) : (
        <div className="liste-notu">
          <p>{O.dogrulanmisYok}</p>
          <button type="button" className="dugme" onClick={bilgiEkle}>
            {O.bilgiEkle}
          </button>
        </div>
      )}
    </section>
  )
}
