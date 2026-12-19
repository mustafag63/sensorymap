// VARSAYILAN kriter ve filtre tanımları (SPEC §2, §4). Nergis Zeynep'in kesin listesine göre.
// 2026-12-04'ten beri canlı sitede tanımların kaynağı veritabanıdır (kriter_tanimlari,
// filtre_tanimlari; ekip panelden yönetir). Bu dosya yalnızca:
//  - örnek veri modunun ve testlerin varsayılan kaynağıdır,
//  - migration 20261204120000'deki başlangıç tanımlarının kaynağıdır (npm run tanim-sql),
//  - tanım tabloları henüz yoksa (migration uygulanmadan) sitenin yedeğidir.
// Arayüz tanımlara src/lib/tanimlar.js (dizin.tanim) üzerinden erişir.

import { sinirinDisinda } from '../lib/aralik.js'

const s = (deger, etiket) => ({ deger, etiket })

// Mekân türü: 2026-12-19'dan beri kriter gibi yönetilir (mekan_turu). Satırı olmayan mekânda mekanlar.tur geçerlidir.
export const MEKAN_TURLERI = [
  s('kutuphane', 'Kütüphane'),
  s('calisma_salonu', 'Çalışma alanı'),
  s('yemekhane', 'Yemekhane'),
  s('kafe', 'Kafe'),
  s('spor', 'Spor alanı'),
  s('koridor', 'Koridor'),
  s('diger', 'Diğer'),
]

// Gürültü değerinin hangi cihazla ölçüldüğü (alanlar.olcum_cihazi).
export const OLCUM_CIHAZLARI = [
  s('ses_modulu', 'Telefon (ses modülü)'),
  s('spl_metre', 'SPL metre'),
  s('ipad_niosh', 'iPad + NIOSH SLM (kalibrasyon referansı)'),
]

// Gürültü aralıkları (Sena, 2. hafta): Sessiz < 50, Orta 50–70 (iki uç dahil), Gürültülü > 70 dB.
// ±3 dB kuralı yalnızca Sessiz sınırında geçerlidir: 47–53 dB "sınıra yakın" sayılır (2026-11-27 kararı).
// "Sessiz" filtresi yalnızca yoğun saat ölçümü < 47 dB ise sağlanır (2026-11-27 kararı).
export const GURULTU_SINIRLARI = { sessizUst: 50, ortaUst: 70, yakinlik: 3 }

const GURULTU = [s('sessiz', 'Sessiz'), s('orta', 'Orta'), s('gurultulu', 'Gürültülü')]
const VAR_YOK = [s('var', 'Var'), s('yok', 'Yok')]
const RAMPA_VARSA = { alan: 'rampa_var', degerler: ['var'] }
const ASANSOR_VARSA = { alan: 'asansor_var', degerler: ['var'] }

