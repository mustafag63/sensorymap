import { describe, expect, it } from 'vitest'
import { KRITERLER } from '../data/kriterler.js'
import { VARSAYILAN_TANIMLAR as T } from './tanimlar.js'
import { dizinOlustur } from './dizin.js'
import {
  bagliAktif,
  bosSatir,
  degisenAnahtarlar,
  doluluk,
  eksiklik,
  kayitListesi,
  kayitSatirlari,
  kriterleriKopyala,
  sadelestir,
  satiriTemizle,
  tumunuDogrula,
} from './panelKriter.js'

const { kriterBul, nesneKriterleri } = T

const satir = (deger, yerinde = false) => ({ ...bosSatir(), deger, yerinde })
const bosSatirlar = (nesne) => Object.fromEntries(nesneKriterleri(nesne).map((k) => [k.anahtar, bosSatir()]))
const girisToplam = nesneKriterleri('giris').length
const mekanToplam = nesneKriterleri('mekan').length
const bagliGiris = nesneKriterleri('giris').filter((k) => k.bagli).length
const bagliMekan = nesneKriterleri('mekan').filter((k) => k.bagli).length

describe('bağlı alanlar', () => {
  const genislik = kriterBul('rampa_genislik_cm')
  it('üst alan "var" ise aktif', () => {
    expect(bagliAktif(genislik, { rampa_var: satir('var') })).toBe(true)
  })
  it('üst alan "yok" ya da boşsa pasif', () => {
    expect(bagliAktif(genislik, { rampa_var: satir('yok') })).toBe(false)
    expect(bagliAktif(genislik, { rampa_var: satir('') })).toBe(false)
    expect(bagliAktif(genislik, {})).toBe(false)
  })
  it('bağlı olmayan kriter her zaman aktif', () => {
    expect(bagliAktif(kriterBul('basamaksiz'), {})).toBe(true)
  })
})

describe('doluluk sayacı', () => {
  it('boş girişte bağlı alanlar paydaya girmez', () => {
    expect(doluluk(T, 'giris', bosSatirlar('giris'))).toEqual({ dolu: 0, toplam: girisToplam - bagliGiris, dogrulanmis: 0 })
  })

  it('rampa "var" olunca rampa alanları sayılır; doğrulanmışlar ayrı sayılır', () => {
    const s = { ...bosSatirlar('giris'), rampa_var: satir('var', true), rampa_genislik_cm: satir('130'), basamaksiz: satir('var', true) }
    expect(doluluk(T, 'giris', s)).toEqual({ dolu: 3, toplam: girisToplam, dogrulanmis: 2 })
  })

  it('rampa "yok" iken kayıtlı rampa genişliği sayılmaz', () => {
    const s = { ...bosSatirlar('giris'), rampa_var: satir('yok'), rampa_genislik_cm: satir('130') }
    expect(doluluk(T, 'giris', s)).toEqual({ dolu: 1, toplam: girisToplam - bagliGiris, dogrulanmis: 0 })
  })

  it('gruba göre sayar (mekân: fiziksel + duyusal = toplam)', () => {
    const s = bosSatirlar('mekan')
    const f = doluluk(T, 'mekan', s, 'fiziksel')
    const d = doluluk(T, 'mekan', s, 'duyusal')
    expect(f.toplam + d.toplam).toBe(mekanToplam - bagliMekan)
  })

  it('boşluk karakteri dolu sayılmaz', () => {
    expect(doluluk(T, 'giris', { ...bosSatirlar('giris'), acik_saatler: satir('  ') }).dolu).toBe(0)
  })

  it('eksiklik: boş alan ve doğrulanmamış değer ayrı', () => {
    expect(eksiklik({ dolu: 3, toplam: 3, dogrulanmis: 3 })).toEqual({ bos: false, dogrulanmamis: false })
    expect(eksiklik({ dolu: 2, toplam: 3, dogrulanmis: 2 })).toEqual({ bos: true, dogrulanmamis: false })
    expect(eksiklik({ dolu: 3, toplam: 3, dogrulanmis: 1 })).toEqual({ bos: false, dogrulanmamis: true })
  })
})

