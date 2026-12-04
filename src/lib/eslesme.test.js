import { describe, expect, it } from 'vitest'
import { dizinOlustur } from './dizin.js'
import { filtreOnizlemesi, filtreSonucu, mekanEslesmesi, sonuclariGrupla } from './eslesme.js'
import { FILTRELER, KRITERLER } from '../data/kriterler.js'
import { VARSAYILAN_TANIMLAR as TANIM, tanimlarOlustur } from './tanimlar.js'

const { filtreBul, filtreleriCoz } = TANIM
import { ornekVeri } from '../data/ornekVeri.js'

const D = 'dogrulanmis'
const T = 'teyitsiz'
const V = 'veri_yok'

// Tek binalı küçük veri kurucu: mekân 1 (bina 1), istenen girişler ve alanlar.
function kur({ kat = 1, girisler = [{ id: 1 }], alanlar = [] } = {}) {
  const veri = {
    binalar: [{ id: 1, ad: 'B' }],
    girisler: girisler.map((g) => ({ bina_id: 1, ad: `G${g.id}`, ...g })),
    mekanlar: [{ id: 1, bina_id: 1, ad: 'M', tur: 'kafe', kat }],
    alanlar: alanlar.map(([nesne_turu, nesne_id, alan_adi, deger, durum]) => ({
      nesne_turu, nesne_id, alan_adi, deger: durum === V ? null : deger, durum,
    })),
  }
  const dizin = dizinOlustur(veri)
  return { dizin, mekan: dizin.mekan(1) }
}

const es = (filtreler, secenek) => {
  const { dizin, mekan } = kur(secenek)
  return mekanEslesmesi(mekan, filtreler, dizin, TANIM)
}

// "Asansörle ulaşılabilir" için iki doğrulanmış alan (2026-11-27: tekerlekli sandalye uygunluğu filtrede değil).
const asansor = (calisiyor = ['evet', D], varMi = ['var', D]) => [
  ['mekan', 1, 'asansor_var', ...varMi],
  ['mekan', 1, 'asansor_calisiyor', ...calisiyor],
]

// Yoğun saat gürültüsü: kategori ve/veya sayısal ölçüm (null → satır yok).
const gurultu = (kategori, db, { kd = D, dd = D } = {}) => [
  ...(kategori ? [['mekan', 1, 'gurultu_yogun', kategori, kd]] : []),
  ...(db != null ? [['mekan', 1, 'gurultu_yogun_db', String(db), dd]] : []),
]

