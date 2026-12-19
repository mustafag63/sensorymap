// Bellekteki örnek kaynağın kuralları supabase/tests/senaryolar.sql ile aynı olmalı.
import { beforeEach, describe, expect, it, vi } from 'vitest'

let kimlik
vi.stubGlobal('localStorage', {
  getItem: () => kimlik,
  setItem: (_, v) => {
    kimlik = v
  },
})
const kullanici = (n) => {
  kimlik = `00000000-0000-4000-8000-1000000000${String(n).padStart(2, '0')}`
}

const kaynak = await import('./ornek.js')
const alan = async (nt, id, ad) => (await kaynak.verileriGetir()).alanlar.find((a) => a.nesne_turu === nt && a.nesne_id === id && a.alan_adi === ad)
const oylar = async (nt, id, ad) => (await kaynak.verileriGetir()).topluluk.alanlar.find((a) => a.nesne_turu === nt && a.nesne_id === id && a.alan_adi === ad)
const yer = (nesne_turu, nesne_id, alan_adi) => ({ nesne_turu, nesne_id, alan_adi })
const surumu = async (y) => (await alan(y.nesne_turu, y.nesne_id, y.alan_adi))?.surum ?? 0
const duzenle = async (y, deger) => kaynak.alanDuzenle({ ...y, deger, surum: await surumu(y) })
const oyla = async (y, evet, ek = {}) => kaynak.oyVer({ ...y, evet, surum: await surumu(y), ...ek })
const kayit = async (islem) => (await kaynak.toplulukKaydi({ sinir: 500 })).find((k) => k.islem === islem)

