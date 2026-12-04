import { describe, expect, it } from 'vitest'
import { FILTRELER, KRITERLER } from '../data/kriterler.js'
import { VARSAYILAN_TANIMLAR as T } from './tanimlar.js'
import { degisiklikOzeti, filtreCumlesi } from './tanimMetinleri.js'

const filtre = (a) => FILTRELER.find((f) => f.anahtar === a)

describe('filtre cümlesi', () => {
  it('VEYA ile alternatifler', () => {
    expect(filtreCumlesi(filtre('rampa'), T)).toBe('Rampa: Var VEYA Basamaksız giriş: Var')
  })
  it('VE koşulları parantezle; kat koşulu', () => {
    expect(filtreCumlesi(filtre('asansor'), T)).toBe('Kat: 0 VEYA (Asansör: Var ve Asansör çalışıyor mu: Evet)')
  })
  it('birden çok değer "ya da"; ölçüm kuralı sonda', () => {
    expect(filtreCumlesi(filtre('orta_gurultu'), T)).toBe(
      'Gürültü (yoğun saat): Sessiz ya da Orta · Ölçüm doğrulanmışsa: Gürültü ölçümü (yoğun saat) ≤ 70 dB',
    )
    expect(filtreCumlesi(filtre('sessiz'), T)).toMatch(/< 47 dB$/)
  })
})

describe('değişiklik özeti', () => {
  const k = KRITERLER.find((x) => x.anahtar === 'baskin_isik')
  it('değişen alanlar eski → yeni', () => {
    const yeni = { ...k, etiket: 'Işık', temel: false }
    expect(degisiklikOzeti({ tablo: 'kriter_tanimlari', eski: k, yeni }, T)).toBe('ad: Baskın ışık → Işık; temel: evet → hayır')
  })
  it('eklemede özet yok', () => {
    expect(degisiklikOzeti({ tablo: 'kriter_tanimlari', eski: null, yeni: k }, T)).toBe('')
  })
  it('filtre koşulları cümle olarak', () => {
    const f = filtre('dogal_isik')
    const yeni = { ...f, kosullar: [[{ alan: 'baskin_isik', degerler: ['dogal', 'led'] }]] }
    expect(degisiklikOzeti({ tablo: 'filtre_tanimlari', eski: f, yeni }, T)).toBe(
      'koşullar: Baskın ışık: Ağırlıklı doğal → Baskın ışık: Ağırlıklı doğal ya da LED',
    )
  })
})