describe('eksik veri asla "Uygun Eşleşme" olmaz', () => {
  it('1. sessiz değeri teyitsizse → eksik (teyitsiz)', () => {
    const e = es(['sessiz'], { alanlar: [['mekan', 1, 'gurultu_yogun', 'sessiz', T]] })
    expect(e.sonuc).toBe('eksik')
    expect(e.detay[0].durum).toBe('teyitsiz')
  })

  it('2. gürültü satırı hiç yoksa → eksik (veri_yok)', () => {
    const e = es(['sessiz'])
    expect(e.sonuc).toBe('eksik')
    expect(e.detay[0].durum).toBe('veri_yok')
  })

  it('3. satır var ama durum veri_yok → eksik', () => {
    expect(es(['dogal_isik'], { alanlar: [['mekan', 1, 'baskin_isik', null, V]] }).sonuc).toBe('eksik')
  })

  it('4. binanın hiç girişi yoksa basamaksız filtresi → eksik', () => {
    expect(es(['basamaksiz'], { girisler: [] }).sonuc).toBe('eksik')
  })

  it('5. tek giriş basamaksız ama teyitsiz → eksik', () => {
    expect(es(['basamaksiz'], { alanlar: [['giris', 1, 'basamaksiz', 'var', T]] }).sonuc).toBe('eksik')
  })

  it('6. bir giriş doğrulanmış "yok", diğerinde veri yok → eksik (diğeri basamaksız olabilir)', () => {
    const e = es(['basamaksiz'], { girisler: [{ id: 1 }, { id: 2 }], alanlar: [['giris', 1, 'basamaksiz', 'yok', D]] })
    expect(e.sonuc).toBe('eksik')
  })

  it('7. kat 2, asansör var (doğrulanmış) ama çalışıp çalışmadığı bilinmiyor → eksik', () => {
    expect(es(['asansor'], { kat: 2, alanlar: [['mekan', 1, 'asansor_var', 'var', D]] }).sonuc).toBe('eksik')
  })

  it('8. rampa teyitsiz "var", basamaksız doğrulanmış "yok" → eksik', () => {
    const e = es(['rampa'], { alanlar: [['giris', 1, 'rampa_var', 'var', T], ['giris', 1, 'basamaksiz', 'yok', D]] })
    expect(e.sonuc).toBe('eksik')
  })

  it('9. iki filtreden biri doğrulanmış uygun, diğeri teyitsiz → eksik', () => {
    const e = es(['sessiz', 'seyrek_oturma'], {
      alanlar: [['mekan', 1, 'gurultu_yogun', 'sessiz', D], ['mekan', 1, 'oturma', 'seyrek', T]],
    })
    expect(e.sonuc).toBe('eksik')
  })

  it('10. teyitsiz ama UYMAYAN değer de "uygun değil" değil, eksik sayılır', () => {
    expect(es(['sessiz'], { alanlar: [['mekan', 1, 'gurultu_yogun', 'gurultulu', T]] }).sonuc).toBe('eksik')
  })

  it('11. orta gürültü filtresinde değer teyitsiz "orta" → eksik', () => {
    expect(es(['orta_gurultu'], { alanlar: [['mekan', 1, 'gurultu_yogun', 'orta', T]] }).sonuc).toBe('eksik')
  })

  it('12. tüm filtreler seçili, hiç veri yok → eksik', () => {
    expect(es(FILTRELER.map((f) => f.anahtar), { kat: 1, girisler: [] }).sonuc).toBe('eksik')
  })

  it('13. açıkta floresan bilgisi teyitsiz → eksik (teyitsiz)', () => {
    const e = es(['floresan_yok'], { alanlar: [['mekan', 1, 'acik_floresan', 'yok', T]] })
    expect(e.sonuc).toBe('eksik')
    expect(e.detay[0].durum).toBe('teyitsiz')
  })

  it('14. asansör çalışıyor ama "çalışıyor" bilgisi teyitsiz → eksik', () => {
    expect(es(['asansor'], { kat: 1, alanlar: asansor(['evet', T]) }).sonuc).toBe('eksik')
  })

  it('15. rampa doğrulanmış "yok", basamaksız teyitsiz "var" → eksik', () => {
    const e = es(['rampa'], { alanlar: [['giris', 1, 'rampa_var', 'yok', D], ['giris', 1, 'basamaksiz', 'var', T]] })
    expect(e.sonuc).toBe('eksik')
  })

  it('16. kapsamlı tarama: herhangi bir ilgili değer doğrulanmış değilse sonuç asla "uygun" olmaz', () => {
    const durumlar = [D, T, V]
    for (const d1 of durumlar) {
      for (const d2 of durumlar) {
        for (const d3 of durumlar) {
          for (const d4 of durumlar) {
            const e = es(['basamaksiz', 'sessiz', 'dogal_isik', 'floresan_yok'], {
              alanlar: [
                ['giris', 1, 'basamaksiz', 'var', d1],
                ['mekan', 1, 'gurultu_yogun', 'sessiz', d2],
                ['mekan', 1, 'baskin_isik', 'dogal', d3],
                ['mekan', 1, 'acik_floresan', 'yok', d4],
              ],
            })
            const hepsiDogrulanmis = [d1, d2, d3, d4].every((d) => d === D)
            expect(e.sonuc).toBe(hepsiDogrulanmis ? 'uygun' : 'eksik')
          }
        }
      }
    }
  })

  it('17. kapsamlı tarama (VE grubu): asansörün iki alanından biri doğrulanmamışsa asla "uygun" olmaz', () => {
    const durumlar = [D, T, V]
    for (const d1 of durumlar) {
      for (const d2 of durumlar) {
        const e = es(['asansor'], { kat: 1, alanlar: asansor(['evet', d2], ['var', d1]) })
        expect(e.sonuc).toBe(d1 === D && d2 === D ? 'uygun' : 'eksik')
      }
    }
  })

  it('18. kapsamlı tarama (±3 dB): teyitsiz ölçüm ya da teyitsiz kategori asla "uygun" yapmaz', () => {
    const durumlar = [D, T, V]
    for (const kd of durumlar) {
      for (const dd of durumlar) {
        for (const filtre of ['sessiz', 'orta_gurultu']) {
          const e = es([filtre], { alanlar: gurultu('sessiz', 45, { kd, dd }) })
          // Doğrulanmış ölçüm varsa ölçüm karar verir; ölçüm yoksa (veri_yok) doğrulanmış kategori gerekir.
          const beklenen = dd === D || (dd === V && kd === D) ? 'uygun' : 'eksik'
          expect(e.sonuc, `${filtre} kategori=${kd} ölçüm=${dd}`).toBe(beklenen)
        }
      }
    }
  })
})

