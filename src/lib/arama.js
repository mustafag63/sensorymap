// Mekân arama (saf): mekân adı, bina adı ve binanın giriş adlarında arar.
// Türkçe büyük/küçük harf ve aksan farkı yok sayılır (ı/i, İ/i, ç/c, ş/s, ğ/g, ö/o, ü/u, â/a …).
// Sorgu kelimelere bölünür; her kelime metnin bir yerinde geçmelidir (sıra önemsiz).
// Arama yalnızca listeyi daraltır; durum ve sıralama yine eslesme.js / ihtiyac.js'ten gelir.

/** Karşılaştırma için sadeleştirilmiş metin: küçük harf, aksansız, tek boşluk. */
export function sadelestir(metin) {
  return String(metin ?? '')
    .replace(/[İIı]/g, 'i')
    .normalize('NFD')
    .replace(/\p{M}/gu, '') // ç→c, ş→s, ğ→g, ö→o, ü→u, â→a, İ'nin noktası
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

/** Bir mekânın aranan metni: ad + bina adı + binanın giriş adları. */
export function aramaMetni(mekan, dizin) {
  const bina = dizin.bina(mekan.bina_id)
  const girisler = dizin.girisleri(mekan.bina_id).map((g) => g.ad)
  return sadelestir([mekan.ad, bina?.ad, ...girisler].join(' '))
}

/** Sorgu boşsa tüm mekânlar (aynı sırayla); değilse her kelimesi geçenler. */
export function mekanAra(mekanlar, sorgu, dizin) {
  const kelimeler = sadelestir(sorgu).split(' ').filter(Boolean)
  if (kelimeler.length === 0) return mekanlar
  return mekanlar.filter((m) => {
    const metin = aramaMetni(m, dizin)
    return kelimeler.every((k) => metin.includes(k))
  })
}
