import { girisOzeti, katOzeti, ortamOzeti, dogrulanmisBilgiVar } from '../../lib/kartOzeti.js'
import { ihtiyacOzeti } from '../../lib/ihtiyac.js'
import { puanlar } from '../../lib/puan.js'
import { METIN, PUAN_GRUPLARI, PUAN_DURUMLARI } from '../../sabitler.js'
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
            : p.alan === 'acik_floresan'
              ? O.floresan[p.deger] ?? degerMetni(p.alan, p.deger)
              : O.oturma(degerMetni(p.alan, p.deger))
      if (p.sinirYakin) m += ` (${O.sinirYakin})`
      if (p.durum !== 'dogrulanmis') m += ` (${O.teyitEdilmedi})`
      return m
    })
    .join(' · ')
}

/** Puan rozeti: renk + ikon + metin (Uygun / Bilgi eksik / Uygun değil). */
export function PuanRozeti({ sonuc }) {
  const d = PUAN_DURUMLARI[sonuc]
  return (
    <span className={`sonuc-rozeti sonuc-rozeti-${sonuc}`}>
      <span aria-hidden="true">{d.ikon}</span> {d.metin}
    </span>
  )
}

/** Bir puan satırı: ikon + grup adı + rozet + "X/Y doğrulandı"; altında kısa ayrıntı. */
function PuanSatiri({ ikon, etiket, puan, ayrinti }) {
  return (
    <li className="puan-satiri">
      <div className="puan-ust">
        <Ikon ad={ikon} />
        <span className="puan-etiket">{etiket}</span>
        <PuanRozeti sonuc={puan.sonuc} />
        <span className="puan-oran">{O.puanOrani(puan.dogrulanan, puan.toplam)}</span>
      </div>
      <p className="puan-ayrinti">{ayrinti}</p>
    </li>
  )
}

/**
 * Kartın üst özeti: (ihtiyaç seçiliyse) ihtiyaç satırı, sonra "Fiziksel erişim" ve "Duyusal ortam"
 * puanları (src/lib/puan.js). Hiç doğrulanmış bilgi yoksa puanların yerine not + "Bilgi ekle".
 * eslesme: seçili ihtiyaç varsa mekanEslesmesi() sonucu (durumu eslesme.js belirler), yoksa null.
 */
export default function KartOzeti({ mekan, dizin, eslesme, bilgiEkle }) {
  const degerMetni = dizin.tanim.degerMetni
  const oran = eslesme ? ihtiyacOzeti(eslesme.detay) : null
  const p = puanlar(mekan, dizin)
  const giris = girisOzeti(mekan, dizin)
  const kat = katOzeti(mekan, dizin)
  const ortam = ortamOzeti(mekan, dizin)
  const katAdi = METIN.harita.kat(kat.kat)

  const girisMetni = giris.durum === 'bilgi_yok' ? O.girisBilgiYok : giris.tur ? O.girisMetni[giris.tur](giris.giris.ad) : O.girisMetni[giris.durum]
  const katMetni =
    kat.durum === 'bilgi_yok' ? O.katBilgiYok : kat.tur === 'giris_kati' ? O.katMetni.giris_kati : O.katMetni[kat.durum](katAdi)

  return (
    <section className="kart-ozet" aria-label={O.satirlar}>
      {eslesme && (
        <div className="kart-ozet-ust">
          <SonucRozeti sonuc={eslesme.sonuc} buyuk />
          <p className="kart-ozet-cumle">
            <span aria-hidden="true">{O.ihtiyacOrani(oran.dogrulanan, oran.toplam)}</span>
            <span className="visually-hidden">{O.ihtiyacOraniSesli(oran.dogrulanan, oran.toplam)}</span>
          </p>
        </div>
      )}
      {dogrulanmisBilgiVar(mekan, dizin) ? (
        <ul className="puan-satirlari">
          <PuanSatiri ikon="erisim" etiket={PUAN_GRUPLARI.fiziksel.etiket} puan={p.fiziksel} ayrinti={`${girisMetni} · ${katMetni}`} />
          <PuanSatiri
            ikon="duyu"
            etiket={PUAN_GRUPLARI.duyusal.etiket}
            puan={p.duyusal}
            ayrinti={ortam.durum === 'bilgi_yok' ? O.bilgiYok : ortamMetni(ortam, degerMetni)}
          />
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
