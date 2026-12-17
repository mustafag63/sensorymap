import { asansorOlculeri, degerKaynagi, girisOzeti, katOzeti, ortamOzeti } from '../lib/kartOzeti.js'
import { gorunenDeger } from '../lib/gorunenDeger.js'
import { METIN, kisaTarih } from '../sabitler.js'
import DurumRozeti from './DurumRozeti.jsx'
import Ikon from './Ikon.jsx'

const G = METIN.olgu

// kartOzeti.js satır durumu → bilginin güvenilirliği. "uygun_degil" doğrulanmış bir olgudur
// (ör. doğrulanmış olarak basamaksız giriş yok); uygunluk sözcüğü burada kullanılmaz (K-1).
const GUVEN = { dogrulandi: 'dogrulanmis', uygun_degil: 'dogrulanmis', teyitsiz: 'teyitsiz', bilgi_yok: 'veri_yok' }
const guven = (durum) => GUVEN[durum] ?? 'veri_yok'

function girisSatiri(mekan, dizin) {
  const g = girisOzeti(mekan, dizin)
  const deger = g.durum === 'dogrulandi' ? G.giris.var(g.tur) : G.giris[g.durum] ?? null
  // Kaynak: önerilen girişin kararı veren alanı.
  const kaynak = g.giris ? dizin.alan('giris', g.giris.id, g.tur === 'rampa' ? 'rampa_var' : 'basamaksiz') : null
  return { anahtar: 'giris', ikon: 'kapi', etiket: G.giris.etiket, deger, guven: guven(g.durum), kaynak }
}

function katSatiri(mekan, dizin) {
  const k = katOzeti(mekan, dizin)
  const kat = METIN.harita.kat(k.kat)
  const deger = k.tur === 'giris_kati' ? G.kat.giris_kati : G.kat[k.durum](kat)
  const kaynak = k.tur === 'asansor' ? dizin.alan('mekan', mekan.id, 'asansor_calisiyor') ?? dizin.alan('mekan', mekan.id, 'asansor_var') : null
  // B-07: asansör sandalyeye uyuyor mu (kabin, kapı) özetin içinde.
  const o = k.tur === 'asansor' ? asansorOlculeri(mekan, dizin) : null
  const alt = o ? asansorAlti(o, (a, d) => gorunenDeger(dizin.tanim, a, d)) : null
  return { anahtar: 'kat', ikon: 'asansor', etiket: G.kat.etiket, deger, guven: guven(k.durum), kaynak, alt }
}

const dogrulanmadiEki = (a) => (a.durum === 'dogrulanmis' ? '' : ` (${G.dogrulanmadi})`)
// "Sığıyor / Sığmıyor" kendi satırında ve her zaman güvenilirlik etiketiyle (Doğrulandı / Doğrulanmadı):
// sandalyeyle gidecek kişi için karar veren bilgi bu. Kabin ve kapı ölçüleri ikinci satırda.
function asansorAlti(o, degerMetni) {
  const tekerlekli = o.tekerlekli && {
    metin: `${G.asansor.tekerlekli}: ${degerMetni('asansor_tekerlekli', o.tekerlekli.deger)}`,
    guven: o.tekerlekli.durum,
    kaynak: o.tekerlekli,
  }
  const olculer = [
    o.kabin && `${G.asansor.kabin} ${degerMetni('asansor_kabin', o.kabin.deger)}${dogrulanmadiEki(o.kabin)}`,
    o.kapi && `${G.asansor.kapi} ${degerMetni('asansor_kapi_cm', o.kapi.deger)}${dogrulanmadiEki(o.kapi)}`,
  ]
    .filter(Boolean)
    .join(' · ')
  return { tekerlekli, olculer: olculer || null }
}

