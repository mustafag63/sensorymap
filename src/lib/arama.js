// Mekân arama ve öneriler (saf): mekân adı, mekân türü, bina adı ve binanın giriş adlarında arar.
// Türkçe büyük/küçük harf ve aksan farkı yok sayılır (ı/i, İ/i, ç/c, ş/s, ğ/g, ö/o, ü/u, â/a …).
// Sorgu kelimelere bölünür; her kelime metnin bir yerinde geçmelidir (sıra önemsiz).
// Arama yalnızca listeyi daraltır; durum ve sıralama yine eslesme.js / ihtiyac.js'ten gelir.
import { mekanTuruEtiketi } from '../data/kriterler.js'

// Aynı anlama gelen yazımlar (kelime bazında): "The House Cafe" "kafe" aramasında da çıksın.
const ESANLAMLILAR = { cafe: 'kafe' }

/** Karşılaştırma için sadeleştirilmiş metin: küçük harf, aksansız, tek boşluk, eşanlamlılar birleşik. */
export function sadelestir(metin) {
  return String(metin ?? '')
    .replace(/[İIı]/g, 'i')
    .normalize('NFD')
    .replace(/\p{M}/gu, '') // ç→c, ş→s, ğ→g, ö→o, ü→u, â→a, İ'nin noktası
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .split(' ')
    .map((k) => ESANLAMLILAR[k] ?? k)
    .join(' ')
}

const kelimeler = (sorgu) => sadelestir(sorgu).split(' ').filter(Boolean)
const icerir = (metin, ks) => ks.every((k) => metin.includes(k))

/** Bir mekânın aranan metni: ad + tür + bina adı + binanın giriş adları. */
export function aramaMetni(mekan, dizin) {
  const bina = dizin.bina(mekan.bina_id)
  const girisler = dizin.girisleri(mekan.bina_id).map((g) => g.ad)
  return sadelestir([mekan.ad, mekanTuruEtiketi(mekan.tur), bina?.ad, ...girisler].join(' '))
}

/**
 * Sorgu boşsa tüm mekânlar (aynı sırayla). Sorgu bir binanın adıyla birebir aynıysa (öneriden bina
 * seçildi) yalnızca o binanın mekânları. Değilse sorgunun her kelimesi geçenler.
 */
export function mekanAra(mekanlar, sorgu, dizin) {
  const ks = kelimeler(sorgu)
  if (ks.length === 0) return mekanlar
  const tam = ks.join(' ')
  const binaIdleri = new Set(dizin.binalar.filter((b) => sadelestir(b.ad) === tam).map((b) => b.id))
  if (binaIdleri.size > 0) return mekanlar.filter((m) => binaIdleri.has(m.bina_id))
  return mekanlar.filter((m) => icerir(aramaMetni(m, dizin), ks))
}

// Öneri sırası: öncelik (0 adı sorgunun ilk kelimesiyle başlıyor, 1 adında ya da türünde geçiyor,
// 2 yalnızca bir giriş adında geçiyor), sonra Türkçe ada göre.
function sirala(ogeler) {
  return ogeler
    .sort((a, b) => a.oncelik - b.oncelik || a.ad.localeCompare(b.ad, 'tr'))
    .map((o) => {
      const { oncelik: _, ...oge } = o
      return oge
    })
}

/**
 * Arama kutusu önerileri, en fazla `enFazla` tane, iki grupta:
 *  - mekanlar: adı ya da türü eşleşen mekânlar → { tur: 'mekan', id, ad, bina }
 *  - binalar: adı ya da bir girişinin adı eşleşen binalar → { tur: 'bina', id, ad, giris? }
 *    (giris: eşleşme giriş adından geldiyse o girişin adı, ör. "Mobil Cafe girişi")
 * Önce mekânlara en fazla 5, binalara en fazla 3 yer; biri azsa kalan yer diğerine.
 */
export function oneriler(sorgu, dizin, enFazla = 8) {
  const ks = kelimeler(sorgu)
  if (ks.length === 0) return { mekanlar: [], binalar: [] }
  const ilk = ks[0]

  const mekanlar = sirala(
    dizin.mekanlar
      .filter((m) => icerir(sadelestir(`${m.ad} ${mekanTuruEtiketi(m.tur)}`), ks))
      .map((m) => ({ tur: 'mekan', id: m.id, ad: m.ad, bina: dizin.bina(m.bina_id)?.ad ?? '', oncelik: sadelestir(m.ad).startsWith(ilk) ? 0 : 1 })),
  )
  const binalar = sirala(
    dizin.binalar.flatMap((b) => {
      if (icerir(sadelestir(b.ad), ks)) return [{ tur: 'bina', id: b.id, ad: b.ad, oncelik: sadelestir(b.ad).startsWith(ilk) ? 0 : 1 }]
      const g = dizin.girisleri(b.id).find((x) => icerir(sadelestir(x.ad), ks))
      return g ? [{ tur: 'bina', id: b.id, ad: b.ad, giris: g.ad, oncelik: 2 }] : []
    }),
  )

  const binaYeri = Math.min(binalar.length, Math.max(3, enFazla - mekanlar.length))
  const mekanYeri = Math.min(mekanlar.length, enFazla - binaYeri)
  return { mekanlar: mekanlar.slice(0, mekanYeri), binalar: binalar.slice(0, enFazla - mekanYeri) }
}
