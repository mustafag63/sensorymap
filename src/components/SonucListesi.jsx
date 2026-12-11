import { Link, useLocation } from 'react-router'
import { kartGecisi } from '../lib/kartGecisi.js'
import { adaGore, listeDurumu } from '../lib/ihtiyac.js'
import { puanlar } from '../lib/puan.js'
import { METIN, PUAN_DURUMLARI, PUAN_GRUPLARI, SONUC_GRUPLARI } from '../sabitler.js'
import IhtiyacOzeti from './IhtiyacOzeti.jsx'

/** Kısa puan: "Fiziksel ✓ · Duyusal ?" (renk + ikon + metin; ekran okuyucu tam cümleyi okur). */
function PuanKisa({ mekan, dizin }) {
  const p = puanlar(mekan, dizin)
  const d = (ad) => PUAN_DURUMLARI[p[ad].sonuc]
  return (
    <p className="puan-kisa">
      <span aria-hidden="true">
        {['fiziksel', 'duyusal'].map((ad, i) => (
          <span key={ad}>
            {i > 0 && ' · '}
            {PUAN_GRUPLARI[ad].kisa} <span className={`puan-kisa-ikon puan-kisa-${p[ad].sonuc}`}>{d(ad).ikon}</span>
          </span>
        ))}
      </span>
      <span className="visually-hidden">{METIN.liste.puanKisaSesli(d('fiziksel').metin, d('duyusal').metin)}</span>
    </p>
  )
}

function MekanOgesi({ oge, dizin }) {
  const location = useLocation()
  const { mekan, sonuc, ozet } = oge
  const gecis = kartGecisi(mekan.id, location)
  const bina = dizin.bina(mekan.bina_id)

  return (
    <li className={`sonuc-ogesi${sonuc ? ` sonuc-${sonuc}` : ''}`}>
      <Link to={gecis.to} replace={gecis.replace} state={gecis.state} className="sonuc-link">
        {mekan.ad}
      </Link>
      <p className="sonuc-alt">
        {bina?.ad} · {METIN.harita.kat(mekan.kat)}
      </p>
      {/* İhtiyaç seçiliyse yalnızca ihtiyaç satırları; değilse yalnızca kısa puan. */}
      {ozet ? <IhtiyacOzeti sonuc={sonuc} ozet={ozet} /> : <PuanKisa mekan={mekan} dizin={dizin} />}
    </li>
  )
}

function Grup({ anahtar, ogeler, dizin, baslik }) {
  return (
    <section className={`sonuc-grubu grup-${anahtar}`} aria-labelledby={`grup-${anahtar}`}>
      <h2 id={`grup-${anahtar}`}>
        {baslik} <span className="grup-sayi">({ogeler.length})</span>
      </h2>
      {ogeler.length === 0 ? (
        <p className="ikincil">{METIN.liste.bos}</p>
      ) : (
        <ul className="sonuc-ogeleri">
          {ogeler.map((o) => (
            <MekanOgesi key={o.mekan.id} oge={o} dizin={dizin} />
          ))}
        </ul>
      )}
    </section>
  )
}

// Sıralı sonuç listesi: Uygun Eşleşme → Bilgi eksik → Uygun değil (varsayılan katlı).
// gruplar: sonuclariSirala() çıktısı (ihtiyaç seçilmemişse null). Harita ekran okuyucuyla
// kullanılamadığı için bu liste her zaman erişilebilir alternatiftir (SPEC §5.1).
// mekanlar: aramayla daraltılmış mekânlar (arama yoksa hepsi). Arama sonuç vermezse liste boş kalır;
// "Bu adla mekân bulunamadı" ve temizleme düğmesi arama kutusunun altındadır.
export default function SonucListesi({ dizin, mekanlar, aramaVar, seciliSayisi, gruplar, hepsi, hepsiSec, temizle }) {
  const durum = listeDurumu(seciliSayisi, gruplar)

  if (aramaVar && mekanlar.length === 0) return <div className="sonuc-listesi" />

  if (durum === 'secim_yok') {
    return (
      <div className="sonuc-listesi">
        <p className="liste-notu">{METIN.liste.secimYokNotu}</p>
        <Grup
          anahtar="tum"
          baslik={aramaVar ? METIN.arama.bulunanlar : METIN.liste.tumMekanlar}
          dizin={dizin}
          ogeler={adaGore(mekanlar).map((mekan) => ({ mekan }))}
        />
      </div>
    )
  }

  const g = (anahtar) => <Grup anahtar={anahtar} baslik={SONUC_GRUPLARI[anahtar].baslik} ogeler={gruplar[anahtar]} dizin={dizin} />
  return (
    <div className="sonuc-listesi">
      {durum === 'sonuc_yok' && (
        <div className="liste-notu">
          <p>{METIN.liste.sonucYokNotu}</p>
          <button type="button" className="dugme dugme-ikincil" onClick={temizle}>
            {METIN.ihtiyac.temizle}
          </button>
        </div>
      )}
      {durum === 'uygun_yok' && <p className="liste-notu">{METIN.liste.uygunYokNotu}</p>}
      {durum === 'normal' && g('uygun')}
      {durum !== 'sonuc_yok' && g('eksik')}
      {gruplar.uygun_degil.length > 0 && (
        <button
          type="button"
          className="dugme dugme-ikincil uygun-degil-dugmesi"
          aria-expanded={hepsi}
          aria-controls="uygun-degil-grubu"
          onClick={() => hepsiSec(!hepsi)}
        >
          {hepsi ? METIN.liste.uygunOlmayanlariGizle : METIN.liste.uygunOlmayanlariGoster(gruplar.uygun_degil.length)}
        </button>
      )}
      <div id="uygun-degil-grubu">{hepsi && gruplar.uygun_degil.length > 0 && g('uygun_degil')}</div>
    </div>
  )
}
