// Mekân kartının üstündeki kısa özet (saf). Yeni puan formülü yok:
//  - giriş ve kat satırları eslesme.js'in filtreSonucu()'nu, kodun adıyla kullandığı kilitli
//    sistem kriterleriyle (basamaksiz, rampa_var, asansor_var, asansor_calisiyor) çağırır;
//  - önerilen giriş girisSirasi.js'ten gelir;
//  - yalnızca doğrulanmış değer ✓ olur; teyitsiz her zaman ?, veri yoksa yalnızca "Veri yok".
// Satır durumu: 'dogrulandi' | 'teyitsiz' | 'uygun_degil' | 'bilgi_yok' (METIN.ihtiyacIsaretleri).
import { filtreSonucu } from './eslesme.js'
import { girisleriSirala } from './girisSirasi.js'
import { durumu, olcumGecerli } from './dizin.js'
import { gurultuOlcumu, kriterGorunur } from '../data/kriterler.js'

const kosul = (alan, ...degerler) => ({ alan, degerler })
// Kartta "erişilebilir giriş" = basamaksız VEYA rampalı (girisSirasi.js ile aynı iki kriter).
const ERISILEBILIR_GIRIS = { seviye: 'giris', kosullar: [[kosul('basamaksiz', 'var')], [kosul('rampa_var', 'var')]] }
const CALISAN_ASANSOR = { seviye: 'mekan', kosullar: [[kosul('asansor_var', 'var'), kosul('asansor_calisiyor', 'evet')]] }

function sonuctanDurum({ sonuc, durum }) {
  if (sonuc === 'saglar') return 'dogrulandi'
  if (sonuc === 'saglamaz') return 'uygun_degil'
  return durum === 'teyitsiz' ? 'teyitsiz' : 'bilgi_yok'
}

/** @returns {{ durum, tur: 'basamaksiz'|'rampa'|null, giris: object|null }} */
export function girisOzeti(mekan, dizin) {
  const [ilk] = girisleriSirala(dizin.girisleri(mekan.bina_id), dizin)
  if (ilk?.onerilen) return { durum: 'dogrulandi', tur: ilk.sira === 0 ? 'basamaksiz' : 'rampa', giris: ilk.giris }
  return { durum: sonuctanDurum(filtreSonucu(ERISILEBILIR_GIRIS, mekan, dizin)), tur: null, giris: null }
}

/** @returns {{ durum, tur: 'giris_kati'|'asansor', kat: number }} kat ekip verisidir, doğrulanmış sayılır. */
export function katOzeti(mekan, dizin) {
  if (mekan.kat === 0) return { durum: 'dogrulandi', tur: 'giris_kati', kat: 0 }
  return { durum: sonuctanDurum(filtreSonucu(CALISAN_ASANSOR, mekan, dizin)), tur: 'asansor', kat: mekan.kat }
}

/**
 * Ortam: yoğun saat gürültüsü; varsa baskın ışık, açıkta floresan ve oturma kısa ek olarak.
 * Doğrulanmış sayısal ölçüm kategoriyle çelişirse ölçümün aralığı esas alınır (sayı gösterilmez).
 * @returns {{ durum, parcalar: Array<{ alan, deger, durum, sinirYakin?: boolean }> }}
 */
export function ortamOzeti(mekan, dizin) {
  const oku = (alan) => dizin.alan('mekan', mekan.id, alan)
  const parcalar = []
  const kategori = oku('gurultu_yogun')
  const olcum = oku('gurultu_yogun_db')
  const o = olcumGecerli(kategori, olcum) ? gurultuOlcumu(olcum.deger) : null
  if (o && olcum.durum === 'dogrulanmis') {
    parcalar.push({ alan: 'gurultu_yogun', deger: o.kategori, durum: 'dogrulanmis', sinirYakin: !!o.yakin })
  } else if (durumu(kategori) !== 'veri_yok' || o) {
    // Ölçüm teyitsizse kategori doğrulanmış olsa bile kesin değildir (eslesme.js ile aynı).
    const deger = durumu(kategori) !== 'veri_yok' ? kategori.deger : o.kategori
    parcalar.push({ alan: 'gurultu_yogun', deger, durum: o ? 'teyitsiz' : kategori.durum })
  }
  for (const alan of ['baskin_isik', 'acik_floresan', 'oturma']) {
    const a = oku(alan)
    if (durumu(a) !== 'veri_yok') parcalar.push({ alan, deger: a.deger, durum: a.durum })
  }
  if (parcalar.length === 0) return { durum: 'bilgi_yok', parcalar }
  return { durum: parcalar.every((p) => p.durum === 'dogrulanmis') ? 'dogrulandi' : 'teyitsiz', parcalar }
}

/** Bu mekân ya da binasının girişleri için en az bir doğrulanmış değer var mı? (kat sayılmaz) */
export function dogrulanmisBilgiVar(mekan, dizin) {
  const girisIdleri = new Set(dizin.girisleri(mekan.bina_id).map((g) => g.id))
  return dizin.alanlar.some(
    (a) =>
      a.durum === 'dogrulanmis' &&
      ((a.nesne_turu === 'mekan' && a.nesne_id === mekan.id) || (a.nesne_turu === 'giris' && girisIdleri.has(a.nesne_id))),
  )
}

