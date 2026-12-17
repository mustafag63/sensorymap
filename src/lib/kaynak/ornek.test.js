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
const bekleyen = async (nt, id, ad) => (await kaynak.verileriGetir()).bekleyenBildirimler.find((b) => b.nesne_turu === nt && b.nesne_id === id && b.alan_adi === ad)

describe('örnek kaynak: bildirim ve teyit kuralları', () => {
  beforeEach(() => kullanici(1))

  it('veri olmayan alana bildirim → teyitsiz', async () => {
    await kaynak.bildirimGonder({ nesne_turu: 'mekan', nesne_id: 5, alan_adi: 'oturma', deger: 'seyrek' })
    expect(await alan('mekan', 5, 'oturma')).toMatchObject({ deger: 'seyrek', durum: 'teyitsiz', kaynak: 'kullanici' })
    expect((await bekleyen('mekan', 5, 'oturma')).kendi).toBe(true)
  })

  it('kişi kendi bildirimini teyit edemez', async () => {
    const b = await bekleyen('mekan', 5, 'oturma')
    await expect(kaynak.teyitEt(b.id)).rejects.toThrow(/Kendi bildiriminizi/)
  })

  it('aynı kişi iki kez teyit edemez; 2 bağımsız teyit → doğrulanmış', async () => {
    const b = await bekleyen('mekan', 5, 'oturma')
    kullanici(2)
    await kaynak.teyitEt(b.id)
    await expect(kaynak.teyitEt(b.id)).rejects.toThrow(/zaten doğruladınız/)
    expect((await alan('mekan', 5, 'oturma')).durum).toBe('teyitsiz')
    kullanici(3)
    await kaynak.teyitEt(b.id)
    expect((await alan('mekan', 5, 'oturma')).durum).toBe('dogrulanmis')
    expect(await bekleyen('mekan', 5, 'oturma')).toBeUndefined()
  })

  it('doğrulanmış değerle çelişen bildirim değeri silmez, 2 teyitle yer değiştirir', async () => {
    await kaynak.bildirimGonder({ nesne_turu: 'mekan', nesne_id: 1, alan_adi: 'baskin_isik', deger: 'led' })
    expect(await alan('mekan', 1, 'baskin_isik')).toMatchObject({ deger: 'dogal', durum: 'dogrulanmis' })
    const b = await bekleyen('mekan', 1, 'baskin_isik')
    kullanici(4)
    await kaynak.teyitEt(b.id)
    kullanici(5)
    await kaynak.teyitEt(b.id)
    expect(await alan('mekan', 1, 'baskin_isik')).toMatchObject({ deger: 'led', durum: 'dogrulanmis' })
  })

  it('doğrulanmış değerle aynı bildirim hemen sonuçlanır', async () => {
    await kaynak.bildirimGonder({ nesne_turu: 'mekan', nesne_id: 1, alan_adi: 'oturma', deger: 'seyrek' })
    expect(await bekleyen('mekan', 1, 'oturma')).toBeUndefined()
  })

  it('gürültü bildirimi ölçüm zamanını kaydeder, cihazı boş bırakır', async () => {
    await kaynak.bildirimGonder({ nesne_turu: 'mekan', nesne_id: 5, alan_adi: 'gurultu_yogun', deger: 'orta' })
    expect(await alan('mekan', 5, 'gurultu_yogun')).toMatchObject({ olcum_cihazi: null })
    expect((await alan('mekan', 5, 'gurultu_yogun')).olcum_zamani).toBeTruthy()
  })

  it('geçersiz değer ve olmayan kayıt reddedilir', async () => {
    await expect(kaynak.bildirimGonder({ nesne_turu: 'mekan', nesne_id: 5, alan_adi: 'oturma', deger: 'kalabalik' })).rejects.toThrow()
    await expect(kaynak.bildirimGonder({ nesne_turu: 'mekan', nesne_id: 999, alan_adi: 'oturma', deger: 'seyrek' })).rejects.toThrow()
    await expect(kaynak.hataBildir({ nesne_turu: 'mekan', nesne_id: 1, aciklama: '   ' })).rejects.toThrow()
  })

  it('ekip gürültü değerini ölçüm cihazıyla kaydeder; ondalıklı sayı kabul edilir', async () => {
    await kaynak.alanKaydet({ nesne_turu: 'mekan', nesne_id: 5, alan_adi: 'gurultu_sakin', deger: 'sessiz', yerinde: true, olcum_zamani: '2026-11-06T09:00:00.000Z', olcum_cihazi: 'spl_metre' })
    expect(await alan('mekan', 5, 'gurultu_sakin')).toMatchObject({ durum: 'dogrulanmis', kaynak: 'ekip', olcum_cihazi: 'spl_metre' })
    await kaynak.alanKaydet({ nesne_turu: 'giris', nesne_id: 4, alan_adi: 'esik_cm', deger: '1.3', yerinde: false })
    expect(await alan('giris', 4, 'esik_cm')).toMatchObject({ deger: '1.3', durum: 'teyitsiz' })
  })

  it('kaldırılan alan ve değerler reddedilir (2026-11-27)', async () => {
    await expect(kaynak.bildirimGonder({ nesne_turu: 'giris', nesne_id: 4, alan_adi: 'rampa_durumu', deger: 'uygun' })).rejects.toThrow()
    await expect(kaynak.bildirimGonder({ nesne_turu: 'giris', nesne_id: 4, alan_adi: 'rampa_var', deger: 'gerek_yok' })).rejects.toThrow()
    await expect(kaynak.bildirimGonder({ nesne_turu: 'mekan', nesne_id: 5, alan_adi: 'gun_isigi', deger: 'var' })).rejects.toThrow()
  })

  it('kullanıcı sayısal gürültü ölçümü bildiremez; ekip iPad + NIOSH ile girebilir', async () => {
    await expect(kaynak.bildirimGonder({ nesne_turu: 'mekan', nesne_id: 5, alan_adi: 'gurultu_yogun_db', deger: '45' })).rejects.toThrow()
    await kaynak.alanKaydet({ nesne_turu: 'mekan', nesne_id: 5, alan_adi: 'gurultu_yogun_db', deger: '46.5', yerinde: true, olcum_zamani: '2026-11-27T12:00:00.000Z', olcum_cihazi: 'ipad_niosh' })
    expect(await alan('mekan', 5, 'gurultu_yogun_db')).toMatchObject({ deger: '46.5', durum: 'dogrulanmis', olcum_cihazi: 'ipad_niosh' })
  })

  it('açıkta floresan bildirimi kabul edilir', async () => {
    await kaynak.bildirimGonder({ nesne_turu: 'mekan', nesne_id: 5, alan_adi: 'acik_floresan', deger: 'var' })
    expect(await alan('mekan', 5, 'acik_floresan')).toMatchObject({ deger: 'var', durum: 'teyitsiz' })
  })

  it('bekleyen bildirimler anonim_id içermez', async () => {
    const { bekleyenBildirimler } = await kaynak.verileriGetir()
    expect(bekleyenBildirimler.length).toBeGreaterThan(0)
    for (const b of bekleyenBildirimler) expect(b).not.toHaveProperty('anonim_id')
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
    await expect(kaynak.bildirimGonder({ nesne_turu: 'mekan', nesne_id: 5, alan_adi: 'muzik', deger: 'yok' })).resolves.toBeUndefined()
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

  it('başlangıçta 27 kriter ve 8 filtre gelir', async () => {
    const { k, f } = await tanimlar()
    expect(k).toHaveLength(27)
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
