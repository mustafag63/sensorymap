import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { FILTRELER, KRITERLER, sinirDisi } from '../data/kriterler.js'
import { araliklariUret, aralikMi, eslesmeDizini, secenegi, secilebilirler } from './aralik.js'
import { dizinOlustur } from './dizin.js'
import { filtreSonucu, mekanEslesmesi } from './eslesme.js'
import { VARSAYILAN_TANIMLAR } from './tanimlar.js'
import { kriterSatira } from './tanimDonustur.js'

const { degerMetni, gecerliDeger, kriterBul } = VARSAYILAN_TANIMLAR
const etiketler = (a) => secilebilirler(kriterBul(a)).map((d) => degerMetni(a, d))
const sql = readFileSync('supabase/migrations/20261219180000_aralik_ve_tur.sql', 'utf8')

describe('seçenekler', () => {
  it('kullanıcının gördüğü adlar', () => {
    expect(etiketler('esik_cm')).toEqual(['Eşik yok', 'Alçak (1,3 cm’ye kadar)', 'Yüksek (1,3 cm’den fazla)'])
    for (const a of ['kapi_genisligi_cm', 'ic_kapi_cm', 'asansor_kapi_cm']) expect(etiketler(a), a).toEqual(['Geniş (90 cm ve üzeri)', 'Dar (90 cm’den az)'])
    expect(etiketler('rampa_genislik_cm')).toEqual(['Geniş (100 cm ve üzeri)', 'Dar (100 cm’den az)'])
    expect(etiketler('rampa_egim_yuzde')).toEqual(['Hafif (en fazla %8)', 'Dik (%8 üzeri)'])
    expect(degerMetni('esik_cm', '0.8')).toBe('0,8 cm') // ekibin kesin sayısı aynen yazılır
  })

  it('ekibin dB ölçümü dışında her kriter düzenlenir ve en az iki geçerli seçeneği vardır', () => {
    expect(KRITERLER.filter((k) => !k.duzenlenebilir).map((k) => k.anahtar)).toEqual(['gurultu_yogun_db'])
    for (const k of KRITERLER.filter((x) => x.duzenlenebilir)) {
      expect(secilebilirler(k).length, k.anahtar).toBeGreaterThan(1)
      for (const d of secilebilirler(k)) expect(gecerliDeger(k.nesne, k.anahtar, d), `${k.anahtar}=${d}`).toBe(true)
    }
    expect(gecerliDeger('mekan', 'gurultu_yogun_db', '<47')).toBe(false)
  })

  it('aralık sınırları kriterin kendi sınırıyla birebir aynı', () => {
    for (const k of KRITERLER.filter((x) => x.uygun)) {
      expect(k.hazirSecenekler, k.anahtar).toEqual(araliklariUret(k.uygun))
      const sinirda = String(k.uygun.enAz ?? k.uygun.enFazla)
      expect(sinirDisi(k, sinirda)).toBeNull()
      expect(sinirDisi(k, secenegi(k, sinirda))).toBeNull()
    }
    expect(sinirDisi(kriterBul('esik_cm'), '>1.3')).toEqual({ enFazla: 1.3 })
    expect(sinirDisi(kriterBul('kapi_genisligi_cm'), '<90')).toEqual({ enAz: 90 })
  })

  it('kesin sayı, içinde bulunduğu aralığın seçeneğidir', () => {
    const esik = kriterBul('esik_cm')
    expect(['0', '0.8', '1.3', '1.31', '<=1.3'].map((d) => secenegi(esik, d))).toEqual(['0', '<=1.3', '<=1.3', '>1.3', '<=1.3'])
    expect(secenegi(esik, null)).toBeNull()
    expect(aralikMi('1.3')).toBe(false)
  })
})

describe('migration 20261219180000 ile aynı', () => {
  it('hazır seçenekler', () => {
    const blok = sql.split('HAZIR SEÇENEKLER')[1]
    const sqldeki = Object.fromEntries([...blok.matchAll(/\('([a-z_]+)', '(.*)'\)/g)].map((m) => [m[1], JSON.parse(m[2])]))
    expect(sqldeki).toEqual(Object.fromEntries(KRITERLER.filter((k) => k.hazirSecenekler).map((k) => [k.anahtar, k.hazirSecenekler])))
  })
  it('mekân türü tanımı', () => {
    const k = kriterSatira(KRITERLER.find((x) => x.anahtar === 'mekan_turu'))
    expect(sql).toContain(`'${JSON.stringify(k.secenekler)}'`)
    expect(sql).toContain(`true, true, ${k.sira});`)
  })
})

