import { describe, expect, it } from 'vitest'
import { FILTRELER, KRITERLER } from '../data/kriterler.js'
import { sadelestir } from './arama.js'
import { AMACLAR } from './amaclar.js'
import { AMAC_SOZLUGU, IHTIYAC_SOZLUGU, metindenIhtiyac } from './metindenIhtiyac.js'
import { VARSAYILAN_TANIMLAR, tanimlarOlustur } from './tanimlar.js'

const bul = (m) => metindenIhtiyac(m, VARSAYILAN_TANIMLAR)

describe('cümleden ihtiyaç', () => {
  it.each([
    ['sessiz asansörlü ders çalışacak yer', 'ders', ['asansor', 'sessiz']],
    ['sessiz, asansörlü bir çalışma yeri', 'ders', ['asansor', 'sessiz']],
    ['SAKİN BİR KÜTÜPHANE', 'ders', ['sessiz']],
    ['Gürültüsüz kafe', 'kahve', ['sessiz']],
    ['tekerlekli sandalye ile girebileceğim yemekhane', 'yemek', ['basamaksiz']],
    ['merdivensiz ve rampalı', null, ['basamaksiz', 'rampa']],
    ['merdiven çıkamıyorum', null, ['basamaksiz']],
    ['gürültü olmasın, çay içeyim', 'kahve', ['sessiz']],
    ['gürültüden rahatsız oluyorum', null, ['sessiz']],
    ['gün ışığı alan, floresansız bir yer', null, ['dogal_isik', 'floresan_yok']],
    ['doğal ışıklı, masalar arası geniş', null, ['dogal_isik', 'seyrek_oturma']],
    ['sohbet edebileceğim bir kafe', 'kahve', ['orta_gurultu']],
    ['orta gürültü yok denecek kadar az', null, ['orta_gurultu']],
    ['spor salonu', 'spor', []],
    ['çalışan asansör', null, ['asansor']],
    ['calismayan asansor', null, ['asansor']],
  ])('%s', (metin, amac, ihtiyaclar) => expect(bul(metin)).toEqual({ amac, ihtiyaclar }))

  it('istenmediği söylenen ihtiyaç seçilmez', () => {
    expect(bul('asansör şart değil, sessiz olsun').ihtiyaclar).toEqual(['sessiz'])
    expect(bul('sessiz olmasına gerek yok').ihtiyaclar).toEqual([])
    expect(bul('asansörsüz').ihtiyaclar).toEqual([])
    expect(bul('gürültülü merdivenli').ihtiyaclar).toEqual([])
  })

  it('anlaşılmayan ya da boş metin: hiçbir şey seçilmez', () => {
    for (const m of ['', '   ', 'merhaba', 'rahat sandalye', '???', 'kalabalık olmasın']) expect(bul(m), m).toEqual({ amac: null, ihtiyaclar: [] })
  })

  it('ilk söylenen amaç geçerli', () => expect(bul('kahve içip ders çalışmak').amac).toBe('kahve'))

  it('panelde eklenen filtre adıyla bulunur, arşivlenen bulunmaz', () => {
    const yeni = { ...FILTRELER[7], anahtar: 'tuvalet', etiket: 'Engelli tuvaleti', sira: 900 }
    const filtreler = [...FILTRELER.map((f) => (f.anahtar === 'sessiz' ? { ...f, aktif: false } : f)), yeni]
    const t = tanimlarOlustur({ kriterler: KRITERLER, filtreler })
    expect(metindenIhtiyac('sessiz, engelli tuvaleti olan', t).ihtiyaclar).toEqual(['tuvalet'])
  })
})

describe('tablo', () => {
  it('her filtre ve her amaç tabloda; sözcükler sadeleştirilmiş yazılmış', () => {
    expect(Object.keys(IHTIYAC_SOZLUGU).sort()).toEqual(FILTRELER.map((f) => f.anahtar).sort())
    expect(Object.keys(AMAC_SOZLUGU)).toEqual(AMACLAR.filter((a) => a.turler.length).map((a) => a.anahtar))
    for (const k of [...Object.values(IHTIYAC_SOZLUGU), ...Object.values(AMAC_SOZLUGU)].flat()) expect(sadelestir(k)).toBe(k)
  })
  it('her filtrenin kendi adı kendisini bulur', () => {
    for (const f of FILTRELER) expect(bul(f.etiket).ihtiyaclar, f.etiket).toContain(f.anahtar)
  })
  it('amaçların türleri mekân türü seçeneklerinde var', () => {
    const turler = KRITERLER.find((k) => k.anahtar === 'mekan_turu').secenekler.map((s) => s.deger)
    for (const t of AMACLAR.flatMap((a) => a.turler)) expect(turler).toContain(t)
  })
})