describe('örnek kaynak: düzenleme ve oy kuralları', () => {
  beforeEach(() => kullanici(1))
  const OTURMA = yer('mekan', 5, 'oturma')
  const ISIK = yer('mekan', 1, 'baskin_isik')

  it('boş alanı düzenlemek → teyitsiz; herkese görünür, sahibi kendisi', async () => {
    expect(await duzenle(OTURMA, 'seyrek')).toMatchObject({ degisti: true, surum: 1 })
    expect(await alan('mekan', 5, 'oturma')).toMatchObject({ deger: 'seyrek', durum: 'teyitsiz', kaynak: 'kullanici', onceki_deger: null })
    expect(await oylar('mekan', 5, 'oturma')).toMatchObject({ evet: 0, hayir: 0, kendi: true })
  })

  it('kişi kendi düzenlemesini doğrulayamaz', async () => {
    await expect(oyla(OTURMA, true)).rejects.toThrow(/Kendi eklediğin/)
  })

  it('aynı kişinin ikinci oyu sayılmaz; 2 bağımsız Evet → doğrulanmış', async () => {
    kullanici(2)
    await oyla(OTURMA, true)
    await oyla(OTURMA, true)
    expect(await oylar('mekan', 5, 'oturma')).toMatchObject({ evet: 1, benim: true, kendi: false })
    expect((await alan('mekan', 5, 'oturma')).durum).toBe('teyitsiz')
    kullanici(3)
    await oyla(OTURMA, true)
    expect((await alan('mekan', 5, 'oturma')).durum).toBe('dogrulanmis')
  })

  it('doğrulanmış değeri değiştirmek onu Doğrulanmadı yapar, önceki değer saklanır; 2 Evet kesinleştirir', async () => {
    await duzenle(ISIK, 'led')
    expect(await alan('mekan', 1, 'baskin_isik')).toMatchObject({ deger: 'led', durum: 'teyitsiz', onceki_deger: 'dogal' })
    kullanici(4)
    await oyla(ISIK, true)
    kullanici(5)
    await oyla(ISIK, true)
    expect(await alan('mekan', 1, 'baskin_isik')).toMatchObject({ deger: 'led', durum: 'dogrulanmis', onceki_deger: null })
  })

  it('aynı değeri seçmek düzenleme sayılmaz', async () => {
    const once = await alan('mekan', 1, 'oturma')
    expect(await duzenle(yer('mekan', 1, 'oturma'), once.deger)).toMatchObject({ degisti: false })
    expect(await alan('mekan', 1, 'oturma')).toEqual(once)
  })

  it('2 Hayır doğrulanmış değeri düşürür (kayıtta işaretli); biri vazgeçince geri gelir', async () => {
    kullanici(6)
    await oyla(OTURMA, false)
    expect((await alan('mekan', 5, 'oturma')).durum).toBe('dogrulanmis')
    kullanici(7)
    await oyla(OTURMA, false)
    expect(await alan('mekan', 5, 'oturma')).toMatchObject({ deger: 'seyrek', durum: 'teyitsiz' })
    expect(await kayit('dustu')).toMatchObject({ nesne_id: 5, alan_adi: 'oturma', geri_alinabilir: true })
    await oyla(OTURMA, true)
    expect((await alan('mekan', 5, 'oturma')).durum).toBe('dogrulanmis')
  })

  it('Geri al önceki değeri ve durumu getirir; başkası geri alamaz, ikinci kez alınamaz', async () => {
    const y = yer('mekan', 1, 'oturma')
    const once = await alan('mekan', 1, 'oturma')
    const { id } = await duzenle(y, once.deger === 'sik' ? 'seyrek' : 'sik')
    kullanici(2)
    await expect(kaynak.duzenlemeGeriAl(id)).rejects.toThrow(/geri alınamaz/)
    kullanici(1)
    await kaynak.duzenlemeGeriAl(id)
    expect(await alan('mekan', 1, 'oturma')).toMatchObject({ deger: once.deger, durum: once.durum, onceki_deger: null })
    await expect(kaynak.duzenlemeGeriAl(id)).rejects.toThrow(/geri alınamaz/)
  })

  it('eski sürüme düzenleme ve oy reddedilir', async () => {
    await expect(kaynak.alanDuzenle({ ...ISIK, deger: 'dogal', surum: 1 })).rejects.toThrow(/az önce değişti/)
    await expect(kaynak.oyVer({ ...ISIK, evet: true, surum: 1 })).rejects.toThrow(/az önce değişti/)
  })

  it('gürültü düzenlemesi ölçüm zamanını kaydeder, cihazı boş bırakır', async () => {
    await duzenle(yer('mekan', 5, 'gurultu_yogun'), 'orta')
    expect(await alan('mekan', 5, 'gurultu_yogun')).toMatchObject({ olcum_cihazi: null })
    expect((await alan('mekan', 5, 'gurultu_yogun')).olcum_zamani).toBeTruthy()
  })

  it('geçersiz değer ve olmayan kayıt reddedilir', async () => {
    await expect(duzenle(OTURMA, 'kalabalik')).rejects.toThrow()
    await expect(duzenle(yer('mekan', 999, 'oturma'), 'seyrek')).rejects.toThrow()
    await expect(kaynak.hataBildir({ nesne_turu: 'mekan', nesne_id: 1, aciklama: '   ' })).rejects.toThrow()
  })

  it('ekip gürültü değerini ölçüm cihazıyla kaydeder; ondalıklı sayı kabul edilir', async () => {
    await kaynak.alanKaydet({ nesne_turu: 'mekan', nesne_id: 5, alan_adi: 'gurultu_sakin', deger: 'sessiz', yerinde: true, olcum_zamani: '2026-11-06T09:00:00.000Z', olcum_cihazi: 'spl_metre' })
    expect(await alan('mekan', 5, 'gurultu_sakin')).toMatchObject({ durum: 'dogrulanmis', kaynak: 'ekip', olcum_cihazi: 'spl_metre' })
    await kaynak.alanKaydet({ nesne_turu: 'giris', nesne_id: 4, alan_adi: 'esik_cm', deger: '1.3', yerinde: false })
    expect(await alan('giris', 4, 'esik_cm')).toMatchObject({ deger: '1.3', durum: 'teyitsiz' })
  })

  it('kaldırılan alan ve değerler reddedilir (2026-11-27)', async () => {
    await expect(duzenle(yer('giris', 4, 'rampa_durumu'), 'uygun')).rejects.toThrow()
    await expect(duzenle(yer('giris', 4, 'rampa_var'), 'gerek_yok')).rejects.toThrow()
    await expect(duzenle(yer('mekan', 5, 'gun_isigi'), 'var')).rejects.toThrow()
  })

  it('sayı ve metin yazılamaz, hazır seçenekten seçilir; dB kapalı', async () => {
    await expect(duzenle(yer('giris', 4, 'kapi_genisligi_cm'), '90')).rejects.toThrow('Geçersiz değer.')
    await expect(duzenle(yer('giris', 4, 'acik_saatler'), '08-22')).rejects.toThrow('Geçersiz değer.')
    await expect(duzenle(yer('mekan', 5, 'gurultu_yogun_db'), '45')).rejects.toThrow(/buradan değiştirilemez/)
    expect((await duzenle(yer('giris', 4, 'kapi_genisligi_cm'), '>=90')).degisti).toBe(true)
    expect(await alan('giris', 4, 'kapi_genisligi_cm')).toMatchObject({ deger: '>=90', durum: 'teyitsiz' })
  })

  it('ekibin kesin sayısı seçilen aralıktaysa değişmez; farklı aralık doğrulanmış sayıyı "önceki" yapar', async () => {
    kullanici(8)
    expect((await duzenle(yer('giris', 1, 'esik_cm'), '<=1.3')).degisti).toBe(false)
    expect(await alan('giris', 1, 'esik_cm')).toMatchObject({ deger: '1', durum: 'dogrulanmis' })
    expect((await duzenle(yer('giris', 1, 'esik_cm'), '>1.3')).degisti).toBe(true)
    expect(await alan('giris', 1, 'esik_cm')).toMatchObject({ deger: '>1.3', durum: 'teyitsiz', onceki_deger: '1' })
  })

  it('mekân türü: satır yokken mekanlar.tur önceki doğrulanmış bilgi olur', async () => {
    kullanici(8)
    expect((await duzenle(yer('mekan', 4, 'mekan_turu'), 'kafe')).degisti).toBe(false)
    expect((await duzenle(yer('mekan', 4, 'mekan_turu'), 'spor')).degisti).toBe(true)
    expect(await alan('mekan', 4, 'mekan_turu')).toMatchObject({ deger: 'spor', durum: 'teyitsiz', onceki_deger: 'kafe' })
  })

  it('ekip dB ölçünce yoğun saat gürültüsü düzenlenemez ve oylanamaz; "Şu an nasıl?" açık kalır', async () => {
    await kaynak.alanKaydet({ nesne_turu: 'mekan', nesne_id: 5, alan_adi: 'gurultu_yogun_db', deger: '46.5', yerinde: true, olcum_zamani: '2026-11-27T12:00:00.000Z', olcum_cihazi: 'ipad_niosh' })
    expect(await alan('mekan', 5, 'gurultu_yogun_db')).toMatchObject({ deger: '46.5', durum: 'dogrulanmis', olcum_cihazi: 'ipad_niosh' })
    await expect(duzenle(yer('mekan', 5, 'gurultu_yogun'), 'sessiz')).rejects.toThrow(/ekip ölçtü/)
    kullanici(2)
    await expect(oyla(yer('mekan', 5, 'gurultu_yogun'), true)).rejects.toThrow(/ekip ölçtü/)
    await expect(oyla(yer('mekan', 5, 'gurultu_yogun_db'), true)).rejects.toThrow(/ekip ölçtü/)
    await kaynak.anlikOyVer({ mekan_id: 5, tur: 'gurultu', deger: 'gurultulu' })
    const { topluluk } = await kaynak.verileriGetir()
    expect(topluluk.anlik).toContainEqual(expect.objectContaining({ mekan_id: 5, tur: 'gurultu', deger: 'gurultulu', kisi: 1, benim: true }))
  })

  it('anlık oy kişi başına bir; 2 saat sonra görünmez; kayıtlı bilgiyi değiştirmez', async () => {
    const once = (await kaynak.verileriGetir()).alanlar
    await kaynak.anlikOyVer({ mekan_id: 2, tur: 'kalabalik', deger: 'az' })
    await kaynak.anlikOyVer({ mekan_id: 2, tur: 'kalabalik', deger: 'cok' })
    const son = await kaynak.verileriGetir()
    expect(son.topluluk.anlik.filter((x) => x.mekan_id === 2)).toEqual([expect.objectContaining({ deger: 'cok', kisi: 1 })])
    expect(son.alanlar).toEqual(once)
    vi.useFakeTimers({ now: Date.now() + 2 * 3600 * 1000 + 1000 })
    expect((await kaynak.verileriGetir()).topluluk.anlik).toEqual([])
    vi.useRealTimers()
    await expect(kaynak.anlikOyVer({ mekan_id: 2, tur: 'gurultu', deger: '52' })).rejects.toThrow()
  })

  it('etiket eklenir ve kalkar; karşılığı olan etiket itiraz oyu sayılır', async () => {
    const A = yer('mekan', 5, 'asansor_calisiyor')
    await kaynak.alanKaydet({ ...A, deger: 'evet', yerinde: true })
    kullanici(2)
    const istek = { etiket: 'asansor_calismiyordu', nesne_turu: 'mekan', nesne_id: 5, mekan_id: 5 }
    await kaynak.etiketSec({ ...istek, secili: true })
    expect(await oylar('mekan', 5, 'asansor_calisiyor')).toMatchObject({ hayir: 1, benim: false })
    expect((await kaynak.verileriGetir()).topluluk.etiketler).toContainEqual({ etiket: 'asansor_calismiyordu', nesne_turu: 'mekan', nesne_id: 5, kisi: 1, benim: true })
    await kaynak.etiketSec({ ...istek, secili: false })
    expect(await oylar('mekan', 5, 'asansor_calisiyor')).toBeUndefined()
    await expect(kaynak.etiketSec({ ...istek, etiket: 'yok_boyle', secili: true })).rejects.toThrow()
  })

  it('hız sınırı: 10 dakikada 10 düzenleme', async () => {
    kullanici(20)
    const y = yer('mekan', 4, 'sessiz_alan')
    for (let i = 0; i < 10; i++) await duzenle(y, i % 2 ? 'var' : 'yok')
    await expect(duzenle(y, 'yok')).rejects.toThrow('Çok hızlı gidiyorsun, biraz sonra tekrar dene.')
  })

  it('panel: tek geri al önceki değeri getirir ve kayda geçer; oturumun tümü geri alınır', async () => {
    const y = yer('mekan', 4, 'sessiz_alan')
    const satir = (await kaynak.toplulukKaydi({ nesne_turu: 'mekan', nesne_id: 4 })).find((k) => k.geri_alinabilir)
    expect(satir.eski.deger).toBe('yok')
    await kaynak.toplulukGeriAl('duzenleme', satir.id)
    expect((await alan('mekan', 4, 'sessiz_alan')).deger).toBe('yok')
    expect(await kayit('ekip_geri_al')).toMatchObject({ nesne_id: 4, oturum: null })
    expect(await kaynak.oturumuGeriAl(satir.oturum)).toMatchObject({ duzenleme: 9, atlanan: 0 })
    expect((await alan(y.nesne_turu, y.nesne_id, y.alan_adi)).deger).toBeNull()
  })

  it('özet ve kayıt listesi anonim kimlik içermez', async () => {
    const { topluluk } = await kaynak.verileriGetir()
    expect(topluluk.alanlar.length).toBeGreaterThan(0)
    const metin = JSON.stringify([topluluk, await kaynak.toplulukKaydi({ sinir: 500 })])
    expect(metin).not.toMatch(/anonim_id|00000000-0000-4000/)
  })

  it('localStorage erişimi hata verirse bellekte kimlikle çalışmaya devam eder', async () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('SecurityError')
      },
      setItem: () => {
        throw new Error('SecurityError')
      },
    })
    await expect(kaynak.verileriGetir()).resolves.toBeTruthy()
    await expect(duzenle(yer('mekan', 5, 'muzik'), 'yok')).resolves.toMatchObject({ degisti: true })
  })
})