describe('2026-11-27 kararları: rampa, asansör, ışık', () => {
  it('rampa var (doğrulanmış), giriş basamaklı → "Rampa var" filtresinde uygun', () => {
    const e = es(['rampa'], { alanlar: [['giris', 1, 'rampa_var', 'var', D], ['giris', 1, 'basamaksiz', 'yok', D]] })
    expect(e.sonuc).toBe('uygun')
  })

  it('rampa yok ve basamaksız yok (ikisi de doğrulanmış) → uygun değil', () => {
    const e = es(['rampa'], { alanlar: [['giris', 1, 'rampa_var', 'yok', D], ['giris', 1, 'basamaksiz', 'yok', D]] })
    expect(e.sonuc).toBe('uygun_degil')
  })

  it('rampa yok (doğrulanmış), basamaksız bilgisi yok → eksik (basamaksız olabilir)', () => {
    expect(es(['rampa'], { alanlar: [['giris', 1, 'rampa_var', 'yok', D]] }).sonuc).toBe('eksik')
  })

  it('rampa genişliği ve eğimi filtreye girmez: dar ve dik rampa da "Rampa var"ı sağlar', () => {
    const e = es(['rampa'], {
      alanlar: [
        ['giris', 1, 'rampa_var', 'var', D], ['giris', 1, 'rampa_genislik_cm', '80', D], ['giris', 1, 'rampa_egim_yuzde', '12', D],
      ],
    })
    expect(e.sonuc).toBe('uygun')
  })

  it('asansör var ve çalışıyor; tekerlekli sandalyeye "uygun değil" olması filtreyi etkilemez', () => {
    const alanlar = [...asansor(), ['mekan', 1, 'asansor_tekerlekli', 'uygun_degil', D]]
    expect(es(['asansor'], { kat: 2, alanlar }).sonuc).toBe('uygun')
  })

  it('asansör tekerlekli sandalye bilgisi hiç yoksa da filtre sağlanır', () => {
    expect(es(['asansor'], { kat: 2, alanlar: asansor() }).sonuc).toBe('uygun')
  })

  it('asansör çalışmıyor → uygun değil', () => {
    expect(es(['asansor'], { kat: 2, alanlar: asansor(['hayir', D]) }).sonuc).toBe('uygun_degil')
  })

  it('asansör çalışmıyor (doğrulanmış), varlığı teyitsiz → yine uygun değil (VE grubunda kesin "hayır")', () => {
    expect(es(['asansor'], { kat: 2, alanlar: asansor(['hayir', D], ['var', T]) }).sonuc).toBe('uygun_degil')
  })

  it('doğal ışık: yalnızca baskın ışık "Ağırlıklı doğal" ise sağlanır', () => {
    expect(es(['dogal_isik'], { alanlar: [['mekan', 1, 'baskin_isik', 'dogal', D]] }).sonuc).toBe('uygun')
    for (const d of ['led', 'floresan', 'los']) {
      expect(es(['dogal_isik'], { alanlar: [['mekan', 1, 'baskin_isik', d, D]] }).sonuc, d).toBe('uygun_degil')
    }
    expect(es(['dogal_isik'], { alanlar: [['mekan', 1, 'baskin_isik', 'dogal', T]] }).sonuc).toBe('eksik')
  })

  it('eski gun_isigi satırı doğal ışık filtresinde kullanılmaz', () => {
    expect(es(['dogal_isik'], { alanlar: [['mekan', 1, 'gun_isigi', 'var', D]] }).sonuc).toBe('eksik')
  })

  it('açıkta floresan yok filtresi çalışmaya devam eder: yok → uygun, var → uygun değil', () => {
    expect(es(['floresan_yok'], { alanlar: [['mekan', 1, 'acik_floresan', 'yok', D]] }).sonuc).toBe('uygun')
    expect(es(['floresan_yok'], { alanlar: [['mekan', 1, 'acik_floresan', 'var', D]] }).sonuc).toBe('uygun_degil')
  })

  it('açıkta floresan filtresi baskın ışıktan bağımsızdır (örtülü floresan → "Açıkta floresan yok" sağlanır)', () => {
    const alanlar = [['mekan', 1, 'baskin_isik', 'floresan', D], ['mekan', 1, 'acik_floresan', 'yok', D]]
    expect(es(['floresan_yok'], { alanlar }).sonuc).toBe('uygun')
    expect(es(['floresan_yok', 'dogal_isik'], { alanlar }).sonuc).toBe('uygun_degil')
  })
})