describe('kaydedilmemiş değişiklikler', () => {
  it('yalnızca farklı satırları döner', () => {
    const a = { basamaksiz: satir('var'), esik_cm: satir('1') }
    expect(degisenAnahtarlar(a, { ...a })).toEqual([])
    expect(degisenAnahtarlar(a, { ...a, esik_cm: satir('1', true) })).toEqual(['esik_cm'])
    expect(degisenAnahtarlar(a, { ...a, basamaksiz: satir('') })).toEqual(['basamaksiz'])
  })

  it('temizlenen satır boşalır ve kaydedilince "veri yok" olur', () => {
    const t = satiriTemizle()
    expect(t).toEqual({ deger: '', yerinde: false, olcum_zamani: '', olcum_cihazi: '' })
  })
})

describe('toplu "yerinde doğrulandı"', () => {
  it('yalnızca dolu ve aktif satırları işaretler', () => {
    const s = {
      ...bosSatirlar('giris'),
      basamaksiz: satir('var'),
      rampa_var: satir('yok'),
      rampa_genislik_cm: satir('130'),
    }
    const y = tumunuDogrula(T, 'giris', s)
    expect(y.basamaksiz.yerinde).toBe(true)
    expect(y.rampa_var.yerinde).toBe(true)
    expect(y.rampa_genislik_cm.yerinde).toBe(false) // rampa yok: pasif alan doğrulanmaz
    expect(y.esik_cm.yerinde).toBe(false) // boş
    expect(s.basamaksiz.yerinde).toBe(false) // girdi değişmez
  })
})

describe('başka mekândan kopyalama', () => {
  const kaynak = {
    ...bosSatirlar('mekan'),
    baskin_isik: satir('dogal', true),
    oturma: satir('seyrek', true),
    gurultu_yogun: { ...satir('sessiz', true), olcum_zamani: '2026-11-25T12:00', olcum_cihazi: 'ipad_niosh' },
    gurultu_sakin: satir('sessiz', true),
    gurultu_yogun_db: satir('46.1', true),
  }

  it('olcum: true olan hiçbir alanı kopyalamaz', () => {
    const hedef = { ...bosSatirlar('mekan'), gurultu_yogun: satir('orta') }
    const { satirlar, atlanan } = kriterleriKopyala(T, 'mekan', hedef, kaynak)
    expect(satirlar.gurultu_yogun).toEqual(satir('orta'))
    expect(satirlar.gurultu_sakin).toEqual(bosSatir())
    expect(satirlar.gurultu_yogun_db).toEqual(bosSatir())
    const olcumler = KRITERLER.filter((k) => k.nesne === 'mekan' && k.olcum).map((k) => k.anahtar)
    expect(atlanan.sort()).toEqual(olcumler.sort())
  })

  it('"yerinde doğrulandı" işaretini kopyalamaz', () => {
    const { satirlar, kopyalanan } = kriterleriKopyala(T, 'mekan', bosSatirlar('mekan'), kaynak)
    expect(satirlar.baskin_isik).toEqual(satir('dogal', false))
    expect(satirlar.oturma).toEqual(satir('seyrek', false))
    expect(kopyalanan.sort()).toEqual(['baskin_isik', 'oturma'])
  })

  it('hedefte aynı değer varsa doğrulamasını korur ve kopyalanan sayılmaz', () => {
    const hedef = { ...bosSatirlar('mekan'), oturma: satir('seyrek', true) }
    const { satirlar, kopyalanan } = kriterleriKopyala(T, 'mekan', hedef, kaynak)
    expect(satirlar.oturma).toEqual(satir('seyrek', true))
    expect(kopyalanan).toEqual(['baskin_isik'])
  })

  it('kaynakta boş olan alan hedefteki değeri silmez', () => {
    const hedef = { ...bosSatirlar('mekan'), muzik: satir('var', true) }
    expect(kriterleriKopyala(T, 'mekan', hedef, kaynak).satirlar.muzik).toEqual(satir('var', true))
  })
})

