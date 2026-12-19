import { describe, expect, it } from 'vitest'
import { dizinOlustur } from './dizin.js'
import { dogrulanmisBilgiVar, girisOzeti, katOzeti, ortamOzeti, tumBilgiler } from './kartOzeti.js'

const D = 'dogrulanmis'
const T = 'teyitsiz'

// Bina 1, girişler 1–2, mekân 1 (kat verilebilir); alanlar: [nesne_turu, nesne_id, alan_adi, deger, durum]
function kur(alanlar = [], { kat = 1, girisler = [1, 2] } = {}) {
  const dizin = dizinOlustur({
    binalar: [{ id: 1, ad: 'B' }],
    girisler: girisler.map((id) => ({ id, bina_id: 1, ad: `G${id}` })),
    mekanlar: [{ id: 1, bina_id: 1, ad: 'M', tur: 'kafe', kat }],
    alanlar: alanlar.map(([nesne_turu, nesne_id, alan_adi, deger, durum]) => ({ nesne_turu, nesne_id, alan_adi, deger, durum })),
  })
  return { dizin, mekan: dizin.mekan(1) }
}
const giris = (...a) => girisOzeti(kur(...a).mekan, kur(...a).dizin)
const kat = (...a) => katOzeti(kur(...a).mekan, kur(...a).dizin)
const ortam = (...a) => ortamOzeti(kur(...a).mekan, kur(...a).dizin)

describe('giriş satırı (girisSirasi.js önerilen giriş)', () => {
  it('doğrulanmış basamaksız giriş → ✓ basamaksız, rampalıdan önce', () => {
    const o = giris([['giris', 2, 'rampa_var', 'var', D], ['giris', 2, 'basamaksiz', 'var', D]])
    expect(o).toMatchObject({ durum: 'dogrulandi', tur: 'basamaksiz' })
    expect(o.giris.ad).toBe('G2')
  })

  it('yalnızca doğrulanmış rampa → ✓ rampa', () => {
    expect(giris([['giris', 1, 'rampa_var', 'var', D]])).toMatchObject({ durum: 'dogrulandi', tur: 'rampa' })
  })

  it('teyitsiz basamaksız asla ✓ değil → ?', () => {
    expect(giris([['giris', 1, 'basamaksiz', 'var', T]])).toMatchObject({ durum: 'teyitsiz', tur: null })
  })

  it('tüm girişlerde doğrulanmış "yok" → ✗', () => {
    const yok = [1, 2].flatMap((id) => [['giris', id, 'basamaksiz', 'yok', D], ['giris', id, 'rampa_var', 'yok', D]])
    expect(giris(yok).durum).toBe('uygun_degil')
  })

  it('giriş verisi ya da girişi yoksa → bilgi yok', () => {
    expect(giris().durum).toBe('bilgi_yok')
    expect(giris([], { girisler: [] }).durum).toBe('bilgi_yok')
  })
})

describe('kat erişimi satırı', () => {
  it('giriş katı → ✓ (kat ekip verisi)', () => {
    expect(kat([], { kat: 0 })).toMatchObject({ durum: 'dogrulandi', tur: 'giris_kati' })
  })

  it('üst kat, asansör var ve çalışıyor (doğrulanmış) → ✓', () => {
    expect(kat([['mekan', 1, 'asansor_var', 'var', D], ['mekan', 1, 'asansor_calisiyor', 'evet', D]]).durum).toBe('dogrulandi')
  })

  it('asansör çalışıyor teyitsiz → ?', () => {
    expect(kat([['mekan', 1, 'asansor_var', 'var', D], ['mekan', 1, 'asansor_calisiyor', 'evet', T]]).durum).toBe('teyitsiz')
  })

  it('asansör çalışmıyor (doğrulanmış) → ✗; veri yok → bilgi yok', () => {
    expect(kat([['mekan', 1, 'asansor_var', 'var', D], ['mekan', 1, 'asansor_calisiyor', 'hayir', D]]).durum).toBe('uygun_degil')
    expect(kat().durum).toBe('bilgi_yok')
  })
})

describe('ortam satırı', () => {
  it('doğrulanmış gürültü + ışık + oturma → ✓, üç parça', () => {
    const o = ortam([['mekan', 1, 'gurultu_yogun', 'sessiz', D], ['mekan', 1, 'baskin_isik', 'dogal', D], ['mekan', 1, 'oturma', 'seyrek', D]])
    expect(o.durum).toBe('dogrulandi')
    expect(o.parcalar.map((p) => [p.alan, p.deger])).toEqual([['gurultu_yogun', 'sessiz'], ['baskin_isik', 'dogal'], ['oturma', 'seyrek']])
    const f = ortam([['mekan', 1, 'acik_floresan', 'yok', D]])
    expect(f.parcalar.map((p) => p.alan)).toEqual(['acik_floresan'])
  })

  it('bir parça teyitsizse satır ? olur', () => {
    expect(ortam([['mekan', 1, 'gurultu_yogun', 'sessiz', D], ['mekan', 1, 'oturma', 'seyrek', T]]).durum).toBe('teyitsiz')
  })

  it('doğrulanmış ölçüm kategoriyle çelişirse ölçümün aralığı; sınıra yakın işaretlenir', () => {
    const o = ortam([['mekan', 1, 'gurultu_yogun', 'sessiz', D], ['mekan', 1, 'gurultu_yogun_db', '49', D]])
    expect(o.parcalar[0]).toMatchObject({ deger: 'sessiz', sinirYakin: true, durum: 'dogrulanmis' })
    const c = ortam([['mekan', 1, 'gurultu_yogun', 'sessiz', D], ['mekan', 1, 'gurultu_yogun_db', '60', D]])
    expect(c.parcalar[0]).toMatchObject({ deger: 'orta', durum: 'dogrulanmis' })
  })

  it('ölçüm teyitsizse doğrulanmış kategori de ✓ sayılmaz', () => {
    const o = ortam([['mekan', 1, 'gurultu_yogun', 'sessiz', D], ['mekan', 1, 'gurultu_yogun_db', '42', T]])
    expect(o.durum).toBe('teyitsiz')
  })

  it('veri yoksa bilgi yok', () => {
    expect(ortam().durum).toBe('bilgi_yok')
  })
})

