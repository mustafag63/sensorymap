import { describe, expect, it } from 'vitest'
import { dizinOlustur } from './dizin.js'
import { sonuclariGrupla } from './eslesme.js'
import { sonuclariSirala } from './ihtiyac.js'
import { VARSAYILAN_TANIMLAR as TANIM } from './tanimlar.js'
import { mekanAra, oneriler, sadelestir } from './arama.js'

const D = 'dogrulanmis'
const dizin = dizinOlustur({
  binalar: [
    { id: 1, ad: 'Çelik' },
    { id: 2, ad: 'Büyük Ambar' },
    { id: 3, ad: 'Starbucks' },
  ],
  girisler: [
    { id: 1, bina_id: 1, ad: 'Ana giriş' },
    { id: 2, bina_id: 2, ad: 'Yemekhane girişi (çorba istasyonu)' },
    { id: 3, bina_id: 3, ad: 'Ana giriş' },
  ],
  mekanlar: [
    { id: 1, bina_id: 1, ad: 'Kütüphane – okuma salonu (A blok)', tur: 'kutuphane', kat: 0 },
    { id: 2, bina_id: 1, ad: 'Kütüphane – grup çalışma odaları', tur: 'kutuphane', kat: 1 },
    { id: 3, bina_id: 2, ad: 'Yemekhane', tur: 'yemekhane', kat: 0 },
    { id: 4, bina_id: 2, ad: 'Öğrenci çalışma alanı', tur: 'calisma_salonu', kat: 1 },
    { id: 5, bina_id: 3, ad: 'İç alan', tur: 'kafe', kat: 0 },
  ],
  alanlar: [
    ['giris', 1, 'basamaksiz', 'var', D],
    ['giris', 2, 'basamaksiz', 'yok', D],
  ].map(([nesne_turu, nesne_id, alan_adi, deger, durum]) => ({ nesne_turu, nesne_id, alan_adi, deger, durum })),
})
const ara = (q, mekanlar = dizin.mekanlar) => mekanAra(mekanlar, q, dizin).map((m) => m.id)

describe('sadeleştirme: Türkçe harf ve aksan farkı yok sayılır', () => {
  it.each([
    ['İç Alan', 'ic alan'],
    ['ILIK ışık', 'ilik isik'],
    ['ÇŞĞÖÜ çşğöü', 'csgou csgou'],
    ['Mekân', 'mekan'],
    ['Kütüphane – okuma  salonu', 'kutuphane okuma salonu'],
  ])('%s → %s', (girdi, beklenen) => expect(sadelestir(girdi)).toBe(beklenen))
})

describe('mekân arama', () => {
  it('boş ya da yalnızca boşluk sorgu → tüm mekânlar, aynı sırayla', () => {
    expect(ara('')).toEqual([1, 2, 3, 4, 5])
    expect(ara('   ')).toEqual([1, 2, 3, 4, 5])
    expect(ara(null)).toEqual([1, 2, 3, 4, 5])
  })

  it('Türkçe karakterler: "kutuphane", "KÜTÜPHANE", "ogrenci", "ic alan", "celik"', () => {
    expect(ara('kutuphane')).toEqual([1, 2])
    expect(ara('KÜTÜPHANE')).toEqual([1, 2])
    expect(ara('ogrenci')).toEqual([4])
    expect(ara('ic alan')).toEqual([5])
    expect(ara('İÇ')).toEqual([5])
    expect(ara('celik')).toEqual([1, 2]) // bina adı
  })

  it('bina ve giriş adında da arar; kelimeler her yerde, sırasız', () => {
    expect(ara('starbucks')).toEqual([5])
    expect(ara('corba')).toEqual([3, 4]) // Büyük Ambar'ın giriş adı
    expect(ara('salonu okuma')).toEqual([1])
  })

  it('eşleşme yoksa boş', () => {
    expect(ara('kafeterya')).toEqual([])
  })

  it('ihtiyaçla birlikte: arama daraltır, durum ve sıra eslesme.js / ihtiyac.js\'ten', () => {
    const bulunan = mekanAra(dizin.mekanlar, 'kutuphane', dizin)
    const g = sonuclariSirala(sonuclariGrupla(bulunan, ['basamaksiz', 'asansor'], dizin, TANIM))
    expect(g.uygun.map((o) => o.mekan.id)).toEqual([1]) // basamaksız ✓, giriş katı ✓
    expect(g.eksik.map((o) => o.mekan.id)).toEqual([2]) // 1. kat, asansör bilgisi yok
    expect(g.uygun_degil).toEqual([])
    // aynı ihtiyaçlarla aramasız: Büyük Ambar mekânları da gelir (basamaksız yok → uygun değil)
    const tum = sonuclariGrupla(dizin.mekanlar, ['basamaksiz'], dizin, TANIM)
    expect(tum.uygun_degil.map((o) => o.mekan.id)).toEqual([3, 4])
  })
})

