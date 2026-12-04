// src/data/kriterler.js ile SQL'deki gecerli_kriter() aynı listeyi kullanmalı.
// Migration'lar sırayla uygulandığı için her fonksiyonun ve kısıtın SON tanımı karşılaştırılır.
import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  KRITERLER, FILTRELER, MEKAN_TURLERI, OLCUM_CIHAZLARI, gecerliDeger, kriterBul, kriterGorunur, sinirDisi, degerMetni,
  gurultuOlcumu, gurultuNotlari,
} from '../data/kriterler.js'

const klasor = new URL('../../supabase/migrations/', import.meta.url)
const sql = readdirSync(klasor)
  .filter((f) => f.endsWith('.sql'))
  .sort()
  .map((f) => readFileSync(new URL(f, klasor), 'utf8'))
  .join('\n')

/** Fonksiyonun son tanımının gövdesi ($$ … $$). */
function sonTanim(fonksiyon) {
  const bas = sql.lastIndexOf(`function public.${fonksiyon}(`)
  expect(bas, `${fonksiyon} tanımı yok`).toBeGreaterThan(-1)
  const govdeBas = sql.indexOf('$$', bas) + 2
  return sql.slice(govdeBas, sql.indexOf('$$', govdeBas))
}

const kriterGovdesi = sonTanim('gecerli_kriter')
const anahtarGovdesi = sonTanim('gecerli_kriter_anahtari')

function sqlSatiri(anahtar) {
  return kriterGovdesi.split('\n').find((s) => s.trim().startsWith(`when '${anahtar}'`))
}

