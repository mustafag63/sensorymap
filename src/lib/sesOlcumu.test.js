import { describe, expect, it } from 'vitest'
import { frekansAgirligi, kayitliIleKarsilastir, olcumKategorisi, yaklasikDb } from './sesOlcumu.js'

describe('ses ölçümü kategorisi (yalnızca kategori; 47–53 sınıra yakın)', () => {
  it.each([
    [46.9, 'sessiz', false],
    [47, 'sessiz', true],
    [49.9, 'sessiz', true],
    [50, 'orta', true],
    [53, 'orta', true],
    [53.1, 'orta', false],
    [70, 'orta', false], // 70,0 = Orta; 67–73 bandı uygulanmaz
    [70.1, 'gurultulu', false],
  ])('%s → %s, sınıra yakın: %s', (db, kategori, sinirYakin) => {
    expect(olcumKategorisi(db)).toEqual({ kategori, sinirYakin })
  })

  it('geçersiz değer → null', () => {
    expect(olcumKategorisi(null)).toBeNull()
    expect(olcumKategorisi(Number.NaN)).toBeNull()
  })
})

describe('yaklaşık düzey', () => {
  it('tam ölçek sinüs (ortalama kare 0,5) ≈ -3 dBFS + fark', () => {
    expect(yaklasikDb(0.5 * 1000, 1000, 94)).toBeCloseTo(90.99, 1)
  })

  it('sessizlik sonsuza gitmez', () => {
    expect(Number.isFinite(yaklasikDb(0, 1000))).toBe(true)
  })

  it('frekans ağırlığı 1 kHz\'te normalize', () => {
    const { filtreler, kazanc } = frekansAgirligi(48000)
    expect(filtreler).toHaveLength(6)
    expect(kazanc).toBeGreaterThan(0)
  })
})

describe('kayıtlı kategoriyle karşılaştırma', () => {
  it('aynı / farklı / kayıt yok', () => {
    expect(kayitliIleKarsilastir('orta', { deger: 'orta', durum: 'dogrulanmis' })).toBe('ayni')
    expect(kayitliIleKarsilastir('sessiz', { deger: 'orta', durum: 'teyitsiz' })).toBe('farkli')
    expect(kayitliIleKarsilastir('sessiz', null)).toBe('kayit_yok')
  })
})