// Canlı pilot verisine benzer küçük veri (öneriler için)
const pilot = dizinOlustur({
  binalar: [
    { id: 1, ad: 'The House Cafe' },
    { id: 2, ad: 'Starbucks' },
    { id: 3, ad: 'Ana Fabrika' },
    { id: 4, ad: 'Çelik' },
    { id: 5, ad: 'Cumhurbaşkanlığı Müzesi ve Kütüphanesi' },
    { id: 6, ad: 'Büyük Ambar' },
  ],
  girisler: [
    { id: 1, bina_id: 1, ad: 'Ana giriş (müze tarafı)' },
    { id: 2, bina_id: 2, ad: 'Ana giriş' },
    { id: 3, bina_id: 3, ad: 'Orta giriş' },
    { id: 4, bina_id: 3, ad: 'Mobil Cafe girişi' },
    { id: 5, bina_id: 6, ad: 'Doğu girişi' },
  ],
  mekanlar: [
    { id: 4, bina_id: 1, ad: 'İç salon', tur: 'kafe', kat: 0 },
    { id: 5, bina_id: 1, ad: 'Teras', tur: 'kafe', kat: 0 },
    { id: 9, bina_id: 2, ad: 'İç alan', tur: 'kafe', kat: 0 },
    { id: 12, bina_id: 3, ad: 'Yemekhane', tur: 'yemekhane', kat: 0 },
    { id: 6, bina_id: 4, ad: 'Kütüphane – okuma salonu (A blok)', tur: 'kutuphane', kat: 0 },
    { id: 7, bina_id: 4, ad: 'Kütüphane – grup çalışma odaları (A blok)', tur: 'calisma_salonu', kat: 1 },
    { id: 3, bina_id: 5, ad: 'Okuma kütüphanesi', tur: 'kutuphane', kat: 0 },
    { id: 13, bina_id: 6, ad: 'Öğrenci çalışma alanı', tur: 'calisma_salonu', kat: 1 },
    { id: 14, bina_id: 6, ad: 'Gençlik Fabrikası', tur: 'diger', kat: 0 },
    { id: 15, bina_id: 6, ad: 'Yemekhane', tur: 'yemekhane', kat: 0 },
  ],
})
const ozet = (o) => ({
  mekanlar: o.mekanlar.map((m) => `${m.ad} · ${m.bina}`),
  binalar: o.binalar.map((b) => (b.giris ? `${b.ad} (${b.giris})` : b.ad)),
})

describe('arama önerileri', () => {
  it('"kafe": tür kafe olan mekânlar; The House Cafe, Starbucks değil ama Mobil Cafe girişiyle Ana Fabrika', () => {
    expect(ozet(oneriler('kafe', pilot))).toEqual({
      mekanlar: ['İç alan · Starbucks', 'İç salon · The House Cafe', 'Teras · The House Cafe'],
      binalar: ['The House Cafe', 'Ana Fabrika (Mobil Cafe girişi)'],
    })
  })

  it('"kütüphane": adı ya da türü kütüphane olanlar (adı böyle başlayanlar önce) ve Müze ve Kütüphanesi', () => {
    const o = ozet(oneriler('kütüphane', pilot))
    expect(o.mekanlar).toEqual([
      'Kütüphane – grup çalışma odaları (A blok) · Çelik',
      'Kütüphane – okuma salonu (A blok) · Çelik',
      'Okuma kütüphanesi · Cumhurbaşkanlığı Müzesi ve Kütüphanesi',
    ])
    expect(o.binalar).toEqual(['Cumhurbaşkanlığı Müzesi ve Kütüphanesi'])
  })

  it('"KÜTÜP": büyük harf ve yarım kelime aynı sonucu verir', () => {
    expect(oneriler('KÜTÜP', pilot)).toEqual(oneriler('kütüphane', pilot))
    expect(oneriler('kutup', pilot)).toEqual(oneriler('kütüphane', pilot))
  })

  it('"ambar": yalnızca bina (mekân adlarında ambar yok)', () => {
    expect(ozet(oneriler('ambar', pilot))).toEqual({ mekanlar: [], binalar: ['Büyük Ambar'] })
  })

  it('boş sorgu → öneri yok; en fazla 8 öneri', () => {
    expect(oneriler('  ', pilot)).toEqual({ mekanlar: [], binalar: [] })
    const o = oneriler('a', pilot) // neredeyse her şey
    expect(o.mekanlar.length + o.binalar.length).toBeLessThanOrEqual(8)
    expect(o.binalar.length).toBeGreaterThan(0)
  })
})

describe('arama: tür, cafe/kafe ve bina seçimi', () => {
  it('"kafe" aramasında tür ve "cafe" yazımı da bulunur', () => {
    expect(mekanAra(pilot.mekanlar, 'kafe', pilot).map((m) => m.id)).toEqual([4, 5, 9, 12])
  })

  it('öneriden bina seçilince (?q=bina adı) yalnızca o binanın mekânları', () => {
    expect(mekanAra(pilot.mekanlar, 'Ana Fabrika', pilot).map((m) => m.id)).toEqual([12])
    expect(mekanAra(pilot.mekanlar, 'büyük ambar', pilot).map((m) => m.id)).toEqual([13, 14, 15])
  })
})