describe('±3 dB kuralı: "Sessiz" filtresi', () => {
  it('kategori sessiz, ölçüm 46,99 dB → uygun', () => {
    expect(es(['sessiz'], { alanlar: gurultu('sessiz', 46.99) }).sonuc).toBe('uygun')
  })

  it('ölçüm tam 47 dB → sınıra yakın, uygun değil', () => {
    expect(es(['sessiz'], { alanlar: gurultu('sessiz', 47) }).sonuc).toBe('uygun_degil')
  })

  it('ölçüm 47–53 arasında (49, 50, 52,99, 53) → uygun değil', () => {
    for (const db of [49, 50, 52.99, 53]) {
      expect(es(['sessiz'], { alanlar: gurultu('sessiz', db) }).sonuc, String(db)).toBe('uygun_degil')
    }
  })

  it('ölçüm 60 dB → uygun değil', () => {
    expect(es(['sessiz'], { alanlar: gurultu('orta', 60) }).sonuc).toBe('uygun_degil')
  })

  it('sayısal ölçüm yoksa kategoriye göre karar verilir (sessiz → uygun, orta → uygun değil)', () => {
    expect(es(['sessiz'], { alanlar: gurultu('sessiz', null) }).sonuc).toBe('uygun')
    expect(es(['sessiz'], { alanlar: gurultu('orta', null) }).sonuc).toBe('uygun_degil')
  })

  it('ölçüm satırı veri_yok ise de kategoriye göre karar verilir', () => {
    expect(es(['sessiz'], { alanlar: gurultu('sessiz', 0, { dd: V }) }).sonuc).toBe('uygun')
  })

  it('doğrulanmış "sessiz" + teyitsiz 45 dB ölçüm → eksik (ölçüm sınıra yakın çıkabilir)', () => {
    const e = es(['sessiz'], { alanlar: gurultu('sessiz', 45, { dd: T }) })
    expect(e.sonuc).toBe('eksik')
    expect(e.detay[0].durum).toBe('teyitsiz')
  })

  it('kategori ile sayı çelişirse sayı esas alınır: "gürültülü" + 45 dB → uygun', () => {
    expect(es(['sessiz'], { alanlar: gurultu('gurultulu', 45) }).sonuc).toBe('uygun')
  })

  it('kategori ile sayı çelişirse sayı esas alınır: "sessiz" + 55 dB → uygun değil', () => {
    expect(es(['sessiz'], { alanlar: gurultu('sessiz', 55) }).sonuc).toBe('uygun_degil')
  })

  it('doğrulanmış ölçüm varken kategori teyitsiz ya da hiç yoksa ölçüm karar verir', () => {
    expect(es(['sessiz'], { alanlar: gurultu('sessiz', 45, { kd: T }) }).sonuc).toBe('uygun')
    expect(es(['sessiz'], { alanlar: gurultu(null, 45) }).sonuc).toBe('uygun')
  })
})