describe('kriterler.js ↔ gecerli_kriter() uyumu (son migration)', () => {
  for (const k of KRITERLER) {
    it(`${k.nesne}.${k.anahtar}`, () => {
      const satir = sqlSatiri(k.anahtar)
      expect(satir, `SQL'de ${k.anahtar} yok`).toBeDefined()
      if (k.tip === 'secim') {
        const sqlDegerleri = [...satir.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]).slice(1)
        expect(sqlDegerleri.sort()).toEqual(k.secenekler.map((s) => s.deger).sort())
      }
    })
  }

  it('SQL\'deki her anahtar kriterler.js\'de de var (fazlası yok)', () => {
    const sqlAnahtarlari = [...kriterGovdesi.matchAll(/^\s*when '([a-z_]+)'\s+then (?!case)/gm)].map((m) => m[1])
    expect(sqlAnahtarlari.sort()).toEqual(KRITERLER.map((k) => k.anahtar).sort())
  })

  it('kaldırılan alanlar (2026-11-27) son tanımda yok', () => {
    for (const eski of ['rampa_durumu', 'gun_isigi', 'yapay_isik', 'dogal_aydinlik_alan']) {
      expect(kriterGovdesi, eski).not.toContain(`'${eski}'`)
      expect(anahtarGovdesi, eski).not.toContain(`'${eski}'`)
      expect(kriterBul(eski), eski).toBeUndefined()
    }
  })

  it('mekân türleri', () => {
    for (const t of MEKAN_TURLERI) expect(sql).toContain(`'${t.deger}'`)
  })

  it('filtreler yalnızca tanımlı kriterlere ve seçeneklere başvurur', () => {
    for (const f of FILTRELER) {
      for (const { alan, degerler } of f.kosullar.flat()) {
        if (alan === 'kat') continue
        const k = kriterBul(alan)
        expect(k, alan).toBeDefined()
        for (const d of degerler) expect(gecerliDeger(k.nesne, alan, d), `${alan}=${d}`).toBe(true)
      }
      if (f.olcum) expect(kriterBul(f.olcum.alan)?.tip, f.olcum.alan).toBe('sayi')
    }
  })

  it('filtre koşulları (2026-11-27)', () => {
    const kosul = (a) => FILTRELER.find((f) => f.anahtar === a).kosullar
    expect(kosul('rampa')).toEqual([[{ alan: 'rampa_var', degerler: ['var'] }], [{ alan: 'basamaksiz', degerler: ['var'] }]])
    expect(kosul('asansor')).toEqual([
      [{ alan: 'kat', degerler: [0] }],
      [{ alan: 'asansor_var', degerler: ['var'] }, { alan: 'asansor_calisiyor', degerler: ['evet'] }],
    ])
    expect(kosul('dogal_isik')).toEqual([[{ alan: 'baskin_isik', degerler: ['dogal'] }]])
    expect(kosul('floresan_yok')).toEqual([[{ alan: 'acik_floresan', degerler: ['yok'] }]])
    expect(FILTRELER.find((f) => f.anahtar === 'sessiz').olcum).toMatchObject({ alan: 'gurultu_yogun_db', enFazla: 47 })
  })

  it('gecerliDeger sayı ve metin sınırları', () => {
    expect(gecerliDeger('giris', 'kapi_genisligi_cm', '90')).toBe(true)
    expect(gecerliDeger('giris', 'esik_cm', '1.3')).toBe(true)
    expect(gecerliDeger('giris', 'rampa_egim_yuzde', '8.25')).toBe(true)
    expect(gecerliDeger('mekan', 'gurultu_yogun_db', '46.5')).toBe(true)
    expect(gecerliDeger('giris', 'esik_cm', '1,3')).toBe(false) // virgül değil nokta
    expect(gecerliDeger('giris', 'esik_cm', '1.333')).toBe(false)
    expect(gecerliDeger('giris', 'kapi_genisligi_cm', '1000')).toBe(false)
    expect(gecerliDeger('giris', 'kapi_genisligi_cm', '9a')).toBe(false)
    expect(gecerliDeger('giris', 'acik_saatler', '   ')).toBe(false)
    expect(gecerliDeger('mekan', 'basamaksiz', 'var')).toBe(false) // yanlış nesne
  })

  it('yeni seçenekler: rampa yalnızca var/yok, baskın ışık dört değer, açıkta floresan var/yok', () => {
    expect(gecerliDeger('giris', 'rampa_var', 'var')).toBe(true)
    expect(gecerliDeger('giris', 'rampa_var', 'yok')).toBe(true)
    expect(gecerliDeger('giris', 'rampa_var', 'gerek_yok')).toBe(false)
    for (const d of ['dogal', 'led', 'floresan', 'los']) expect(gecerliDeger('mekan', 'baskin_isik', d), d).toBe(true)
    expect(gecerliDeger('mekan', 'baskin_isik', 'diger')).toBe(false)
    expect(gecerliDeger('mekan', 'acik_floresan', 'var')).toBe(true)
    expect(gecerliDeger('mekan', 'acik_floresan', 'yok')).toBe(true)
    expect(gecerliDeger('mekan', 'asansor_tekerlekli', 'uygun_degil')).toBe(true) // bilgi alanı olarak kalır
  })

  it('sayısal kriterler SQL\'de aynı ondalık desenini kullanır', () => {
    for (const k of KRITERLER.filter((x) => x.tip === 'sayi')) {
      expect(sqlSatiri(k.anahtar), k.anahtar).toContain("~ '^[0-9]{1,3}(\\.[0-9]{1,2})?$'")
    }
  })

  it('gecerli_kriter_anahtari() tüm anahtarları listeler', () => {
    for (const k of KRITERLER) expect(anahtarGovdesi, k.anahtar).toContain(`'${k.anahtar}'`)
  })

  it('ölçüm cihazı seçenekleri son CHECK kısıtıyla aynı (iPad + NIOSH dahil)', () => {
    const satir = sql.slice(sql.lastIndexOf('olcum_cihazi in ('))
    const degerler = [...satir.slice(0, satir.indexOf(')')).matchAll(/'([a-z_]+)'/g)].map((m) => m[1])
    expect(degerler.sort()).toEqual(OLCUM_CIHAZLARI.map((c) => c.deger).sort())
    expect(degerler).toContain('ipad_niosh')
  })

  it('yalnızca ekibin girdiği alanlar veritabanında da bildirimlere kapalı', () => {
    for (const k of KRITERLER.filter((x) => x.yalnizEkip)) expect(sql).toContain(`alan_adi <> '${k.anahtar}'`)
  })
})