describe('eşleşme: aralık, doğrulanmış sayıyla aynı kurala göre', () => {
  const kur = (deger, durum = 'dogrulanmis', olcum = { alan: 'ic_kapi_cm', enFazla: 90, kapsayici: false }) => {
    const filtre = { ...FILTRELER[3], anahtar: 'deneme', seviye: 'mekan', kosullar: [[{ alan: 'oturma', degerler: ['seyrek'] }]], olcum }
    const d = dizinOlustur({
      binalar: [{ id: 1, ad: 'B' }], mekanlar: [{ id: 1, bina_id: 1, ad: 'M', kat: 0, tur: 'kafe' }],
      alanlar: [{ nesne_turu: 'mekan', nesne_id: 1, alan_adi: olcum.alan, deger, durum }],
    })
    return filtreSonucu(filtre, d.mekan(1), eslesmeDizini(d, [filtre]))
  }
  it('aralığın her sayısı aynı sonucu veriyorsa sonuç sayınınkidir', () => {
    expect(kur('<90').sonuc).toBe(kur('89.9').sonuc)
    expect(kur('<90').sonuc).toBe('saglar')
    expect(kur('>=90').sonuc).toBe(kur('90').sonuc)
    expect(kur('>=90').sonuc).toBe('saglamaz')
  })
  it('sınır aralığın içinden geçiyorsa sonuç "eksik"tir, asla sağlar değil', () => {
    const sinir = (enFazla, kapsayici) => ({ alan: 'ic_kapi_cm', enFazla, kapsayici })
    expect(kur('<90', 'dogrulanmis', sinir(80, false)).sonuc).toBe('eksik')
    expect(kur('>=90', 'dogrulanmis', sinir(120, false)).sonuc).toBe('eksik')
    expect(kur('>=90', 'dogrulanmis', sinir(90, true)).sonuc).toBe('eksik') // 90 sağlar, 91 sağlamaz
    expect(kur('<=90', 'dogrulanmis', sinir(90, true)).sonuc).toBe('saglar')
    expect(kur('<=90', 'dogrulanmis', sinir(90, false)).sonuc).toBe('eksik')
  })
  it('doğrulanmamış aralık hiçbir zaman sağlamaz ya da sağlar vermez', () => {
    for (const d of ['<90', '>=90', '89']) expect(kur(d, 'teyitsiz').sonuc, d).toBe('eksik')
  })
  it('mevcut 8 filtrenin sonucu değişmez', () => {
    const d = dizinOlustur({
      binalar: [{ id: 1, ad: 'B' }], mekanlar: [{ id: 1, bina_id: 1, ad: 'M', kat: 1, tur: 'kafe' }],
      alanlar: [{ nesne_turu: 'mekan', nesne_id: 1, alan_adi: 'gurultu_yogun_db', deger: '46', durum: 'dogrulanmis' }],
    })
    const hepsi = FILTRELER.map((f) => f.anahtar)
    expect(mekanEslesmesi(d.mekan(1), hepsi, eslesmeDizini(d), d.tanim)).toEqual(mekanEslesmesi(d.mekan(1), hepsi, d, d.tanim))
  })
})

describe('mekân türü', () => {
  const kur = (alanlar) => dizinOlustur({ binalar: [{ id: 1, ad: 'B' }], mekanlar: [{ id: 1, bina_id: 1, ad: 'M', kat: 0, tur: 'kafe' }], alanlar })
  const satir = (deger, durum) => ({ nesne_turu: 'mekan', nesne_id: 1, alan_adi: 'mekan_turu', deger, durum, surum: 2 })
  it('satır yoksa ya da boşsa mekanlar.tur; varsa satır', () => {
    expect(kur([]).alan('mekan', 1, 'mekan_turu')).toMatchObject({ deger: 'kafe', durum: 'dogrulanmis', surum: 0 })
    expect(kur([satir(null, 'veri_yok')]).alan('mekan', 1, 'mekan_turu')).toMatchObject({ deger: 'kafe', surum: 2 })
    const d = kur([satir('spor', 'teyitsiz')])
    expect(d.mekanTuru(d.mekan(1))).toBe('spor')
    expect(d.mekanTuruEtiketi(d.mekan(1))).toBe('Spor alanı')
  })
})
