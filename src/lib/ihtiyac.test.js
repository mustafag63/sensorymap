import { describe, expect, it } from 'vitest'
import { FILTRELER, KRITERLER } from '../data/kriterler.js'
import { METIN } from '../sabitler.js'
import { VARSAYILAN_TANIMLAR as TANIM, tanimlarOlustur } from './tanimlar.js'
import { filtreAciklamasi, filtreGrubu, filtreIkonu, ihtiyacGruplari } from './ihtiyac.js'

const filtre = (a) => FILTRELER.find((f) => f.anahtar === a)
const k = (alan, ...degerler) => ({ alan, degerler })

describe('ihtiyaç grupları kriterlerden türetilir', () => {
  it('8 başlangıç filtresi: 3 fiziksel, 5 duyusal, sıra korunur', () => {
    const g = ihtiyacGruplari(TANIM.filtreler, TANIM)
    expect(g.map((x) => [x.grup, x.filtreler.map((f) => f.anahtar)])).toEqual([
      ['fiziksel', ['basamaksiz', 'rampa', 'asansor']],
      ['duyusal', ['sessiz', 'orta_gurultu', 'dogal_isik', 'floresan_yok', 'seyrek_oturma']],
    ])
  })

  it('"kat" fiziksel sayılır; yalnızca kat koşullu filtre fiziksel', () => {
    expect(filtreGrubu({ seviye: 'mekan', kosullar: [[k('kat', 0)]] }, TANIM)).toBe('fiziksel')
  })

  it('fiziksel + duyusal karışık filtre ve bilinmeyen kriter "diger" olur', () => {
    expect(filtreGrubu({ seviye: 'mekan', kosullar: [[k('asansor_var', 'var')], [k('oturma', 'seyrek')]] }, TANIM)).toBe('diger')
    expect(filtreGrubu({ seviye: 'mekan', kosullar: [[k('yok_boyle', 'x')]] }, TANIM)).toBe('diger')
  })

  it('panelde eklenen yeni filtre kriterinin grubuna girer; arşivdeki filtre görünmez', () => {
    const muzik = { anahtar: 'muziksiz', etiket: 'Müzik yok', seviye: 'mekan', kosullar: [[k('muzik', 'yok')]], aktif: true, sira: 5 }
    const tanim = tanimlarOlustur({
      kriterler: KRITERLER,
      filtreler: [...FILTRELER.map((f) => (f.anahtar === 'dogal_isik' ? { ...f, aktif: false } : f)), muzik],
    })
    const duyusal = ihtiyacGruplari(tanim.filtreler, tanim).find((x) => x.grup === 'duyusal').filtreler.map((f) => f.anahtar)
    expect(duyusal).toContain('muziksiz')
    expect(duyusal).not.toContain('dogal_isik')
  })
})

describe('ikonlar', () => {
  it('filtre koşullarındaki ilk ikonlu kriterin ikonunu alır', () => {
    expect(filtreIkonu(filtre('rampa'), 'fiziksel')).toBe('rampa')
    expect(filtreIkonu(filtre('asansor'), 'fiziksel')).toBe('asansor') // kat atlanır
    expect(filtreIkonu(filtre('sessiz'), 'duyusal')).toBe('ses')
  })

  it('ikonlu kriter yoksa grup ikonu', () => {
    expect(filtreIkonu({ kosullar: [[k('muzik', 'yok')]] }, 'duyusal')).toBe('duyu')
    expect(filtreIkonu({ kosullar: [[k('muzik', 'yok')]] }, 'bilinmeyen')).toBe('nokta')
  })
})

describe('açıklamalar', () => {
  it('panelde yazılan açıklama yedeğin önüne geçer; boşsa yedek', () => {
    expect(filtreAciklamasi({ ...filtre('sessiz'), aciklama: 'Ekip metni' })).toBe('Ekip metni')
    expect(filtreAciklamasi({ ...filtre('sessiz'), aciklama: '  ' })).toBe(METIN.ihtiyac.aciklamalar.sessiz)
    expect(filtreAciklamasi({ anahtar: 'yeni', aciklama: null })).toBeNull()
  })

  it('yedek metinlerde sayı, dB ve tanı ifadesi yok', () => {
    for (const metin of Object.values(METIN.ihtiyac.aciklamalar)) {
      expect(metin).not.toMatch(/\d|db|desibel|otizm|dehb|autism|adhd|migren|anksiyete/i)
    }
  })

  // Yedek metinler bu koşullara göre yazıldı. Filtre değişirse test kırılır: metni de güncelleyin.
  it('her yedek metnin filtresi yazıldığı koşullarla aynı', () => {
    const yazildigi = {
      basamaksiz: [[k('basamaksiz', 'var')]],
      rampa: [[k('rampa_var', 'var')], [k('basamaksiz', 'var')]],
      asansor: [[k('kat', 0)], [k('asansor_var', 'var'), k('asansor_calisiyor', 'evet')]],
      sessiz: [[k('gurultu_yogun', 'sessiz')]],
      orta_gurultu: [[k('gurultu_yogun', 'sessiz', 'orta')]],
      dogal_isik: [[k('baskin_isik', 'dogal')]],
      floresan_yok: [[k('acik_floresan', 'yok')]],
      seyrek_oturma: [[k('oturma', 'seyrek')]],
    }
    expect(Object.keys(METIN.ihtiyac.aciklamalar).sort()).toEqual(Object.keys(yazildigi).sort())
    for (const [anahtar, kosullar] of Object.entries(yazildigi)) expect(filtre(anahtar).kosullar, anahtar).toEqual(kosullar)
  })
})