function ortamSatirlari(mekan, dizin) {
  const degerMetni = dizin.tanim.degerMetni
  const parcalar = ortamOzeti(mekan, dizin).parcalar
  const gurultu = parcalar.find((p) => p.alan === 'gurultu_yogun')
  const olcum = dizin.alan('mekan', mekan.id, 'gurultu_yogun_db')
  const satirlar = [
    {
      anahtar: 'gurultu',
      // Doğrulanmış ölçüm varsa kaynak ölçümdür; ölçüm tarihi ayrıca yazılır (sayı yazılmaz).
      kaynak: gurultu && olcum?.durum === 'dogrulanmis' ? olcum : dizin.alan('mekan', mekan.id, 'gurultu_yogun'),
      olcumTarihi: gurultu && olcum && olcum.durum !== 'veri_yok' ? (olcum.olcum_zamani ?? null) : null,
      ikon: 'ses',
      etiket: G.gurultu.etiket,
      // Yalnızca kategori; sayı ve birim yok. Ölçüm sınıra yakınsa yalnızca "sınıra yakın".
      deger: gurultu ? `${G.gurultu[gurultu.deger] ?? degerMetni('gurultu_yogun', gurultu.deger)}${gurultu.sinirYakin ? ` (${G.sinirYakin})` : ''}` : null,
      guven: gurultu?.durum ?? 'veri_yok',
    },
  ]
  for (const p of parcalar) {
    if (p.alan === 'gurultu_yogun') continue
    satirlar.push({
      anahtar: p.alan,
      ikon: p.alan === 'oturma' ? 'sandalye' : p.alan === 'acik_floresan' ? 'lamba' : 'gunes',
      etiket: G[p.alan],
      deger: degerMetni(p.alan, p.deger),
      guven: p.durum,
      kaynak: dizin.alan('mekan', mekan.id, p.alan),
    })
  }
  return satirlar
}

/** Olgu satırları: hangi bilgiler isteniyor. kisa: listede yalnızca giriş + gürültü. */
function olgular(mekan, dizin, kisa = false) {
  if (kisa) return [girisSatiri(mekan, dizin), ortamSatirlari(mekan, dizin)[0]]
  return [girisSatiri(mekan, dizin), katSatiri(mekan, dizin), ...ortamSatirlari(mekan, dizin)]
}

// Güvenilirlik etiketinin eki (yalnızca kartta): kim, ne zaman; gürültüde ölçüm tarihi.
function guvenEki(s) {
  const k = degerKaynagi(s.kaynak)
  const parcalar = []
  if (k && s.guven !== 'veri_yok') parcalar.push(G.kaynak[k](kisaTarih(s.kaynak.guncelleme)))
  if (s.olcumTarihi) parcalar.push(G.olcumTarihi(kisaTarih(s.olcumTarihi)))
  return parcalar.join(' · ') || null
}

/**
 * İhtiyaç seçilmemişken: "Giriş: Basamaksız · Doğrulandı" gibi olgu + güvenilirlik satırları.
 * Uygunluk (Uygun / Bilgi eksik / Uygun değil) burada gösterilmez; o yalnızca ihtiyaç seçilince.
 * Kartta (kisa=false) güvenilirlik etiketinin yanında kaynak ve tarih, kat satırında asansör ölçüleri.
 */
export default function OlguSatirlari({ mekan, dizin, kisa = false }) {
  return (
    <ul className={`olgu-satirlari${kisa ? ' olgu-satirlari-kisa' : ''}`}>
      {olgular(mekan, dizin, kisa).map((s) => (
        <li key={s.anahtar} className="olgu-satiri">
          {!kisa && <Ikon ad={s.ikon} boyut={20} />}
          <div className="olgu-govde">
            <span className="olgu-metni">
              <span className="olgu-etiket">{s.etiket}:</span> {s.deger ?? <span className="visually-hidden">{G.bilinmiyor}</span>}
            </span>{' '}
            <DurumRozeti durum={s.guven} ek={kisa ? null : guvenEki(s)} />
            {!kisa && s.alt && (
              <div className="olgu-alt">
                {s.alt.tekerlekli && (
                  <p className="olgu-alt-tekerlekli">
                    <span>{s.alt.tekerlekli.metin}</span> <DurumRozeti durum={s.alt.tekerlekli.guven} ek={guvenEki(s.alt.tekerlekli)} />
                  </p>
                )}
                {s.alt.olculer && <p>{s.alt.olculer}</p>}
              </div>
            )}
          </div>
        </li>
      ))}
    </ul>
  )
}