describe('kayıt listesi', () => {
  const dizin = dizinOlustur({
    binalar: [
      { id: 1, ad: 'Çelik' },
      { id: 2, ad: 'Ana Fabrika' },
      { id: 3, ad: 'Boş Bina' },
    ],
    girisler: [{ id: 10, bina_id: 1, ad: 'Ana giriş' }],
    mekanlar: [
      { id: 20, bina_id: 1, ad: 'Okuma salonu', kat: 0 },
      { id: 21, bina_id: 2, ad: 'Koridorlar', kat: 0 },
    ],
    alanlar: [
      // Çelik girişinin bütün (bağlı olmayan) alanları doğrulanmış
      ...nesneKriterleri('giris')
        .filter((k) => !k.bagli)
        .map((k) => ({ nesne_turu: 'giris', nesne_id: 10, alan_adi: k.anahtar, deger: k.anahtar === 'rampa_var' ? 'yok' : 'x', durum: 'dogrulanmis' })),
      { nesne_turu: 'mekan', nesne_id: 20, alan_adi: 'oturma', deger: 'seyrek', durum: 'teyitsiz' },
    ],
  })

  const anahtarlar = (l) => l.map((x) => `${x.tablo}:${x.kayit.id}`)

  it('kayıtlı veriden doluluk hesaplar', () => {
    expect(kayitSatirlari(dizin, 'mekan', 20).oturma).toEqual({ deger: 'seyrek', yerinde: false, olcum_zamani: '', olcum_cihazi: '' })
    const giris = kayitListesi(dizin).find((x) => x.tablo === 'girisler')
    expect(giris.doluluk).toEqual({ dolu: girisToplam - bagliGiris, toplam: girisToplam - bagliGiris, dogrulanmis: girisToplam - bagliGiris })
    expect(giris.eksik).toEqual({ bos: false, dogrulanmamis: false })
  })

  it('bina adına, sonra türe, sonra ada göre sıralar', () => {
    expect(anahtarlar(kayitListesi(dizin))).toEqual([
      'binalar:2',
      'mekanlar:21',
      'binalar:3',
      'binalar:1',
      'girisler:10',
      'mekanlar:20',
    ])
  })

  it('Türkçe harflerden bağımsız arar; binanın adı da aranır', () => {
    expect(anahtarlar(kayitListesi(dizin, { metin: 'celik' }))).toEqual(['binalar:1', 'girisler:10', 'mekanlar:20'])
    expect(anahtarlar(kayitListesi(dizin, { metin: 'OKUMA' }))).toEqual(['mekanlar:20'])
    expect(sadelestir('KÜTÜPHANE İç Alan')).toBe('kutuphane ic alan')
  })

  it('türe göre süzer', () => {
    expect(anahtarlar(kayitListesi(dizin, { tur: 'mekanlar' }))).toEqual(['mekanlar:21', 'mekanlar:20'])
  })

  it('"Boş alanı olanlar": bina, çocuklarından biri boşsa listelenir', () => {
    expect(anahtarlar(kayitListesi(dizin, { bos: true }))).toEqual(['binalar:2', 'mekanlar:21', 'binalar:1', 'mekanlar:20'])
  })

  it('"Doğrulanmamış değeri olanlar": yalnızca teyitsiz değeri olanlar', () => {
    expect(anahtarlar(kayitListesi(dizin, { dogrulanmamis: true }))).toEqual(['binalar:1', 'mekanlar:20'])
  })

  it('bina satırı giriş ve mekân sayısını taşır', () => {
    const celik = kayitListesi(dizin).find((x) => x.tablo === 'binalar' && x.kayit.id === 1)
    expect([celik.girisSayisi, celik.mekanSayisi, celik.doluluk]).toEqual([1, 1, null])
  })
})