describe('kriter yardımcıları', () => {
  it('sınır dışı değerler: eşik en fazla 1,3; kapı en az 90', () => {
    expect(sinirDisi(kriterBul('esik_cm'), '1.3')).toBeNull()
    expect(sinirDisi(kriterBul('esik_cm'), '2')).toEqual({ enFazla: 1.3 })
    expect(sinirDisi(kriterBul('kapi_genisligi_cm'), '85')).toEqual({ enAz: 90 })
    expect(sinirDisi(kriterBul('rampa_genislik_cm'), '100')).toBeNull()
  })

  it('sayılar Türkçe biçimde yazılır', () => {
    expect(degerMetni('esik_cm', '1.3')).toBe('1,3 cm')
    expect(degerMetni('rampa_egim_yuzde', '9.5')).toBe('%9,5')
    expect(degerMetni('baskin_isik', 'dogal')).toBe('Ağırlıklı doğal')
    expect(degerMetni('baskin_isik', 'los')).toBe('Loş')
  })

  it('bağlı kriterler: rampa yoksa rampa ayrıntıları gizlenir, bilgi yoksa ya da kendi verisi varsa gösterilir', () => {
    const genislik = kriterBul('rampa_genislik_cm')
    const oku = (alanlar) => (ad) => alanlar[ad] ?? null
    expect(kriterGorunur(genislik, oku({ rampa_var: { deger: 'yok', durum: 'dogrulanmis' } }))).toBe(false)
    expect(kriterGorunur(genislik, oku({ rampa_var: { deger: 'var', durum: 'teyitsiz' } }))).toBe(true)
    expect(kriterGorunur(genislik, oku({}))).toBe(true)
    expect(
      kriterGorunur(genislik, oku({ rampa_var: { deger: 'yok', durum: 'teyitsiz' }, rampa_genislik_cm: { deger: '110', durum: 'teyitsiz' } })),
    ).toBe(true)
  })

  it('oturma karar kuralı 90 / 150 cm (TS 9111)', () => {
    const kural = kriterBul('oturma').kararKurali
    expect(kural).toContain('90 cm')
    expect(kural).toContain('150 cm')
  })

  it('sayısal gürültü ölçümü yalnızca ekip girer ve kartta sayı olarak gösterilmez', () => {
    expect(kriterBul('gurultu_yogun_db')).toMatchObject({ yalnizEkip: true, kartta: false, olcum: true, birim: 'dB' })
  })
})

describe('gürültü ölçümü: aralık ve ±3 dB yakınlığı', () => {
  it('aralık: < 50 sessiz, 50–70 orta (iki uç dahil), > 70 gürültülü', () => {
    expect(gurultuOlcumu('49.99').kategori).toBe('sessiz')
    expect(gurultuOlcumu('50').kategori).toBe('orta')
    expect(gurultuOlcumu('70').kategori).toBe('orta')
    expect(gurultuOlcumu('70.01').kategori).toBe('gurultulu')
  })

  it('sınıra yakınlık yalnızca 47–53 (Orta/Gürültülü sınırında bant yok)', () => {
    expect(gurultuOlcumu('46.99').yakin).toBeNull()
    expect(gurultuOlcumu('47').yakin).toBe('sessiz_orta')
    expect(gurultuOlcumu('50').yakin).toBe('sessiz_orta')
    expect(gurultuOlcumu('53').yakin).toBe('sessiz_orta')
    expect(gurultuOlcumu('53.01').yakin).toBeNull()
    expect(gurultuOlcumu('67').yakin).toBeNull()
    expect(gurultuOlcumu('70').yakin).toBeNull()
    expect(gurultuOlcumu('73').yakin).toBeNull()
    expect(gurultuOlcumu('')).toBeNull()
  })

  const D = 'dogrulanmis'
  const alan = (deger, durum = D) => ({ deger, durum })

  it('kart notları: ölçüm yoksa "sınıra yakınlık bilinmiyor"', () => {
    expect(gurultuNotlari(alan('sessiz'), null)).toEqual(['bilinmiyor'])
    expect(gurultuNotlari(alan('sessiz'), { deger: null, durum: 'veri_yok' })).toEqual(['bilinmiyor'])
    expect(gurultuNotlari(null, null)).toEqual([])
  })

  it('kart notları: sınıra yakın, çelişki ve teyitsiz ölçüm', () => {
    expect(gurultuNotlari(alan('sessiz'), alan('42'))).toEqual([])
    expect(gurultuNotlari(alan('sessiz'), alan('49'))).toEqual(['sessiz_orta'])
    expect(gurultuNotlari(alan('sessiz'), alan('60'))).toEqual(['celiski'])
    expect(gurultuNotlari(alan('orta'), alan('52'))).toEqual(['sessiz_orta'])
    expect(gurultuNotlari(alan('orta'), alan('68.2'))).toEqual([]) // Orta/Gürültülü sınırında "yakın" notu yok
    expect(gurultuNotlari(alan('orta'), alan('48'))).toEqual(['sessiz_orta', 'celiski'])
    expect(gurultuNotlari(alan('sessiz'), alan('45', 'teyitsiz'))).toEqual(['olcum_teyitsiz'])
  })
})
