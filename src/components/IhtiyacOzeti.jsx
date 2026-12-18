import { Link } from 'react-router'
import { METIN, SONUC_GRUPLARI } from '../sabitler.js'

/**
 * Uygunluk plakası (Uygun / Bilgi eksik / Uygun değil): renk + şekil + işaret + metin (K-1).
 * Uygun = koyu dolu, daire içinde ✓; Bilgi eksik = açık, kesikli çerçeve, kesikli daire içinde ?;
 * Uygun değil = beyaz, düz çerçeve, kare içinde ✗. Gri tonlamada da ayrışır.
 */
export function SonucRozeti({ sonuc, buyuk = false }) {
  const g = SONUC_GRUPLARI[sonuc]
  if (!g) return null
  return (
    <span className={`sonuc-rozeti sonuc-rozeti-${sonuc}${buyuk ? ' sonuc-rozeti-buyuk' : ''}`} data-uygunluk={sonuc}>
      <span className={`plaka-sekil plaka-sekil-${g.sekil}`} aria-hidden="true">
        {g.ikon}
      </span>
      {g.kisa}
    </span>
  )
}

// Erişilebilir ad görünen metinle başlar; hangi ihtiyaç olduğu gizli ekle ayrılır (WCAG 2.5.3).
function Biliyorum({ filtre, biliyorum, adres }) {
  const icerik = (
    <>
      {METIN.katki.biliyorum}
      <span className="visually-hidden">: {filtre.etiket}</span>
    </>
  )
  if (biliyorum) {
    return (
      <button type="button" className="dugme dugme-ikincil dugme-kucuk biliyorum" onClick={() => biliyorum(filtre)}>
        {icerik}
      </button>
    )
  }
  if (!adres) return null
  const g = adres(filtre)
  return (
    <Link className="biliyorum-baglantisi" to={g.to} replace={g.replace} state={g.state}>
      {icerik}
    </Link>
  )
}

/**
 * Seçili ihtiyaçların özeti: "2 / 3 ihtiyaç karşılandı" ve her ihtiyaç için uygunluk (✓ yalnızca Uygun).
 * ozet: ihtiyacOzeti() çıktısı. Oran yalnızca gösterimdir; durum rozeti `sonuc`tan gelir.
 * kart: kartta büyük rozet ve "2 / 3 ihtiyacın karşılandı".
 * Bilgisi eksik ihtiyacın yanında "Bu bilgiyi biliyorum" (K-3): kartta düğme (biliyorum(filtre)),
 * listede kartı form açık olarak açan bağlantı (biliyorumAdresi(filtre) → kartGecisi biçimi).
 */
export default function IhtiyacOzeti({ sonuc, ozet, kart = false, biliyorum = null, biliyorumAdresi = null }) {
  const oran = kart ? METIN.kart.ozet.ihtiyacOrani : METIN.liste.oran
  const oranSesli = kart ? METIN.kart.ozet.ihtiyacOraniSesli : METIN.liste.oranSesli
  const satirlar = kart ? ozet.satirlar : ozet.satirlar.filter(({ isaret }) => METIN.ihtiyacIsaretleri[isaret].uygunluk !== 'uygun')
  return (
    <div className={`ihtiyac-ozeti${kart ? ' ihtiyac-ozeti-kart' : ''}`}>
      <div className="ihtiyac-ozeti-ust">
        <SonucRozeti sonuc={sonuc} buyuk={kart} />
        <span className="oran">
          <span aria-hidden="true">{oran(ozet.dogrulanan, ozet.toplam)}</span>
          <span className="visually-hidden">{oranSesli(ozet.dogrulanan, ozet.toplam)}</span>
        </span>
      </div>
      {/* Bilgi eksik ↔ Uygun değil farkı plakanın göründüğü yerde tek cümle (K-1; listede grup başlığında). */}
      {kart && SONUC_GRUPLARI[sonuc] && <p className="plaka-aciklama">{SONUC_GRUPLARI[sonuc].aciklama}</p>}
      {/* Kartta her ihtiyaç; listede yalnızca Bilgi eksik ve Uygun değil olanlar, uygunlar oranda özetlenir (B-12). */}
      {satirlar.length > 0 && (
      <ul className="ihtiyac-durumlari" aria-label={kart ? METIN.liste.ihtiyaclar : METIN.liste.acikIhtiyaclar}>
        {satirlar.map(({ filtre, isaret }) => {
          const i = METIN.ihtiyacIsaretleri[isaret]
          return (
            <li key={filtre.anahtar} className={`ihtiyac-durumu ihtiyac-durumu-${isaret}`} data-uygunluk={i.uygunluk}>
              <span className="ihtiyac-durumu-ikon" aria-hidden="true">
                {i.ikon}
              </span>
              <div>
                {filtre.etiket}: <span className="ihtiyac-durumu-metin">{i.metin}</span>
                {i.uygunluk === 'eksik' && (
                  <div>
                    <Biliyorum filtre={filtre} biliyorum={biliyorum} adres={biliyorumAdresi} />
                  </div>
                )}
              </div>
            </li>
          )
        })}
      </ul>
      )}
    </div>
  )
}
