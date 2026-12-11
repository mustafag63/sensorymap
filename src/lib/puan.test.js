import { describe, expect, it } from 'vitest'
import { dizinOlustur } from './dizin.js'
import { puanlar } from './puan.js'
import { FILTRELER } from '../data/kriterler.js'
import { PUAN_GRUPLARI } from '../sabitler.js'

const D = 'dogrulanmis'
const T = 'teyitsiz'
const filtre = (a) => FILTRELER.find((f) => f.anahtar === a)
const oge = (grup, a) => PUAN_GRUPLARI[grup].ogeler.find((o) => o.anahtar === a)

// Bina 1, giriş 1, mekân 1; alanlar: [nesne_turu, nesne_id, alan_adi, deger, durum]
function p(alanlar = [], { kat = 1 } = {}) {
  const dizin = dizinOlustur({
    binalar: [{ id: 1, ad: 'B' }],
    girisler: [{ id: 1, bina_id: 1, ad: 'G' }],
    mekanlar: [{ id: 1, bina_id: 1, ad: 'M', tur: 'kafe', kat }],
    alanlar: alanlar.map(([nesne_turu, nesne_id, alan_adi, deger, durum]) => ({ nesne_turu, nesne_id, alan_adi, deger, durum })),
  })
  return puanlar(dizin.mekan(1), dizin)
}
const ozet = (x) => [x.sonuc, `${x.dogrulanan}/${x.toplam}`]

describe('puan tanımları varsayılan filtrelerden', () => {
  it('giriş = "Rampa var", kat = "Asansörle ulaşılabilir"', () => {
    expect(oge('fiziksel', 'giris')).toMatchObject({ seviye: 'giris', kosullar: filtre('rampa').kosullar })
    expect(oge('fiziksel', 'kat')).toMatchObject({ seviye: 'mekan', kosullar: filtre('asansor').kosullar })
  })
  it('gürültü = "Orta gürültü" (dB kuralı dahil), ışık = "Açıkta floresan yok"', () => {
    expect(oge('duyusal', 'gurultu')).toMatchObject({ kosullar: filtre('orta_gurultu').kosullar, olcum: filtre('orta_gurultu').olcum })
    expect(oge('duyusal', 'isik')).toMatchObject({ kosullar: filtre('floresan_yok').kosullar })
  })
  it('oturma: "Seyrek oturma" filtresi + Orta (2026-12-11 kararı)', () => {
    expect(filtre('seyrek_oturma').kosullar).toEqual([[{ alan: 'oturma', degerler: ['seyrek'] }]])
    expect(oge('duyusal', 'oturma').kosullar).toEqual([[{ alan: 'oturma', degerler: ['seyrek', 'orta'] }]])
  })
})

describe('Fiziksel erişim', () => {
  it('doğrulanmış basamaksız + giriş katı → Uygun 2/2', () => {
    expect(ozet(p([['giris', 1, 'basamaksiz', 'var', D]], { kat: 0 }).fiziksel)).toEqual(['uygun', '2/2'])
  })
  it('rampa yeterli; üst katta çalışan asansör → Uygun', () => {
    const a = [['giris', 1, 'rampa_var', 'var', D], ['mekan', 1, 'asansor_var', 'var', D], ['mekan', 1, 'asansor_calisiyor', 'evet', D]]
    expect(ozet(p(a).fiziksel)).toEqual(['uygun', '2/2'])
  })
  it('basamaksız teyitsiz → Bilgi eksik (asla Uygun değil)', () => {
    expect(ozet(p([['giris', 1, 'basamaksiz', 'var', T]], { kat: 0 }).fiziksel)).toEqual(['eksik', '1/2'])
  })
  it('asansör çalışmıyor (doğrulanmış) → Uygun değil; eksik bilgiye rağmen olumsuz önce gelir', () => {
    const a = [['mekan', 1, 'asansor_var', 'var', D], ['mekan', 1, 'asansor_calisiyor', 'hayir', D]]
    expect(ozet(p(a).fiziksel)).toEqual(['uygun_degil', '1/2'])
  })
  it('hiç veri yok → Bilgi eksik 0/2 (kat 1)', () => {
    expect(ozet(p().fiziksel)).toEqual(['eksik', '0/2'])
  })
})

describe('Duyusal ortam', () => {
  const tam = (gurultu, floresan, oturma, durum = D) => [
    ['mekan', 1, 'gurultu_yogun', gurultu, durum],
    ['mekan', 1, 'acik_floresan', floresan, durum],
    ['mekan', 1, 'oturma', oturma, durum],
  ]
  it('Sessiz / Orta gürültü, floresan yok, seyrek ya da orta oturma → Uygun 3/3', () => {
    expect(ozet(p(tam('sessiz', 'yok', 'seyrek')).duyusal)).toEqual(['uygun', '3/3'])
    expect(ozet(p(tam('orta', 'yok', 'orta')).duyusal)).toEqual(['uygun', '3/3'])
  })
  it('Gürültülü, floresan var ya da sık oturma → Uygun değil', () => {
    expect(p(tam('gurultulu', 'yok', 'seyrek')).duyusal.sonuc).toBe('uygun_degil')
    expect(p(tam('sessiz', 'var', 'seyrek')).duyusal.sonuc).toBe('uygun_degil')
    expect(p(tam('sessiz', 'yok', 'sik')).duyusal.sonuc).toBe('uygun_degil')
  })
  it('hepsi olumlu ama teyitsiz → Bilgi eksik 0/3', () => {
    expect(ozet(p(tam('sessiz', 'yok', 'seyrek', T)).duyusal)).toEqual(['eksik', '0/3'])
  })
  it('bir öğe eksikse Bilgi eksik', () => {
    expect(ozet(p(tam('sessiz', 'yok', 'seyrek').slice(0, 2)).duyusal)).toEqual(['eksik', '2/3'])
  })
  it('doğrulanmış dB ölçümü esas: kategori "orta" ama 74 dB → Uygun değil; 49 dB (sınıra yakın) → olumlu', () => {
    const t = tam('orta', 'yok', 'seyrek')
    expect(p([...t, ['mekan', 1, 'gurultu_yogun_db', '74', D]]).duyusal.sonuc).toBe('uygun_degil')
    expect(p([...t, ['mekan', 1, 'gurultu_yogun_db', '49', D]]).duyusal.sonuc).toBe('uygun')
  })
  it('ölçüm teyitsizse doğrulanmış kategori de Uygun yapmaz', () => {
    expect(p([...tam('sessiz', 'yok', 'seyrek'), ['mekan', 1, 'gurultu_yogun_db', '42', T]]).duyusal.sonuc).toBe('eksik')
  })
})