// aciklama: alanın altında ipucu olarak gösterilen karar kuralı.
// nesne: 'giris' | 'mekan'; grup: 'fiziksel' | 'duyusal'; tip: 'secim' | 'sayi' | 'metin'
// uygun: { enAz } ya da { enFazla } → kartta sınır dışı değere uyarı.
// bagli: üst alan bu değerlerden biri değilse (ör. rampa yok) kartta gizlenir.
// yalnizEkip: yalnızca ekip girer; kullanıcı düzenleyemez ve oylayamaz (veritabanı da reddeder).
// hazirSecenekler: sayı ve metinde kullanıcının seçebildiği değerler (aralıklar: src/lib/aralik.js).
//   Sayıda kriterin `uygun` sınırıyla aynı sınırı kullanır; kullanıcı hiçbir yerde sayı yazmaz.
// kartta: false → değer kartta satır olarak gösterilmez (ör. dB sayısı; SPEC §7 "sayı değil aralık").
const KRITER_LISTESI = [
  // §2.1 Giriş kriterleri (fiziksel)
  {
    anahtar: 'giris_turu', nesne: 'giris', grup: 'fiziksel', etiket: 'Giriş türü', tip: 'secim',
    secenekler: [s('ana', 'Ana giriş'), s('yan', 'Yan giriş'), s('erisilebilir_alternatif', 'Erişilebilir alternatif giriş')],
  },
  {
    anahtar: 'basamaksiz', nesne: 'giris', grup: 'fiziksel', etiket: 'Basamaksız giriş', tip: 'secim', secenekler: VAR_YOK,
    aciklama: 'Kapıya kadar basamak yok ve eşik en fazla 1,3 cm.',
  },
  { anahtar: 'esik_cm', nesne: 'giris', grup: 'fiziksel', etiket: 'Eşik yüksekliği', tip: 'sayi', birim: 'cm', uygun: { enFazla: 1.3 }, hazirSecenekler: ['0', '<=1.3', '>1.3'] },
  { anahtar: 'kapi_genisligi_cm', nesne: 'giris', grup: 'fiziksel', etiket: 'Kapı net genişliği', tip: 'sayi', birim: 'cm', uygun: { enAz: 90 }, hazirSecenekler: ['>=90', '<90'] },
  { anahtar: 'kapi_tipi', nesne: 'giris', grup: 'fiziksel', etiket: 'Kapı tipi', tip: 'secim', secenekler: [s('otomatik', 'Otomatik'), s('elle', 'Elle açılan')] },
  { anahtar: 'kapi_acilma', nesne: 'giris', grup: 'fiziksel', etiket: 'Kapının açılması', tip: 'secim', secenekler: [s('kolay', 'Kolay'), s('agir', 'Ağır')] },
  { anahtar: 'acik_saatler', nesne: 'giris', grup: 'fiziksel', etiket: 'Açık olduğu saatler', tip: 'metin',
    hazirSecenekler: ['Yalnızca hafta içi', 'Hafta içi ve hafta sonu', 'Her zaman (24 saat)'],
  },
  { anahtar: 'rampa_var', nesne: 'giris', grup: 'fiziksel', etiket: 'Rampa', tip: 'secim', secenekler: VAR_YOK },
  {
    anahtar: 'rampa_genislik_cm', nesne: 'giris', grup: 'fiziksel', etiket: 'Rampa genişliği', tip: 'sayi', birim: 'cm',
    uygun: { enAz: 100 }, bagli: RAMPA_VARSA, hazirSecenekler: ['>=100', '<100'],
  },
  {
    anahtar: 'rampa_egim_yuzde', nesne: 'giris', grup: 'fiziksel', etiket: 'Rampa eğimi', tip: 'sayi', birim: '%', bagli: RAMPA_VARSA,
    hazirSecenekler: ['<=8', '>8'],
    aciklama: 'Yükseklik 15 cm’e kadar en fazla %8; daha yüksekte %7–%5.',
  },

  // §2.2 Mekân kriterleri, fiziksel (kat, mekanlar tablosunda ayrı sütundur)
  {
    anahtar: 'asansor_var', nesne: 'mekan', grup: 'fiziksel', etiket: 'Asansör', tip: 'secim',
    secenekler: [s('var', 'Var'), s('yok', 'Yok'), s('gerek_yok', 'Gerek yok (giriş katı)')],
  },
  {
    anahtar: 'asansor_calisiyor', nesne: 'mekan', grup: 'fiziksel', etiket: 'Asansör çalışıyor mu', tip: 'secim', bagli: ASANSOR_VARSA,
    secenekler: [s('evet', 'Evet'), s('hayir', 'Hayır')],
  },
  {
    anahtar: 'asansor_tekerlekli', nesne: 'mekan', grup: 'fiziksel', etiket: 'Asansör tekerlekli sandalyeye', tip: 'secim', bagli: ASANSOR_VARSA,
    secenekler: [s('uygun', 'Uygun'), s('uygun_degil', 'Uygun değil')],
    aciklama: 'Uygun: kabin en az 110 × 140 cm, kapı en az 90 cm (TS EN 81-70).',
  },
  { anahtar: 'asansor_kabin', nesne: 'mekan', grup: 'fiziksel', etiket: 'Asansör kabin ölçüsü (cm)', tip: 'metin', bagli: ASANSOR_VARSA,
    hazirSecenekler: ['110 × 140 cm ya da daha büyük', '110 × 140 cm’den küçük'],
  },
  {
    anahtar: 'asansor_kapi_cm', nesne: 'mekan', grup: 'fiziksel', etiket: 'Asansör kapı genişliği', tip: 'sayi', birim: 'cm',
    uygun: { enAz: 90 }, bagli: ASANSOR_VARSA, hazirSecenekler: ['>=90', '<90'],
  },
  { anahtar: 'ic_kapi_cm', nesne: 'mekan', grup: 'fiziksel', etiket: 'Mekân kapısı net genişliği', tip: 'sayi', birim: 'cm', uygun: { enAz: 90 }, hazirSecenekler: ['>=90', '<90'] },
  { anahtar: 'erisilebilir_wc', nesne: 'mekan', grup: 'fiziksel', etiket: 'Erişilebilir tuvalet (aynı katta)', tip: 'secim', secenekler: VAR_YOK },

  // §2.3 Mekân kriterleri, duyusal
  { anahtar: 'gurultu_yogun', nesne: 'mekan', grup: 'duyusal', etiket: 'Gürültü (yoğun saat)', tip: 'secim', secenekler: GURULTU, olcum: true },
  {
    anahtar: 'gurultu_yogun_db', nesne: 'mekan', grup: 'duyusal', etiket: 'Gürültü ölçümü (yoğun saat)', tip: 'sayi', birim: 'dB',
    olcum: true, yalnizEkip: true, kartta: false,
    aciklama:
      'Yoğun saatte ölçülen ortalama ses düzeyi (dB). Referans cihaz: iPad + NIOSH SLM. 47–53 dB “sınıra yakın” sayılır; “Sessiz” filtresi için ölçüm 47 dB’in altında olmalı.',
  },
  { anahtar: 'gurultu_sakin', nesne: 'mekan', grup: 'duyusal', etiket: 'Gürültü (sakin saat)', tip: 'secim', secenekler: GURULTU, olcum: true },
  { anahtar: 'muzik', nesne: 'mekan', grup: 'duyusal', etiket: 'Arka plan müziği', tip: 'secim', secenekler: VAR_YOK },
  {
    anahtar: 'baskin_isik', nesne: 'mekan', grup: 'duyusal', etiket: 'Baskın ışık', tip: 'secim',
    secenekler: [s('dogal', 'Ağırlıklı doğal'), s('led', 'LED'), s('floresan', 'Floresan'), s('los', 'Loş')],
    aciklama: 'Ana oturma alanındaki baskın ışık kaynağı; gün ışığı ve lamba eşitse lamba türü yazılır.',
  },
  { anahtar: 'acik_floresan', nesne: 'mekan', grup: 'duyusal', etiket: 'Açıkta floresan tüp', tip: 'secim', secenekler: VAR_YOK },
  {
    anahtar: 'oturma', nesne: 'mekan', grup: 'duyusal', etiket: 'Oturma yoğunluğu', tip: 'secim',
    secenekler: [s('seyrek', 'Seyrek'), s('orta', 'Orta'), s('sik', 'Sık')],
    aciklama:
      'Masalar arası tipik geçiş genişliği (TS 9111): Sık < 90 cm ya da sandalyeler birbirine değiyor; Orta ≥ 90 cm; Seyrek ≥ 150 cm.',
  },
  {
    anahtar: 'mobilya_duzeni', nesne: 'mekan', grup: 'duyusal', etiket: 'Mobilya düzeni', tip: 'secim',
    secenekler: [s('acik', 'Açık'), s('sik_dizilmis', 'Sık dizilmiş')],
  },
  { anahtar: 'sessiz_alan', nesne: 'mekan', grup: 'duyusal', etiket: 'Ayrı sessiz köşe/oda', tip: 'secim', secenekler: VAR_YOK },
  { anahtar: 'alternatif_oturma', nesne: 'mekan', grup: 'duyusal', etiket: 'Alternatif oturma alanı', tip: 'secim', secenekler: VAR_YOK },

  // Migration 20261219180000 ile eklendi; başlangıç tanımlarında (20261204120000) yoktur.
  { anahtar: 'mekan_turu', nesne: 'mekan', grup: 'fiziksel', etiket: 'Mekân türü', tip: 'secim', secenekler: MEKAN_TURLERI, sira: 105 },
]
export const SONRADAN_EKLENEN_KRITERLER = ['mekan_turu']

