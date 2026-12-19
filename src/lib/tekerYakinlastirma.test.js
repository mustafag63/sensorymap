// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { tekerSayaci } from './tekerYakinlastirma.js'

const toplam = (olaylar) => {
  const say = tekerSayaci()
  return olaylar.map(say).reduce((a, b) => a + b, 0)
}
const akis = (n, piksel, aralik = 16, ek = {}) => Array.from({ length: n }, (_, i) => ({ piksel, an: i * aralik, ...ek }))

describe('tekerlekle yakınlaştırma', () => {
  it('tek tık bir seviye; yön doğru', () => {
    expect(toplam([{ piksel: -120, an: 0 }])).toBe(1)
    expect(toplam([{ piksel: 4, an: 0 }])).toBe(-1)
    expect(toplam([{ piksel: 0, an: 0 }])).toBe(0)
  })
  it('kısa trackpad hareketi (20 olay) yalnızca bir seviye', () => expect(toplam(akis(20, -12))).toBe(1))
  it('sert savurma ve ataleti (1 sn, 1800 px) en çok üç seviye', () => {
    const n = toplam(akis(60, -30))
    expect(n).toBeGreaterThan(1)
    expect(n).toBeLessThanOrEqual(3)
  })
  it('ayrı ayrı tıkların her biri bir seviye', () => expect(toplam(akis(3, -120, 250))).toBe(3))
  it('yön değişince hemen karşılık verir', () => expect(toplam([{ piksel: -120, an: 0 }, { piksel: 120, an: 50 }])).toBe(0))
  it('kıstırma küçük adımlarla da ilerler', () => expect(toplam(akis(60, -3, 16, { kistirma: true }))).toBe(2))
})
