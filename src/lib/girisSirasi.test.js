import { describe, expect, it } from 'vitest'
import { dizinOlustur } from './dizin.js'
import { girisleriSirala } from './girisSirasi.js'
import { ornekVeri } from '../data/ornekVeri.js'

const D = 'dogrulanmis'
const T = 'teyitsiz'

function sirala(alanlar, girisSayisi = 3) {
  const girisler = Array.from({ length: girisSayisi }, (_, i) => ({ id: i + 1, bina_id: 1, ad: `G${i + 1}` }))
  const dizin = dizinOlustur({
    girisler,
    alanlar: alanlar.map(([nesne_id, alan_adi, deger, durum]) => ({ nesne_turu: 'giris', nesne_id, alan_adi, deger, durum })),
  })
  return girisleriSirala(girisler, dizin)
}

describe('önerilen giriş sırası (2026-11-27: rampa yalnızca var / yok)', () => {
  it('doğrulanmış basamaksız → doğrulanmış rampalı → diğerleri', () => {
    const s = sirala([
      [1, 'rampa_var', 'var', D],
      [3, 'basamaksiz', 'var', D],
    ])
    expect(s.map((x) => x.giris.id)).toEqual([3, 1, 2])
    expect(s.map((x) => x.onerilen)).toEqual([true, false, false])
  })

  it('teyitsiz basamaksız ya da teyitsiz rampa öne geçmez; grup içinde sıra korunur', () => {
    const s = sirala([
      [1, 'basamaksiz', 'var', T],
      [2, 'rampa_var', 'var', T],
    ])
    expect(s.map((x) => x.giris.id)).toEqual([1, 2, 3])
    expect(s.map((x) => x.sira)).toEqual([2, 2, 2])
  })

  it('doğrulanmış basamaksız ya da doğrulanmış rampalı giriş yoksa hiçbir giriş önerilmez', () => {
    const s = sirala([
      [1, 'basamaksiz', 'var', T],
      [2, 'rampa_var', 'yok', D],
      [3, 'kapi_tipi', 'otomatik', D],
    ])
    expect(s.some((x) => x.onerilen)).toBe(false)
  })

  it('yalnızca rampalı giriş varsa o önerilir', () => {
    const s = sirala([[2, 'rampa_var', 'var', D]])
    expect(s.map((x) => [x.giris.id, x.onerilen])).toEqual([[2, true], [1, false], [3, false]])
  })

  it('rampa genişliği ve eğimi sırayı etkilemez (dar rampa da rampalı sayılır)', () => {
    const s = sirala([[2, 'rampa_var', 'var', D], [2, 'rampa_genislik_cm', '80', D], [2, 'rampa_egim_yuzde', '12', D]])
    expect(s[0]).toMatchObject({ giris: { id: 2 }, sira: 1, onerilen: true })
  })

  it('hiç veri olmayan binada önerilen giriş yok', () => {
    expect(sirala([]).some((x) => x.onerilen)).toBe(false)
  })

  it('örnek veride Ana Bina için Kuzey kapısı önerilir, Güney kapısı (rampalı) ikinci sırada', () => {
    const dizin = dizinOlustur(ornekVeri)
    const s = girisleriSirala(dizin.girisleri(1), dizin)
    expect(s[0]).toMatchObject({ giris: { id: 1 }, onerilen: true })
    expect(s[1]).toMatchObject({ giris: { id: 2 }, sira: 1, onerilen: false })
  })

  it('örnek veride Kafe Binası için önerilen giriş yok (bilgiler teyitsiz)', () => {
    const dizin = dizinOlustur(ornekVeri)
    expect(girisleriSirala(dizin.girisleri(2), dizin).some((x) => x.onerilen)).toBe(false)
  })
})