describe('örnek kaynak: kayıt silme (ON DELETE CASCADE + nesne_temizle karşılığı)', () => {
  it('mekân silinince kriter değerleri ve hata kayıtları da gider', async () => {
    await kaynak.hataBildir({ nesne_turu: 'mekan', nesne_id: 4, aciklama: 'deneme' })
    await kaynak.kayitSil('mekanlar', 4)
    const v = await kaynak.verileriGetir()
    expect(v.mekanlar.some((m) => m.id === 4)).toBe(false)
    expect(v.alanlar.some((a) => a.nesne_turu === 'mekan' && a.nesne_id === 4)).toBe(false)
    expect((await kaynak.hataBildirimleriGetir()).some((h) => h.nesne_turu === 'mekan' && h.nesne_id === 4)).toBe(false)
  })

  it('bina silinince girişleri, mekânları ve onların alanları da gider', async () => {
    const once = await kaynak.verileriGetir()
    const girisIdleri = once.girisler.filter((g) => g.bina_id === 1).map((g) => g.id)
    const mekanIdleri = once.mekanlar.filter((m) => m.bina_id === 1).map((m) => m.id)
    expect(girisIdleri.length + mekanIdleri.length).toBeGreaterThan(0)
    await kaynak.kayitSil('binalar', 1)
    const v = await kaynak.verileriGetir()
    expect(v.binalar.some((b) => b.id === 1)).toBe(false)
    expect(v.girisler.some((g) => g.bina_id === 1)).toBe(false)
    expect(v.mekanlar.some((m) => m.bina_id === 1)).toBe(false)
    const kalanAlan = (nt, idler) => v.alanlar.some((a) => a.nesne_turu === nt && idler.includes(a.nesne_id))
    expect(kalanAlan('giris', girisIdleri) || kalanAlan('mekan', mekanIdleri)).toBe(false)
    expect(v.binalar.length).toBe(once.binalar.length - 1)
  })

  it('olmayan kayıt ve izinsiz tablo reddedilir', async () => {
    await expect(kaynak.kayitSil('mekanlar', 999)).rejects.toThrow()
    await expect(kaynak.kayitSil('alanlar', 1)).rejects.toThrow()
  })
})