// §4 Filtreler. `kosullar` alternatiflerin listesidir (VEYA); her alternatif koşulların
// listesidir (VE). Seçilen filtreler kendi aralarında VE ile birleşir.
// seviye 'giris': mekânın binasındaki girişlerden en az biri sağlamalı.
// 'kat' koşulu mekanlar tablosundaki kat sütunundan okunur (ekip verisi, doğrulanmış sayılır).
// olcum: { alan, enFazla } → bu sayısal ölçüm doğrulanmışsa karar kategoriye değil ölçüme göre
// verilir (sağlar: ölçüm < enFazla ya da ≤ enFazla, bkz. kapsayici). Ölçüm teyitsizse sonuç "eksik";
// ölçüm hiç yoksa `kosullar` (kategori) kullanılır. Ayrıntı: src/lib/eslesme.js
const k = (alan, ...degerler) => ({ alan, degerler })
const { sessizUst, ortaUst, yakinlik } = GURULTU_SINIRLARI
const FILTRE_LISTESI = [
  { anahtar: 'basamaksiz', etiket: 'Basamaksız giriş', seviye: 'giris', kosullar: [[k('basamaksiz', 'var')]] },
  { anahtar: 'rampa', etiket: 'Rampa var', seviye: 'giris', kosullar: [[k('rampa_var', 'var')], [k('basamaksiz', 'var')]] },
  {
    anahtar: 'asansor', etiket: 'Asansörle ulaşılabilir', seviye: 'mekan',
    kosullar: [[k('kat', 0)], [k('asansor_var', 'var'), k('asansor_calisiyor', 'evet')]],
  },
  {
    anahtar: 'sessiz', etiket: 'Sessiz', seviye: 'mekan', kosullar: [[k('gurultu_yogun', 'sessiz')]],
    // Sınıra yakın (47–53) ölçüm de Sessiz sayılmaz: yalnızca < 47 dB.
    olcum: { alan: 'gurultu_yogun_db', enFazla: sessizUst - yakinlik, kapsayici: false },
  },
  {
    anahtar: 'orta_gurultu', etiket: 'Orta gürültü', seviye: 'mekan', kosullar: [[k('gurultu_yogun', 'sessiz', 'orta')]],
    // 70 dB "Orta"dır; 67–73 bandı için karar yok, uygulanmaz.
    olcum: { alan: 'gurultu_yogun_db', enFazla: ortaUst, kapsayici: true },
  },
  { anahtar: 'dogal_isik', etiket: 'Doğal ışık', seviye: 'mekan', kosullar: [[k('baskin_isik', 'dogal')]] },
  { anahtar: 'floresan_yok', etiket: 'Açıkta floresan yok', seviye: 'mekan', kosullar: [[k('acik_floresan', 'yok')]] },
  { anahtar: 'seyrek_oturma', etiket: 'Seyrek oturma', seviye: 'mekan', kosullar: [[k('oturma', 'seyrek')]] },
]