/** Bir nesnenin kartta listelenen kriterleri: temel olanlar her zaman, diğerleri yalnızca verisi varsa. */
function listelenecek(dizin, nesne, id, grup) {
  const oku = (ad) => dizin.alan(nesne, id, ad)
  const kriterler = dizin.tanim.nesneKriterleri(nesne, grup).filter((k) => k.kartta !== false && kriterGorunur(k, oku))
  return {
    temel: kriterler.filter((k) => k.temel),
    diger: kriterler.filter((k) => !k.temel && durumu(oku(k.anahtar)) !== 'veri_yok'),
  }
}

/**
 * Kartın katlı "Tüm bilgiler" bölümünde gösterilen satırlar ve sayısı. Kart aynı yapıyı çizer;
 * bu yüzden "Tüm bilgiler (N)" sayısı gerçekte çizilen satır sayısına eşittir.
 */
export function tumBilgiler(mekan, dizin) {
  const girisler = girisleriSirala(dizin.girisleri(mekan.bina_id), dizin).map((x) => ({
    ...x,
    kriterler: listelenecek(dizin, 'giris', x.giris.id),
  }))
  const fiziksel = listelenecek(dizin, 'mekan', mekan.id, 'fiziksel')
  const duyusal = listelenecek(dizin, 'mekan', mekan.id, 'duyusal')
  const say = (l) => l.temel.length + l.diger.length
  const satir = girisler.reduce((t, g) => t + say(g.kriterler), 0) + say(fiziksel) + say(duyusal)
  return { girisler, fiziksel, duyusal, satir }
}

// ---------- "Gitmeden önce" bölümü (yalnızca gösterim) ----------

/** Gürültü: yoğun saat (ölçüm kuralıyla, ortamOzeti ile aynı) ve sakin saat (varsa). */
export function gurultuZamanlari(mekan, dizin) {
  const yogun = ortamOzeti(mekan, dizin).parcalar.find((p) => p.alan === 'gurultu_yogun') ?? null
  const s = dizin.alan('mekan', mekan.id, 'gurultu_sakin')
  return { yogun, sakin: durumu(s) !== 'veri_yok' ? { deger: s.deger, durum: s.durum } : null }
}

/** Girişin kapı genişliği ve eşiği (alan satırları; veri yoksa null). */
export function girisOlculeri(giris, dizin) {
  const oku = (a) => {
    const x = dizin.alan('giris', giris.id, a)
    return durumu(x) !== 'veri_yok' ? x : null
  }
  return { kapi: oku('kapi_genisligi_cm'), esik: oku('esik_cm') }
}

/** Asansörün sandalyeye uygunluğu için ölçüler (B-07). Yalnızca gösterim; eşleşme kuralı değişmez. */
export function asansorOlculeri(mekan, dizin) {
  const oku = (a) => {
    const x = dizin.alan('mekan', mekan.id, a)
    return durumu(x) !== 'veri_yok' ? x : null
  }
  const o = { tekerlekli: oku('asansor_tekerlekli'), kabin: oku('asansor_kabin'), kapi: oku('asansor_kapi_cm') }
  return o.tekerlekli || o.kabin || o.kapi ? o : null
}

/** Yürüyerek yol tarifi: Google Haritalar'ın evrensel bağlantısı (telefonda uygulamayı açar). */
export function yolTarifiAdresi(giris) {
  if (giris?.enlem == null || giris?.boylam == null) return null
  return `https://www.google.com/maps/dir/?api=1&destination=${giris.enlem},${giris.boylam}&travelmode=walking`
}

/** Tek bir değerin kaynağı: kim girdi, doğrulandı mı. */
export function degerKaynagi(alan) {
  if (!alan || alan.durum === 'veri_yok') return null
  if (alan.durum === 'dogrulanmis') return alan.kaynak === 'kullanici' ? 'kullanici_teyit' : 'ekip_yerinde'
  return alan.kaynak === 'kullanici' ? 'kullanici_bildirdi' : 'ekip_girdi'
}

/**
 * Mekânın (ve bina girişlerinin) doğrulanmış değerlerini kim doğruladı ve en son ne zaman.
 * @returns {{ ekip: boolean, kullanici: boolean, son: string } | null} doğrulanmış değer yoksa null
 */
export function dogrulamaOzeti(mekan, dizin) {
  const girisIdleri = new Set(dizin.girisleri(mekan.bina_id).map((g) => g.id))
  const dogrulanmis = dizin.alanlar.filter(
    (a) =>
      a.durum === 'dogrulanmis' &&
      dizin.tanim.kriterBul(a.alan_adi)?.kartta !== false &&
      ((a.nesne_turu === 'mekan' && a.nesne_id === mekan.id) || (a.nesne_turu === 'giris' && girisIdleri.has(a.nesne_id))),
  )
  if (dogrulanmis.length === 0) return null
  const kaynaklar = dogrulanmis.map(degerKaynagi)
  const son = dogrulanmis.map((a) => a.guncelleme).filter(Boolean).sort().at(-1) ?? null
  return { ekip: kaynaklar.includes('ekip_yerinde'), kullanici: kaynaklar.includes('kullanici_teyit'), son }
}
