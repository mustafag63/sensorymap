// Sayısal bilgide aralık (saf). Kullanıcı sayı yazmaz, hazır bir aralık seçer; aralık alanlar.deger içinde
// işaretiyle durur: '<=1.3', '>1.3', '>=90', '<90'. Kesin sayıyı ('1.3') yalnızca ekip girer.
// Veritabanındaki karşılığı: aralik_kapsar() ve hazir_secenegi() (migration 20261219180000).
import { METIN } from '../metin/tr.js'

export const ARALIK_DESENI = /^(<=|<|>=|>)?([0-9]{1,3}(?:\.[0-9]{1,2})?)$/

/** '<=1.3' → { islec: '<=', sayi: 1.3 }; '90' → { islec: '', sayi: 90 }; sayı değilse null. */
export function araligiCoz(deger) {
  const m = ARALIK_DESENI.exec(deger ?? '')
  return m && { islec: m[1] ?? '', sayi: Number(m[2]) }
}

export const aralikMi = (deger) => !!araligiCoz(deger)?.islec

/** Kriterin önerilen sınırından seçenekler: eşikte yok / alçak / yüksek, genişlikte geniş / dar. */
export function araliklariUret(uygun) {
  if (uygun?.enFazla != null) return ['0', `<=${uygun.enFazla}`, `>${uygun.enFazla}`]
  if (uygun?.enAz != null) return [`>=${uygun.enAz}`, `<${uygun.enAz}`]
  return null
}

/** Kullanıcının seçebildiği değerler, sırayla. */
export const secilebilirler = (kriter) => (kriter.tip === 'secim' ? kriter.secenekler.map((s) => s.deger) : (kriter.hazirSecenekler ?? []))

// aralik_kapsar()
function kapsar(secenek, deger) {
  if (secenek === deger) return true
  const a = araligiCoz(secenek)
  const d = araligiCoz(deger)
  if (!a?.islec || !d || d.islec) return false
  return { '<=': d.sayi <= a.sayi, '<': d.sayi < a.sayi, '>=': d.sayi >= a.sayi, '>': d.sayi > a.sayi }[a.islec]
}

/** Kayıtlı değerin karşılığı olan seçenek ('0.8' → '<=1.3'); yoksa null. */
export const secenegi = (kriter, deger) => (deger == null ? null : (secilebilirler(kriter).find((s) => kapsar(s, deger)) ?? null))

/** Görünen metin: "Alçak (1,3 cm’ye kadar)"; özel adı olmayan kriterde yalnızca "1,3 cm’ye kadar". */
export function aralikMetni(anahtar, deger, birimliSayi) {
  const a = araligiCoz(deger)
  if (!a) return null
  const ad = METIN.aralik.adlar[anahtar]?.[a.islec || deger]
  if (!a.islec) return ad ?? birimliSayi(deger)
  const sinir = METIN.aralik.sinir[a.islec](birimliSayi(String(a.sayi)))
  return ad ? `${ad} (${sinir})` : sinir
}

/** Aralığın tamamı önerilen sınırın dışında mı? (tek sayı da olur) */
export function sinirinDisinda({ enAz, enFazla }, deger) {
  const a = araligiCoz(deger)
  if (!a) return null
  const { islec, sayi } = a
  if (enAz != null && (islec === '<' ? sayi <= enAz : (islec === '' || islec === '<=') && sayi < enAz)) return { enAz }
  if (enFazla != null && (islec === '>' ? sayi >= enFazla : (islec === '' || islec === '>=') && sayi > enFazla)) return { enFazla }
  return null
}

// ---------- Eşleşme ----------
// eslesme.js ölçüm kuralında Number(deger) okur. Aralık, kural için kendi içindeki bir sayıyla temsil edilir:
// aralığın her sayısı aynı sonucu veriyorsa sonuç doğrulanmış sayınınkiyle aynıdır. Sınır aralığın içinden
// geçiyorsa sonuç bilinemez; değer "doğrulanmamış" gibi okunur ve ihtiyaç "Bilgi eksik" kalır.

const PAY = 0.001 // değerler en fazla iki ondalıklı

function belirsiz({ islec, sayi }, { enFazla: sinir, kapsayici }) {
  if (islec === '<=') return kapsayici ? sayi > sinir : sayi >= sinir
  if (islec === '<') return sayi > sinir
  if (islec === '>') return sayi < sinir
  return kapsayici ? sayi <= sinir : sayi < sinir
}

/** eslesme.js'e verilecek dizin: doğrulanmış aralıklar sayı gibi okunur. filtreler: değerlendirilecek filtreler. */
export function eslesmeDizini(dizin, filtreler = dizin.tanim.filtreler) {
  const kurallar = filtreler.map((f) => f.olcum).filter(Boolean)
  return {
    ...dizin,
    alan(nesne_turu, nesne_id, alan_adi) {
      const alan = dizin.alan(nesne_turu, nesne_id, alan_adi)
      const a = alan?.durum === 'dogrulanmis' && dizin.tanim.kriterBul(alan_adi)?.tip === 'sayi' ? araligiCoz(alan.deger) : null
      if (!a?.islec) return alan
      if (kurallar.some((k) => k.alan === alan_adi && belirsiz(a, k))) return { ...alan, durum: 'teyitsiz' }
      const temsil = { '<=': a.sayi, '>=': a.sayi, '<': a.sayi - PAY, '>': a.sayi + PAY }[a.islec]
      return { ...alan, deger: String(temsil) }
    },
  }
}