// Panelde ve kartta önce gösterilen kriterler: filtrelerin kullandıkları + giriş türü, kapı genişliği, eşik.
export const TEMEL_KRITERLER = [
  'giris_turu', 'basamaksiz', 'esik_cm', 'kapi_genisligi_cm', 'rampa_var',
  'asansor_var', 'asansor_calisiyor', 'gurultu_yogun', 'gurultu_yogun_db', 'baskin_isik', 'acik_floresan', 'oturma', 'mekan_turu',
]

// Tanım tablolarının sütunlarına karşılık gelen tam biçim (aktif, sıra, temel …).
// sira 10'ar artar; araya ekleme ve yer değiştirme kolay olsun.
// duzenlenebilir: ekibin dB ölçümü dışındaki her kriter kullanıcıya açıktır. Canlıda
// kriter_tanimlari.kullanici_duzenleyebilir, panelden yönetilir.
export const KRITERLER = KRITER_LISTESI.map((k, i) => ({
  aciklama: null, birim: null, uygun: null, bagli: null, olcum: false, yalnizEkip: false, kartta: true, secenekler: null, hazirSecenekler: null,
  ...k,
  temel: TEMEL_KRITERLER.includes(k.anahtar),
  duzenlenebilir: !k.yalnizEkip,
  aktif: true,
  sira: k.sira ?? (i + 1) * 10,
}))

