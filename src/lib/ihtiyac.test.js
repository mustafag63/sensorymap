import { describe, expect, it } from 'vitest'
import { FILTRELER, KRITERLER } from '../data/kriterler.js'
import { METIN } from '../sabitler.js'
import { VARSAYILAN_TANIMLAR as TANIM, tanimlarOlustur } from './tanimlar.js'
import { dizinOlustur } from './dizin.js'
import { mekanEslesmesi, sonuclariGrupla } from './eslesme.js'
import {
  adaGore, filtreAciklamasi, filtreGrubu, filtreIkonu, ihtiyacGruplari, ihtiyacOzeti, listeDurumu,
} from './ihtiyac.js'
import { kisiselSirala } from './kisiselSira.js'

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

// ---------- Oran ve sıralama ----------

const D = 'dogrulanmis'
const T = 'teyitsiz'

// Bina 1 (giriş 1), mekânlar: [id, ad, kat]; alanlar: [nesne_turu, nesne_id, alan_adi, deger, durum].
function veri(mekanlar, alanlar) {
  return dizinOlustur({
    binalar: [{ id: 1, ad: 'B' }],
    girisler: [{ id: 1, bina_id: 1, ad: 'G' }],
    mekanlar: mekanlar.map(([id, ad, kat = 1]) => ({ id, bina_id: 1, ad, tur: 'kafe', kat })),
    alanlar: alanlar.map(([nesne_turu, nesne_id, alan_adi, deger, durum]) => ({ nesne_turu, nesne_id, alan_adi, deger, durum })),
  })
}
const ozetle = (dizin, id, filtreler) => {
  const e = mekanEslesmesi(dizin.mekan(id), filtreler, dizin, TANIM)
  return { sonuc: e.sonuc, ...ihtiyacOzeti(e.detay) }
}
const isaretler = (o) => o.satirlar.map((s) => [s.filtre.anahtar, s.isaret])

describe('ihtiyaç oranı (yalnızca gösterim; durum eslesme.js\'ten)', () => {
  it('VEYA: bir alternatif doğrulanmış sağlıyorsa ✓ (Rampa var = rampa yok ama basamaksız)', () => {
    const d = veri([[1, 'M']], [['giris', 1, 'rampa_var', 'yok', D], ['giris', 1, 'basamaksiz', 'var', D]])
    const o = ozetle(d, 1, ['rampa'])
    expect(o).toMatchObject({ sonuc: 'uygun', toplam: 1, dogrulanan: 1 })
  })

  it('VEYA: bir alternatif ✗, diğeri teyitsiz → ? (en iyi alternatif teyitsiz)', () => {
    const d = veri([[1, 'M']], [['giris', 1, 'rampa_var', 'yok', D], ['giris', 1, 'basamaksiz', 'var', T]])
    const o = ozetle(d, 1, ['rampa'])
    expect(o.sonuc).toBe('eksik')
    expect(isaretler(o)).toEqual([['rampa', 'teyitsiz']])
  })

  it('VE içinde bir koşul teyitsiz → ? ; kat 0 alternatifi doğrulanmış → ✓', () => {
    const asansor = [['mekan', 1, 'asansor_var', 'var', D], ['mekan', 1, 'asansor_calisiyor', 'evet', T]]
    expect(isaretler(ozetle(veri([[1, 'M', 2]], asansor), 1, ['asansor']))).toEqual([['asansor', 'teyitsiz']])
    expect(isaretler(ozetle(veri([[1, 'M', 0]], asansor), 1, ['asansor']))).toEqual([['asansor', 'dogrulandi']])
  })

  it('VE içinde doğrulanmış "hayır" → ✗ (asansör çalışmıyor)', () => {
    const d = veri([[1, 'M', 2]], [['mekan', 1, 'asansor_var', 'var', D], ['mekan', 1, 'asansor_calisiyor', 'hayir', D]])
    expect(isaretler(ozetle(d, 1, ['asansor']))).toEqual([['asansor', 'uygun_degil']])
  })

  it('veri yok → ? bilgi_yok; teyitsiz → ? teyitsiz; ikisi de doğrulandı sayılmaz', () => {
    const d = veri([[1, 'M']], [['mekan', 1, 'baskin_isik', 'dogal', T], ['giris', 1, 'basamaksiz', 'var', D]])
    const o = ozetle(d, 1, ['basamaksiz', 'sessiz', 'dogal_isik'])
    expect(o).toMatchObject({ sonuc: 'eksik', toplam: 3, dogrulanan: 1 })
    expect(isaretler(o)).toEqual([['basamaksiz', 'dogrulandi'], ['sessiz', 'bilgi_yok'], ['dogal_isik', 'teyitsiz']])
  })

  it('ölçüm teyitsiz, kategori doğrulanmış "sessiz" → ? (doğrulandı sayılmaz)', () => {
    const d = veri([[1, 'M']], [['mekan', 1, 'gurultu_yogun', 'sessiz', D], ['mekan', 1, 'gurultu_yogun_db', '42', T]])
    expect(isaretler(ozetle(d, 1, ['sessiz']))).toEqual([['sessiz', 'teyitsiz']])
  })

  it('yüksek oran durumu değiştirmez: 2/3 doğrulanmış ama 1 ✗ → yine Uygun değil', () => {
    const d = veri([[1, 'M']], [['giris', 1, 'basamaksiz', 'var', D], ['mekan', 1, 'oturma', 'seyrek', D], ['mekan', 1, 'baskin_isik', 'led', D]])
    const o = ozetle(d, 1, ['basamaksiz', 'dogal_isik', 'seyrek_oturma'])
    expect(o).toMatchObject({ sonuc: 'uygun_degil', dogrulanan: 2, toplam: 3 })
  })
})