describe('örnek kaynak: kriter ve filtre tanımları (migration 20261204120000 ile aynı davranış)', () => {
  const tanimlar = async () => {
    const v = await kaynak.verileriGetir()
    return { k: v.kriterTanimlari, f: v.filtreTanimlari }
  }
  const yeniKriter = { anahtar: 'kapi_tutamagi', nesne: 'giris', grup: 'fiziksel', etiket: 'Kapı tutamağı', tip: 'secim',
    secenekler: [{ deger: 'var', etiket: 'Var' }, { deger: 'yok', etiket: 'Yok' }], sira: 105 }

  it('başlangıçta 28 kriter ve 8 filtre gelir', async () => {
    const { k, f } = await tanimlar()
    expect(k).toHaveLength(28)
    expect(f).toHaveLength(8)
  })

  it('kriter eklenir, değişiklik kaydına "ekle" düşer; aynı anahtar ikinci kez eklenemez', async () => {
    await kaynak.kriterKaydet(yeniKriter, { yeni: true })
    expect((await tanimlar()).k.some((x) => x.anahtar === 'kapi_tutamagi')).toBe(true)
    expect((await kaynak.degisiklikleriGetir())[0]).toMatchObject({ tablo: 'kriter_tanimlari', anahtar: 'kapi_tutamagi', islem: 'ekle' })
    await expect(kaynak.kriterKaydet(yeniKriter, { yeni: true })).rejects.toThrow(/zaten kullanılıyor/)
  })

  it('filtrede kullanılan kriter arşivlenemez (SQL ile aynı mesaj)', async () => {
    const isik = (await tanimlar()).k.find((x) => x.anahtar === 'baskin_isik')
    await expect(kaynak.kriterKaydet({ ...isik, aktif: false })).rejects.toThrow('“Baskın ışık” şu aktif filtrelerde kullanılıyor: “Doğal ışık”.')
  })

  it('arşivlenen kriterin değeri durur, yeni değer yazılamaz; geri alınınca döner', async () => {
    await kaynak.alanKaydet({ nesne_turu: 'giris', nesne_id: 1, alan_adi: 'kapi_tutamagi', deger: 'var', yerinde: true })
    const k = (await tanimlar()).k.find((x) => x.anahtar === 'kapi_tutamagi')
    await kaynak.kriterKaydet({ ...k, aktif: false })
    expect((await kaynak.degisiklikleriGetir())[0].islem).toBe('arsivle')
    expect(await alan('giris', 1, 'kapi_tutamagi')).toMatchObject({ deger: 'var', durum: 'dogrulanmis' })
    await expect(kaynak.alanKaydet({ nesne_turu: 'giris', nesne_id: 2, alan_adi: 'kapi_tutamagi', deger: 'yok' })).rejects.toThrow(/arşivde/)
    await expect(kaynak.kriterKaydet({ ...k, tip: 'metin', secenekler: null })).rejects.toThrow(/1 kayıtta değeri var/)
    await kaynak.kriterKaydet({ ...k, aktif: true })
    expect((await kaynak.degisiklikleriGetir())[0].islem).toBe('geri_al')
  })

  it('yeni filtre eklenir; sıralama değişiklikleri kaydedilir', async () => {
    await kaynak.filtreKaydet({ anahtar: 'muziksiz', etiket: 'Müzik yok', seviye: 'mekan', kosullar: [[{ alan: 'muzik', degerler: ['yok'] }]], sira: 5 }, { yeni: true })
    await kaynak.tanimlariSirala('filtre', [{ anahtar: 'muziksiz', sira: 95 }])
    const f = (await tanimlar()).f.find((x) => x.anahtar === 'muziksiz')
    expect(f).toMatchObject({ aktif: true, sira: 95 })
    expect((await kaynak.degisiklikleriGetir({ tablo: 'filtre_tanimlari' })).map((d) => d.islem)).toEqual(['guncelle', 'ekle'])
  })

  it('değişmeyen kayıt değişiklik kaydına düşmez', async () => {
    const once = (await kaynak.degisiklikleriGetir({ sinir: 200 })).length
    const m = (await tanimlar()).k.find((x) => x.anahtar === 'muzik')
    await kaynak.kriterKaydet(m)
    expect((await kaynak.degisiklikleriGetir({ sinir: 200 })).length).toBe(once)
  })
})