describe('±3 dB kuralı: "Orta gürültü" filtresi (sayı esas, 67–73 bandı uygulanmaz)', () => {
  it('70 dB → uygun (70 "Orta"dır); 70,01 dB → uygun değil', () => {
    expect(es(['orta_gurultu'], { alanlar: gurultu('orta', 70) }).sonuc).toBe('uygun')
    expect(es(['orta_gurultu'], { alanlar: gurultu('orta', 70.01) }).sonuc).toBe('uygun_degil')
  })

  it('sınıra yakın sessiz ölçüm (49 dB) orta gürültüde uygundur', () => {
    expect(es(['orta_gurultu'], { alanlar: gurultu('sessiz', 49) }).sonuc).toBe('uygun')
  })

  it('çelişkide sayı esas: "gürültülü" + 69 dB → uygun', () => {
    expect(es(['orta_gurultu'], { alanlar: gurultu('gurultulu', 69) }).sonuc).toBe('uygun')
  })

  it('68,2 dB (Ana Fabrika koridorları): Orta gürültü → uygun, Sessiz → uygun değil', () => {
    expect(es(['orta_gurultu'], { alanlar: gurultu('orta', 68.2) }).sonuc).toBe('uygun')
    expect(es(['sessiz'], { alanlar: gurultu('orta', 68.2) }).sonuc).toBe('uygun_degil')
  })

  it('teyitsiz ölçüm → eksik; ölçüm yoksa kategori', () => {
    expect(es(['orta_gurultu'], { alanlar: gurultu('orta', 60, { dd: T }) }).sonuc).toBe('eksik')
    expect(es(['orta_gurultu'], { alanlar: gurultu('orta', null) }).sonuc).toBe('uygun')
  })
})

describe('uygun ve uygun değil', () => {
  it('tüm seçilen kriterler doğrulanmış ve sağlanıyorsa → uygun', () => {
    const e = es(['basamaksiz', 'sessiz'], {
      alanlar: [['giris', 1, 'basamaksiz', 'var', D], ['mekan', 1, 'gurultu_yogun', 'sessiz', D]],
    })
    expect(e.sonuc).toBe('uygun')
  })

  it('doğrulanmış uymayan değer → uygun değil', () => {
    expect(es(['sessiz'], { alanlar: [['mekan', 1, 'gurultu_yogun', 'orta', D]] }).sonuc).toBe('uygun_degil')
  })

  it('bir filtre eksik, diğeri doğrulanmış sağlanmıyor → uygun değil (VE mantığı)', () => {
    const e = es(['sessiz', 'dogal_isik'], {
      alanlar: [['mekan', 1, 'gurultu_yogun', 'sessiz', T], ['mekan', 1, 'baskin_isik', 'led', D]],
    })
    expect(e.sonuc).toBe('uygun_degil')
  })

  it('giriş katındaki mekân asansör olmadan da "asansörle ulaşılabilir"', () => {
    expect(es(['asansor'], { kat: 0 }).sonuc).toBe('uygun')
  })

  it('kat 1 ve asansör doğrulanmış "yok" → uygun değil', () => {
    expect(es(['asansor'], { kat: 1, alanlar: [['mekan', 1, 'asansor_var', 'yok', D]] }).sonuc).toBe('uygun_degil')
  })

  it('rampa filtresi doğrulanmış basamaksız girişle de sağlanır', () => {
    expect(es(['rampa'], { alanlar: [['giris', 1, 'basamaksiz', 'var', D]] }).sonuc).toBe('uygun')
  })

  it('bir girişte rampa ve basamaksız yok, diğer giriş doğrulanmış basamaksız → uygun', () => {
    const e = es(['rampa'], {
      girisler: [{ id: 1 }, { id: 2 }],
      alanlar: [['giris', 1, 'rampa_var', 'yok', D], ['giris', 1, 'basamaksiz', 'yok', D], ['giris', 2, 'basamaksiz', 'var', D]],
    })
    expect(e.sonuc).toBe('uygun')
  })

  it('tüm girişler doğrulanmış "yok" → uygun değil', () => {
    const e = es(['basamaksiz'], {
      girisler: [{ id: 1 }, { id: 2 }],
      alanlar: [['giris', 1, 'basamaksiz', 'yok', D], ['giris', 2, 'basamaksiz', 'yok', D]],
    })
    expect(e.sonuc).toBe('uygun_degil')
  })

  it('orta gürültü filtresi doğrulanmış "sessiz"i de kabul eder', () => {
    expect(es(['orta_gurultu'], { alanlar: [['mekan', 1, 'gurultu_yogun', 'sessiz', D]] }).sonuc).toBe('uygun')
  })

  it('filtre seçilmemişse sonuç null', () => {
    expect(es([]).sonuc).toBeNull()
  })

  it('filtreSonucu veri olmayan mekânda çökmez', () => {
    const { dizin, mekan } = kur()
    expect(filtreSonucu(filtreBul('sessiz'), mekan, dizin).sonuc).toBe('eksik')
  })
})

