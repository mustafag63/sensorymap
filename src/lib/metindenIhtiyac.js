// "Ya da kısaca yaz" kutusu: cümleden ihtiyaçları ve amacı bulur. Yalnızca tarayıcıda çalışır; metin hiçbir
// yere gönderilmez ve saklanmaz. Dış hizmet yok, yalnızca aşağıdaki tablo var. Sonuç her zaman kişiye
// onaylatılır; tablo bu yüzden emin olmadığı sözcüğü ("kalabalık", "aydınlık") eşlemez.
import { sadelestir } from './arama.js'

// Yazım: küçük harf, aksansız (sadelestir). Sözcük köktür: metindeki sözcük bununla başlıyorsa eşleşir
// (asansör → asansörlü, asansörü). Birden çok sözcük ardışık aranır.
// Tanımdan kalkmış (arşivlenmiş) filtre yok sayılır; panelde eklenen filtre kendi adıyla bulunur.
export const IHTIYAC_SOZLUGU = {
  basamaksiz: ['basamaksiz', 'merdivensiz', 'tekerlekli', 'akulu sandalye', 'duz giris', 'engelsiz', 'bebek araba', 'puset'],
  rampa: ['rampa'],
  asansor: ['asansor'],
  sessiz: ['sessiz', 'sesiz', 'sakin', 'gurultusuz', 'sukunet'],
  orta_gurultu: ['orta gurultu', 'orta ses', 'sohbet', 'konusabil', 'konusulabil'],
  dogal_isik: ['dogal isi', 'gun isi', 'gunes', 'gunisi'],
  floresan_yok: ['floresan', 'florasan', 'fluoresan'],
  seyrek_oturma: ['seyrek', 'ferah', 'genis aralik', 'masalar arasi', 'masa arasi'],
}

export const AMAC_SOZLUGU = {
  ders: ['ders', 'calisma', 'calismak', 'calisacak', 'calisabil', 'calisalim', 'calisay', 'kutuphane', 'odev', 'sinav', 'kitap', 'okuma'],
  yemek: ['yemek', 'yemeg', 'yemel', 'yiyecek', 'lokanta', 'restoran', 'aciktim', 'atistir'],
  kahve: ['kahve', 'kafe', 'cay', 'oturmak', 'oturacak', 'oturabil', 'oturup', 'oturalim'],
  spor: ['spor', 'fitness', 'antrenman', 'egzersiz', 'gym', 'basketbol', 'voleybol'],
}

// İstenmeyen bir şeyi anlatan sözcükler: "gürültü olmasın" → Sessiz, "merdiven çıkamıyorum" → Basamaksız.
const OLUMSUZDAN = { gurultu: 'sessiz', basamak: 'basamaksiz', merdiven: 'basamaksiz' }
const ISTENMEZ = ['olmasin', 'olmayan', 'yok', 'istemi', 'cikami', 'cikama', 'inemi', 'rahatsiz', 'az', 'zor', 'kullanami']
// Hemen ardından gelirse ihtiyaç sayılmaz: "asansör şart değil", "sessiz olmasına gerek yok".
const GEREKSIZ = ['gerek', 'gerekmez', 'sart degil', 'onemli degil', 'lazim degil', 'fark etmez', 'farketmez']
// Kökle başlasa da başka şey söyleyen sözcükler: "çalışmayan asansör".
const HARIC = ['calismaya', 'calismiy']

const baslar = (sozcuk, kok) => sozcuk.startsWith(kok) && !HARIC.some((h) => sozcuk.startsWith(h))

/** Kökün geçtiği ilk yer (sözcük sırası); yoksa -1. `engel` sözcüğün o geçişini yok sayabilir. */
function yeri(sozcukler, kok, engel = () => false) {
  const parcalar = kok.split(' ')
  return sozcukler.findIndex((_, i) => parcalar.every((p, j) => sozcukler[i + j] && baslar(sozcukler[i + j], p)) && !engel(i, parcalar.length))
}

/**
 * @returns {{ amac: string|null, ihtiyaclar: string[] }} ihtiyaclar: tanim.filtreler sırasıyla anahtarlar.
 */
export function metindenIhtiyac(metin, tanim) {
  const s = sadelestir(metin).split(' ').filter(Boolean)
  const ardindan = (i, n, liste) => liste.some((k) => yeri(s.slice(i + n, i + n + 3), k) >= 0)
  const gereksiz = (i, n) => ardindan(i, n, GEREKSIZ)
  // "asansörsüz": ihtiyacın tersi; "floresansız" ise ihtiyacın kendisi.
  const tersi = (i, n) => /^(asansor|rampa)s[iu]z/.test(s[i]) || gereksiz(i, n)

  const bulunan = new Set()
  for (const [anahtar, kokler] of Object.entries(IHTIYAC_SOZLUGU)) {
    if (kokler.some((k) => yeri(s, k, tersi) >= 0)) bulunan.add(anahtar)
  }
  for (const [kok, anahtar] of Object.entries(OLUMSUZDAN)) {
    if (yeri(s, kok, (i, n) => !ardindan(i, n, ISTENMEZ)) >= 0) bulunan.add(anahtar)
  }
  // "orta gürültü olsun" yalnızca Orta gürültü demek.
  if (bulunan.has('orta_gurultu') && !s.some((x) => x.startsWith('sessiz') || x.startsWith('sakin'))) bulunan.delete('sessiz')
  for (const f of tanim.filtreler) {
    if (!IHTIYAC_SOZLUGU[f.anahtar] && yeri(s, sadelestir(f.etiket), tersi) >= 0) bulunan.add(f.anahtar)
  }

  const [ilk] = Object.entries(AMAC_SOZLUGU)
    .map(([amac, kokler]) => ({ amac, yer: Math.min(...kokler.map((k) => yeri(s, k)).filter((y) => y >= 0)) }))
    .filter((x) => Number.isFinite(x.yer))
    .sort((a, b) => a.yer - b.yer)
  return { amac: ilk?.amac ?? null, ihtiyaclar: tanim.filtreler.map((f) => f.anahtar).filter((a) => bulunan.has(a)) }
}
