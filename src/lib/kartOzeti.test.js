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
    // + mekân fiziksel temel: asansör, çalışıyor (asansör bilinmiyor → bağlı alan görünür) = 2
    // + duyusal temel: gürültü, ışık, floresan, oturma = 4, + müzik = 1
    expect(t.girisler.map((g) => g.kriterler.temel.length + g.kriterler.diger.length)).toEqual([6, 5])
    expect(t.satir).toBe(11 + 2 + 5)
  })
})