describe('örnek veri', () => {
  const dizin = dizinOlustur(ornekVeri)
  const grupla = (f) => {
    const g = sonuclariGrupla(dizin.mekanlar, f, dizin, TANIM)
    return Object.fromEntries(Object.entries(g).map(([k, v]) => [k, v.map((x) => x.mekan.id)]))
  }

  it('Kütüphane tüm filtrelerde uygun eşleşme', () => {
    expect(grupla(FILTRELER.map((f) => f.anahtar)).uygun).toEqual([1])
  })

  it('"Sessiz" filtresinde üç grup da temsil edilir; Çalışma Salonu 49 dB (sınıra yakın) → uygun değil', () => {
    const g = grupla(['sessiz'])
    expect(g.uygun).toEqual([1])
    expect(g.eksik).toEqual(expect.arrayContaining([4, 5]))
    expect(g.uygun_degil).toEqual(expect.arrayContaining([2, 3]))
  })

  it('"Orta gürültü" filtresinde Çalışma Salonu (49 dB) uygun', () => {
    expect(grupla(['orta_gurultu']).uygun).toEqual(expect.arrayContaining([1, 2]))
  })

  it('Çalışma Salonu: asansör çalışmıyor → uygun değil; açıkta floresan teyitsiz → eksik', () => {
    expect(grupla(['asansor']).uygun_degil).toContain(2)
    expect(grupla(['floresan_yok']).eksik).toContain(2)
  })

  it('"Açıkta floresan yok" filtresi örnek veride çalışır (doğrulanmış "yok" → uygun, teyitsiz/eksik → eksik)', () => {
    const g = grupla(['floresan_yok'])
    expect(g.uygun).toEqual(expect.arrayContaining([1, 3]))
    expect(g.eksik).toEqual(expect.arrayContaining([2, 4, 5]))
  })
})

describe('filtreleriCoz', () => {
  it('geçersizleri ve tekrarları atar, sabit sırayla döner', () => {
    expect(filtreleriCoz('sessiz,yok_boyle,basamaksiz,sessiz')).toEqual(['basamaksiz', 'sessiz'])
  })
  it('boş parametre', () => {
    expect(filtreleriCoz(null)).toEqual([])
    expect(filtreleriCoz('')).toEqual([])
  })
})

describe('tanımlar parametre olarak gelir (veritabanından yönetilen filtreler)', () => {
  const { dizin, mekan } = kur({ kat: 0, alanlar: [['mekan', 1, 'baskin_isik', 'led', D], ['mekan', 1, 'muzik', 'yok', D]] })

  it('yeni bir filtre kod değişmeden çalışır', () => {
    const muziksiz = { anahtar: 'muziksiz', etiket: 'Müzik yok', seviye: 'mekan', kosullar: [[{ alan: 'muzik', degerler: ['yok'] }]], aktif: true, sira: 5 }
    const tanim = tanimlarOlustur({ kriterler: KRITERLER, filtreler: [...FILTRELER, muziksiz] })
    expect(mekanEslesmesi(mekan, ['muziksiz'], dizin, tanim).sonuc).toBe('uygun')
    expect(tanim.filtreler[0].anahtar).toBe('muziksiz') // sira 5: en başta
  })

  it('arşivlenmiş filtre yok sayılır (URL’de olsa da)', () => {
    const tanim = tanimlarOlustur({ kriterler: KRITERLER, filtreler: FILTRELER.map((f) => (f.anahtar === 'dogal_isik' ? { ...f, aktif: false } : f)) })
    expect(tanim.filtreleriCoz('dogal_isik,asansor')).toEqual(['asansor'])
    expect(mekanEslesmesi(mekan, ['dogal_isik'], dizin, tanim).sonuc).toBeNull()
    expect(mekanEslesmesi(mekan, ['dogal_isik'], dizin, TANIM).sonuc).toBe('uygun_degil')
  })

  it('taslak filtre önizlemesi: uygun / eksik / uygun değil sayıları', () => {
    const taslak = { anahtar: 'x', seviye: 'mekan', kosullar: [[{ alan: 'baskin_isik', degerler: ['led'] }]] }
    expect(filtreOnizlemesi(taslak, dizin.mekanlar, dizin)).toEqual({ uygun: 1, eksik: 0, uygun_degil: 0 })
    expect(filtreOnizlemesi({ ...taslak, kosullar: [[{ alan: 'oturma', degerler: ['seyrek'] }]] }, dizin.mekanlar, dizin)).toEqual({ uygun: 0, eksik: 1, uygun_degil: 0 })
  })
})
