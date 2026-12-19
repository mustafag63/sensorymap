import { describe, expect, it } from 'vitest'
import { dizinOlustur } from './dizin.js'
import { sonuclariGrupla } from './eslesme.js'
import { amacaGore, kisiselSirala, siralamaTuru, turuUyar } from './kisiselSira.js'

const D = 'dogrulanmis'
const T = 'teyitsiz'
const kur = (mekanlar, alanlar, anlik = []) =>
  dizinOlustur({
    binalar: [{ id: 1, ad: 'B' }],
    mekanlar: mekanlar.map(([id, ad, tur = 'diger']) => ({ id, bina_id: 1, ad, tur, kat: 1 })),
    alanlar: alanlar.map(([nesne_id, alan_adi, deger, durum, onceki_deger = null]) => ({ nesne_turu: 'mekan', nesne_id, alan_adi, deger, durum, onceki_deger })),
    topluluk: { alanlar: [], etiketler: [], geri_bildirim: [], anlik },
  })
const sirala = (d, filtreler, amac = null) => {
  const ham = sonuclariGrupla(d.mekanlar, filtreler, d, d.tanim)
  const s = kisiselSirala(ham, { amac, dizin: d })
  // Hiçbir öğe bölüm değiştirmez.
  for (const g of Object.keys(ham)) expect(s[g].map((o) => o.mekan.id).sort()).toEqual(ham[g].map((o) => o.mekan.id).sort())
  return Object.fromEntries(Object.entries(s).map(([g, l]) => [g, l.map((o) => o.mekan.ad)]))
}
const simdi = (mekan_id, deger) => ({ mekan_id, tur: 'gurultu', deger, kisi: 1, son: '2026-12-19T10:00:00Z', benim: false })

describe('bölüm içi sıra', () => {
  it('1. türü uyan önce, ihtiyacı daha az karşılansa bile; Fark etmez etkisiz', () => {
    const d = kur([[1, 'A'], [2, 'B', 'kutuphane']], [[1, 'oturma', 'seyrek', D]])
    expect(sirala(d, ['seyrek_oturma', 'dogal_isik'], 'ders').eksik).toEqual(['B', 'A'])
    expect(sirala(d, ['seyrek_oturma', 'dogal_isik'], 'farketmez').eksik).toEqual(['A', 'B'])
    expect(sirala(d, ['seyrek_oturma', 'dogal_isik']).eksik).toEqual(['A', 'B'])
  })
  it('2. doğrulanmış karşılananı çok olan önce; doğrulanmamış sayılmaz', () => {
    const d = kur([[1, 'A'], [2, 'B']], [[1, 'oturma', 'seyrek', T], [1, 'acik_floresan', 'yok', T], [2, 'oturma', 'seyrek', D]])
    expect(sirala(d, ['seyrek_oturma', 'floresan_yok']).eksik).toEqual(['B', 'A'])
  })
  it('3. karşılanan eşitse doğrulanmamış / bilgisi olmayanı az olan önce', () => {
    // İkisi de Uygun değil, karşılanan 0: A'da 1 hayır + 1 bilgi yok, B'de 2 hayır.
    const d = kur([[1, 'A'], [2, 'B']], [[1, 'oturma', 'sik', D], [2, 'oturma', 'sik', D], [2, 'acik_floresan', 'var', D]])
    expect(sirala(d, ['seyrek_oturma', 'floresan_yok']).uygun_degil).toEqual(['B', 'A'])
  })
  it('4. Sessiz seçiliyse şu an sessiz olan önce; bölümü değiştirmez, Sessiz seçili değilse etkisiz', () => {
    const d = kur([[1, 'A'], [2, 'B']], [[1, 'oturma', 'seyrek', D], [2, 'oturma', 'seyrek', D]], [simdi(2, 'sessiz'), simdi(1, 'gurultulu')])
    expect(sirala(d, ['sessiz'])).toEqual({ uygun: [], eksik: ['B', 'A'], uygun_degil: [] })
    expect(sirala(d, ['seyrek_oturma']).uygun).toEqual(['A', 'B'])
  })
  it('5. ad, Türkçe alfabeyle', () => expect(sirala(kur([[1, 'Depo'], [2, 'Çay'], [3, 'Cami']], []), ['sessiz']).eksik).toEqual(['Cami', 'Çay', 'Depo']))
})

describe('mekân türü', () => {
  it('doğrulanmamış tür değişikliği sıralamada sayılmaz, önceki tür geçerli kalır', () => {
    const d = kur([[1, 'A', 'kafe']], [[1, 'mekan_turu', 'kutuphane', T, 'kafe']])
    expect(siralamaTuru(d.mekan(1), d)).toBe('kafe')
    expect(turuUyar(d.mekan(1), 'ders', d)).toBe(false)
    const d2 = kur([[1, 'A', 'kafe']], [[1, 'mekan_turu', 'kutuphane', D]])
    expect(turuUyar(d2.mekan(1), 'ders', d2)).toBe(true)
    expect(turuUyar(d2.mekan(1), 'farketmez', d2)).toBeNull()
  })
  it('Yemek yemekhaneyi ve kafeyi, Kahve yalnızca kafeyi öne alır', () => {
    const d = kur([[1, 'Y', 'yemekhane'], [2, 'K', 'kafe'], [3, 'A', 'kutuphane']], [])
    expect(amacaGore(d.mekanlar, 'yemek', d).uyan.map((m) => m.ad)).toEqual(['K', 'Y'])
    expect(amacaGore(d.mekanlar, 'kahve', d).uyan.map((m) => m.ad)).toEqual(['K'])
  })
  it('ihtiyaç yokken: türü uyanlar önce, ikisi de ada göre', () => {
    const d = kur([[1, 'Z', 'kafe'], [2, 'A', 'kutuphane'], [3, 'B', 'kafe']], [])
    const g = amacaGore(d.mekanlar, 'kahve', d)
    expect([g.uyan.map((m) => m.ad), g.diger.map((m) => m.ad)]).toEqual([['B', 'Z'], ['A']])
    expect(amacaGore(d.mekanlar, 'farketmez', d)).toBeNull()
    expect(amacaGore(d.mekanlar, null, d)).toBeNull()
  })
})
