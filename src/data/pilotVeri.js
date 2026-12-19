// Pilot verisi (4. hafta): 9 bina, 14 giriş, 15 mekân. CONTEXT.md §5–§6.
// supabase/pilot.sql bu dosyadan üretilir: `npm run pilot`
//
// KONUMLAR TAHMİNİDİR: binalar kampüs merkezinin çevresine ızgara hâlinde
// yerleştirildi. Ekip, panelin konum seçicisiyle her bina, giriş ve mekânı
// gerçek yerine taşımalıdır (Nergis + saha fotoğrafları).
//
// Yalnızca sahada ekibin topladığı değerler girildi ve "dogrulanmis" sayıldı
// (ekip yerinde kontrolü = doğrulama, SPEC §3). Diğer alanlar boş (veri_yok);
// kalan Saha İnceleme Formu değerleri panelden girilecek.

import { CAMPUS_CENTER } from '../config.js'

const D = 'dogrulanmis'
const SAHA = '2026-11-27T12:00:00+03:00' // saha incelemeleri 23–27 Kasım
const OLCUM_25KAS = '2026-11-25T12:30:00+03:00' // yoğun saat ölçümleri (saat yaklaşık)

const [ME, MB] = CAMPUS_CENTER
// Izgara: satır/sütun başına ~70 m. Tahmini konum.
const yer = (satir, sutun, dy = 0, dx = 0) => [
  +(ME + (satir - 1) * 0.00065 + dy).toFixed(6),
  +(MB + (sutun - 1) * 0.0008 + dx).toFixed(6),
]
const TAHMINI = 'Konum tahmini; panelden düzeltilecek.'

// Tür 'diger' olan spor salonu ve koridorları migration 20261219180000 'spor' / 'koridor' yapar.
const binaTanimlari = [
  { ad: 'Kampüs dış alanı', konum: yer(0, 0), girisler: ['Erkilet güvenlik girişi', 'Sümer güvenlik girişi'], mekanlar: [] },
  { ad: 'Laboratuvar Binası', konum: yer(0, 1), girisler: ['Ana giriş'], mekanlar: [['Lab koridorları / asansör holü', 'diger', 0]] },
  { ad: 'Fitness Center', konum: yer(0, 2), girisler: ['Ana giriş'], mekanlar: [['Antrenman salonu', 'diger', 0]] },
  {
    ad: 'Cumhurbaşkanlığı Müzesi ve Kütüphanesi', konum: yer(1, 0), girisler: ['Ana giriş'],
    mekanlar: [['Okuma kütüphanesi', 'kutuphane', 0]],
  },
  {
    ad: 'The House Cafe', konum: yer(1, 1), girisler: ['Ana giriş (müze tarafı)'],
    mekanlar: [['İç salon', 'kafe', 0], ['Teras', 'kafe', 0]],
  },
  {
    ad: 'Çelik', konum: yer(1, 2), notlar: 'A blok = kütüphane, B blok.', girisler: ['Ana giriş'],
    mekanlar: [
      ['Kütüphane – okuma salonu (A blok)', 'kutuphane', 0],
      ['Kütüphane – grup çalışma odaları (A blok)', 'calisma_salonu', 1],
      ['Ortak çalışma koridoru (B blok)', 'calisma_salonu', 0],
    ],
  },
  { ad: 'Starbucks', konum: yer(2, 0), girisler: ['Ana giriş'], mekanlar: [['İç alan', 'kafe', 0]] },
  {
    ad: 'Ana Fabrika', konum: yer(2, 1), girisler: ['Orta giriş', 'Mobil Cafe girişi', 'Yemekhane girişi (QR turnike)'],
    mekanlar: [['Koridorlar A–F', 'diger', 0], ['Öğrenci çalışma alanı', 'calisma_salonu', 0], ['Yemekhane', 'yemekhane', 0]],
  },
  {
    ad: 'Büyük Ambar', konum: yer(2, 2),
    girisler: ['Doğu girişi', 'Güneybatı girişi', 'Yemekhane girişi (çorba istasyonu)'],
    mekanlar: [['Öğrenci çalışma alanı', 'calisma_salonu', 1], ['Gençlik Fabrikası', 'diger', 0], ['Yemekhane', 'yemekhane', 0]],
  },
]

const binalar = []
const girisler = []
const mekanlar = []
const girisId = {} // 'Bina|Giriş' → id
const mekanId = {} // 'Bina|Mekân' → id