describe('sayılar', () => {
  it('hiç doğrulanmış bilgi yok: teyitsiz değerler sayılmaz, kat sayılmaz', () => {
    const { dizin, mekan } = kur([['mekan', 1, 'oturma', 'seyrek', T], ['giris', 1, 'basamaksiz', 'var', T]], { kat: 0 })
    expect(dogrulanmisBilgiVar(mekan, dizin)).toBe(false)
    const b = kur([['giris', 2, 'esik_cm', '1', D]])
    expect(dogrulanmisBilgiVar(b.mekan, b.dizin)).toBe(true)
  })

  it('tüm bilgiler: temel kriterler boşken de, temel olmayanlar yalnızca verisi varsa; dB sayılmaz', () => {
    const { dizin, mekan } = kur([
      ['giris', 1, 'kapi_tipi', 'elle', D], // temel değil, veri var → sayılır
      ['mekan', 1, 'gurultu_yogun_db', '42', D], // kartta gösterilmez
      ['mekan', 1, 'muzik', 'yok', D], // temel değil, veri var
    ])
    const t = tumBilgiler(mekan, dizin)
    // giriş başına 5 temel (giriş türü, basamaksız, eşik, kapı genişliği, rampa) × 2 giriş + 1 (kapı tipi)
    // + mekân fiziksel temel: asansör, çalışıyor (asansör bilinmiyor → bağlı alan görünür) = 2, + mekân türü = 1
    // + duyusal temel: gürültü, ışık, floresan, oturma = 4, + müzik = 1
    expect(t.girisler.map((g) => g.kriterler.temel.length + g.kriterler.diger.length)).toEqual([6, 5])
    expect(t.satir).toBe(11 + 3 + 5)
  })
})

describe('"Gitmeden önce" yardımcıları', () => {
  it('gürültü: yoğun saat (ölçüm kuralıyla) ve sakin saat', async () => {
    const { gurultuZamanlari } = await import('./kartOzeti.js')
    const { dizin, mekan } = kur([['mekan', 1, 'gurultu_yogun', 'orta', D], ['mekan', 1, 'gurultu_yogun_db', '74', D], ['mekan', 1, 'gurultu_sakin', 'sessiz', T]])
    const g = gurultuZamanlari(mekan, dizin)
    expect(g.yogun).toMatchObject({ deger: 'gurultulu', durum: 'dogrulanmis' }) // sayı esas
    expect(g.sakin).toEqual({ deger: 'sessiz', durum: 'teyitsiz' })
    expect(gurultuZamanlari(kur().mekan, kur().dizin)).toEqual({ yogun: null, sakin: null })
  })

  it('kapı ve eşik ölçüleri; yol tarifi adresi yürüyüş modunda', async () => {
    const { girisOlculeri, yolTarifiAdresi } = await import('./kartOzeti.js')
    const { dizin } = kur([['giris', 1, 'kapi_genisligi_cm', '85', D]])
    const o = girisOlculeri({ id: 1 }, dizin)
    expect(o.kapi).toMatchObject({ deger: '85' })
    expect(o.esik).toBeNull()
    expect(yolTarifiAdresi({ enlem: 38.7, boylam: 35.47 })).toBe('https://www.google.com/maps/dir/?api=1&destination=38.7,35.47&travelmode=walking')
    expect(yolTarifiAdresi({})).toBeNull()
  })

  it('değerin kaynağı ve doğrulama özeti (kim, en son ne zaman)', async () => {
    const { degerKaynagi, dogrulamaOzeti } = await import('./kartOzeti.js')
    expect(degerKaynagi({ durum: D, kaynak: 'ekip' })).toBe('ekip_yerinde')
    expect(degerKaynagi({ durum: D, kaynak: 'kullanici' })).toBe('kullanici_teyit')
    expect(degerKaynagi({ durum: T, kaynak: 'ekip' })).toBe('ekip_girdi')
    expect(degerKaynagi({ durum: T, kaynak: 'kullanici' })).toBe('kullanici_bildirdi')
    expect(degerKaynagi({ durum: 'veri_yok' })).toBeNull()
    const veri = [
      ['giris', 1, 'basamaksiz', 'var', D],
      ['mekan', 1, 'oturma', 'seyrek', T],
    ]
    const { dizin, mekan } = kur(veri)
    dizin.alanlar[0].kaynak = 'ekip'
    dizin.alanlar[0].guncelleme = '2026-11-27T09:00:00Z'
    expect(dogrulamaOzeti(mekan, dizin)).toEqual({ ekip: true, kullanici: false, son: '2026-11-27T09:00:00Z' })
    expect(dogrulamaOzeti(kur([['mekan', 1, 'oturma', 'seyrek', T]]).mekan, kur([['mekan', 1, 'oturma', 'seyrek', T]]).dizin)).toBeNull()
  })
})