describe('sıralama', () => {
  // Hepsi aynı binada; basamaksiz giriş doğrulanmış (herkes için ✓).
  const d = veri(
    [[1, 'Çay ocağı'], [2, 'Atölye'], [3, 'Büfe'], [4, 'Cami avlusu'], [5, 'Depo']],
    [
      ['giris', 1, 'basamaksiz', 'var', D],
      ['mekan', 1, 'oturma', 'seyrek', D], // 2/2 uygun
      ['mekan', 2, 'oturma', 'seyrek', D], // 2/2 uygun
      ['mekan', 3, 'oturma', 'seyrek', T], // 1/2 eksik
      ['mekan', 5, 'oturma', 'sik', D], // 1/2 uygun değil
    ],
  )
  const s = kisiselSirala(sonuclariGrupla(d.mekanlar, ['basamaksiz', 'seyrek_oturma'], d, TANIM))
  const adlar = (g) => g.map((o) => o.mekan.ad)

  it('gruplar sabit; grup içinde önce doğrulanan sayısı, sonra Türkçe ad', () => {
    expect(adlar(s.uygun)).toEqual(['Atölye', 'Çay ocağı'])
    expect(adlar(s.eksik)).toEqual(['Büfe', 'Cami avlusu'])
    expect(adlar(s.uygun_degil)).toEqual(['Depo'])
    expect(s.uygun[0].ozet).toMatchObject({ dogrulanan: 2, toplam: 2 })
  })

  it('aynı grupta daha çok doğrulanan öne geçer', () => {
    const d2 = veri(
      [[1, 'A'], [2, 'B']],
      [['mekan', 2, 'oturma', 'seyrek', D], ['mekan', 1, 'baskin_isik', 'dogal', T], ['mekan', 2, 'baskin_isik', 'dogal', T]],
    )
    const s2 = kisiselSirala(sonuclariGrupla(d2.mekanlar, ['dogal_isik', 'seyrek_oturma'], d2, TANIM))
    expect(s2.eksik.map((o) => [o.mekan.ad, o.ozet.dogrulanan])).toEqual([['B', 1], ['A', 0]])
  })

  it('ihtiyaç seçilmeden: ada göre (Türkçe)', () => {
    expect(adaGore(d.mekanlar).map((m) => m.ad)).toEqual(['Atölye', 'Büfe', 'Cami avlusu', 'Çay ocağı', 'Depo'])
  })
})

describe('liste durumları (boş durumlar)', () => {
  const g = (u, e, n) => ({ uygun: Array(u).fill({}), eksik: Array(e).fill({}), uygun_degil: Array(n).fill({}) })

  it('hiç ihtiyaç seçilmemişse: secim_yok (oran yok, ada göre liste)', () => {
    expect(listeDurumu(0, null)).toBe('secim_yok')
    expect(listeDurumu(0, g(1, 1, 1))).toBe('secim_yok')
  })

  it('seçim var ama Uygun Eşleşme yok: uygun_yok (Bilgi eksik grubu açık)', () => {
    expect(listeDurumu(2, g(0, 3, 1))).toBe('uygun_yok')
  })

  it('tüm mekânlar Uygun değil ya da hiç mekân yok: sonuc_yok', () => {
    expect(listeDurumu(1, g(0, 0, 5))).toBe('sonuc_yok')
    expect(listeDurumu(1, g(0, 0, 0))).toBe('sonuc_yok')
  })

  it('en az bir Uygun Eşleşme: normal', () => {
    expect(listeDurumu(1, g(1, 0, 4))).toBe('normal')
  })

  it('gerçek veriyle: bütün mekânlarda ✗ → sonuc_yok', () => {
    const d = veri([[1, 'A'], [2, 'B']], [['mekan', 1, 'oturma', 'sik', D], ['mekan', 2, 'oturma', 'orta', D]])
    const s = kisiselSirala(sonuclariGrupla(d.mekanlar, ['seyrek_oturma'], d, TANIM))
    expect(listeDurumu(1, s)).toBe('sonuc_yok')
  })
})