binaTanimlari.forEach((b, i) => {
  const id = i + 1
  const [enlem, boylam] = b.konum
  binalar.push({ id, ad: b.ad, enlem, boylam, notlar: [b.notlar, TAHMINI].filter(Boolean).join(' '), olusturma: SAHA })
  b.girisler.forEach((ad, j) => {
    const gid = girisler.length + 1
    girisId[`${b.ad}|${ad}`] = gid
    girisler.push({ id: gid, bina_id: id, ad, enlem: +(enlem - 0.00018).toFixed(6), boylam: +(boylam + (j - 1) * 0.00018).toFixed(6), olusturma: SAHA })
  })
  b.mekanlar.forEach(([ad, tur, kat], j) => {
    const mid = mekanlar.length + 1
    mekanId[`${b.ad}|${ad}`] = mid
    mekanlar.push({
      id: mid, bina_id: id, ad, tur, kat,
      enlem: +(enlem + 0.00012).toFixed(6), boylam: +(boylam + (j - 1) * 0.00016).toFixed(6), foto_url: null, olusturma: SAHA,
    })
  })
})

let alanId = 0
const alanlar = []
function a(nesne_turu, nesne_id, alan_adi, deger, ek = {}) {
  if (nesne_id == null) throw new Error(`Bilinmeyen nesne: ${alan_adi}`)
  alanId += 1
  alanlar.push({
    id: alanId, nesne_turu, nesne_id, alan_adi, deger, durum: D, kaynak: 'ekip',
    olcum_zamani: ek.olcum_zamani ?? null, olcum_cihazi: ek.olcum_cihazi ?? null, guncelleme: SAHA,
  })
}
const giris = (bina, ad, degerler) => Object.entries(degerler).forEach(([k, v]) => a('giris', girisId[`${bina}|${ad}`], k, v))
const mekan = (bina, ad, degerler, ek) => Object.entries(degerler).forEach(([k, v]) => a('mekan', mekanId[`${bina}|${ad}`], k, v, ek?.[k]))
// Gürültü ölçümü: kategori + dB (dB kartta görünmez, yalnızca filtrede kullanılır).
const NIOSH = (olcum_zamani) => ({ olcum_cihazi: 'ipad_niosh', olcum_zamani })
const gurultu = (bina, ad, kategori, db, zaman) =>
  mekan(bina, ad, { gurultu_yogun: kategori, gurultu_yogun_db: db }, { gurultu_yogun: NIOSH(zaman), gurultu_yogun_db: NIOSH(zaman) })

// Çelik – Ana giriş (Saha İnceleme Formu, Bölüm A)
giris('Çelik', 'Ana giriş', {
  giris_turu: 'ana', basamaksiz: 'var', esik_cm: '0.8', kapi_genisligi_cm: '120', kapi_tipi: 'otomatik', kapi_acilma: 'kolay',
  acik_saatler: 'Hafta içi 08:00–22:00', rampa_var: 'var', rampa_genislik_cm: '130', rampa_egim_yuzde: '6',
})

// Çelik – Kütüphane okuma salonu (Bölüm B). Kat 0 → asansör gerekmiyor.
mekan('Çelik', 'Kütüphane – okuma salonu (A blok)', {
  asansor_var: 'gerek_yok', gurultu_sakin: 'sessiz', muzik: 'yok', baskin_isik: 'dogal', acik_floresan: 'yok',
  oturma: 'seyrek', mobilya_duzeni: 'acik', sessiz_alan: 'var', alternatif_oturma: 'var', erisilebilir_wc: 'var',
})

// Gürültü ölçümleri (Ali, yoğun saat)
gurultu('Çelik', 'Kütüphane – okuma salonu (A blok)', 'sessiz', '46.1', OLCUM_25KAS)
gurultu('Çelik', 'Ortak çalışma koridoru (B blok)', 'orta', '67.9', OLCUM_25KAS)
gurultu('Ana Fabrika', 'Koridorlar A–F', 'orta', '68.2', OLCUM_25KAS)
// TODO(Ali): Müze ölçümünün tarihi teyit edilince olcum_zamani panelden girilsin.
gurultu('Cumhurbaşkanlığı Müzesi ve Kütüphanesi', 'Okuma kütüphanesi', 'sessiz', '44.2', null)

export const pilotVeri = { binalar, girisler, mekanlar, alanlar, bildirimler: [], teyitler: [], hata_bildirimleri: [] }