export const FILTRELER = FILTRE_LISTESI.map((f, i) => ({ aciklama: null, olcum: null, ...f, aktif: true, sira: (i + 1) * 10 }))

export function olcumCihaziEtiketi(cihaz) {
  return OLCUM_CIHAZLARI.find((c) => c.deger === cihaz)?.etiket ?? null
}

/** Sayı ya da aralığın tamamı önerilen sınırın dışındaysa { enAz } ya da { enFazla } döner, değilse null. */
export function sinirDisi(kriter, deger) {
  if (!kriter.uygun || deger == null || deger === '') return null
  return sinirinDisinda(kriter.uygun, deger)
}

/**
 * Bağlı kriter (ör. rampa durumu) kartta gösterilsin mi? Üst alan bilinen ve
 * eşleşmeyen bir değerse (rampa yok) gizlenir; kendi verisi varsa her zaman gösterilir.
 * oku(alanAdi) → alan satırı ya da null.
 */
export function kriterGorunur(kriter, oku) {
  if (!kriter.bagli) return true
  const kendi = oku(kriter.anahtar)
  if (kendi && kendi.durum !== 'veri_yok') return true
  const ust = oku(kriter.bagli.alan)
  if (!ust || ust.durum === 'veri_yok') return true
  return kriter.bagli.degerler.includes(ust.deger)
}

/**
 * Sayısal gürültü ölçümünün aralığı ve sınıra yakınlığı.
 * yakin: yalnızca Sessiz/Orta sınırının ±3 dB çevresi (47–53) "sınıra yakın" sayılır (2026-11-27 kararı).
 * @returns {{ kategori: 'sessiz'|'orta'|'gurultulu', yakin: 'sessiz_orta'|null } | null}
 */
export function gurultuOlcumu(db) {
  if (db == null || db === '') return null
  const n = Number(db)
  if (Number.isNaN(n)) return null
  const kategori = n < sessizUst ? 'sessiz' : n <= ortaUst ? 'orta' : 'gurultulu'
  const yakin = Math.abs(n - sessizUst) <= yakinlik ? 'sessiz_orta' : null
  return { kategori, yakin }
}

/**
 * Kartta yoğun saat gürültüsünün altında gösterilecek notlar (dB sayısı gösterilmez).
 * kategoriAlan: gurultu_yogun satırı, olcumAlan: gurultu_yogun_db satırı (ya da null).
 * @returns {Array<'bilinmiyor'|'sessiz_orta'|'celiski'|'olcum_teyitsiz'>}
 */
export function gurultuNotlari(kategoriAlan, olcumAlan) {
  const kategoriVar = kategoriAlan && kategoriAlan.durum !== 'veri_yok'
  const olcumVar = olcumAlan && olcumAlan.durum !== 'veri_yok'
  if (!olcumVar) return kategoriVar ? ['bilinmiyor'] : []
  const o = gurultuOlcumu(olcumAlan.deger)
  if (!o) return []
  const notlar = []
  if (olcumAlan.durum !== 'dogrulanmis') notlar.push('olcum_teyitsiz')
  if (o.yakin) notlar.push(o.yakin)
  if (kategoriVar && kategoriAlan.deger !== o.kategori) notlar.push('celiski')
  return notlar
}
