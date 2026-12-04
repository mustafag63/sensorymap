import { describe, expect, it } from 'vitest'
import { pilotVeri } from './pilotVeri.js'
import { VARSAYILAN_TANIMLAR as T } from '../lib/tanimlar.js'
import { dizinOlustur } from '../lib/dizin.js'
import { mekanEslesmesi } from '../lib/eslesme.js'

const { binalar, girisler, mekanlar, alanlar } = pilotVeri
const dizin = dizinOlustur(pilotVeri)
const mekanAdi = (bina, ad) => mekanlar.find((m) => m.ad === ad && binalar.find((b) => b.id === m.bina_id).ad === bina)
const sonuc = (bina, ad, filtreler) => mekanEslesmesi(mekanAdi(bina, ad), filtreler, dizin, T).sonuc

describe('pilot verisi (CONTEXT §5–§6)', () => {
  it('9 bina, 14 giriş, 15 mekân', () => {
    expect([binalar.length, girisler.length, mekanlar.length]).toEqual([9, 14, 15])
  })

  it('kat 1 olan mekânlar yalnızca Çelik grup çalışma odaları ve Büyük Ambar çalışma alanı', () => {
    expect(mekanlar.filter((m) => m.kat === 1).map((m) => m.ad).sort()).toEqual(
      ['Kütüphane – grup çalışma odaları (A blok)', 'Öğrenci çalışma alanı'].sort(),
    )
  })

  it('her alan değeri kriter listesine uygun ve tekil', () => {
    for (const a of alanlar) expect(T.gecerliDeger(a.nesne_turu, a.alan_adi, a.deger), `${a.alan_adi}=${a.deger}`).toBe(true)
    const anahtarlar = alanlar.map((a) => `${a.nesne_turu}|${a.nesne_id}|${a.alan_adi}`)
    expect(new Set(anahtarlar).size).toBe(anahtarlar.length)
  })

  it('Çelik okuma salonu: basamaksız + sessiz (46,1 dB) + doğal ışık + seyrek → Uygun', () => {
    expect(sonuc('Çelik', 'Kütüphane – okuma salonu (A blok)', ['basamaksiz', 'sessiz', 'dogal_isik', 'seyrek_oturma'])).toBe('uygun')
  })

  it('Müze okuma kütüphanesi 44,2 dB → Sessiz', () => {
    expect(sonuc('Cumhurbaşkanlığı Müzesi ve Kütüphanesi', 'Okuma kütüphanesi', ['sessiz'])).toBe('uygun')
  })

  it('67,9 ve 68,2 dB → Orta gürültüde Uygun, Sessizde Uygun değil', () => {
    for (const [b, m] of [['Çelik', 'Ortak çalışma koridoru (B blok)'], ['Ana Fabrika', 'Koridorlar A–F']]) {
      expect(sonuc(b, m, ['orta_gurultu'])).toBe('uygun')
      expect(sonuc(b, m, ['sessiz'])).toBe('uygun_degil')
    }
  })

  it('verisi girilmemiş mekân hiçbir filtrede Uygun görünmez', () => {
    expect(sonuc('Starbucks', 'İç alan', ['sessiz'])).toBe('eksik')
    expect(sonuc('Büyük Ambar', 'Öğrenci çalışma alanı', ['asansor'])).toBe('eksik')
  })
})
