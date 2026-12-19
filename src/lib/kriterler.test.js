// 2026-12-04'ten beri kriter ve filtre tanımlarının kaynağı veritabanıdır (kriter_tanimlari,
// filtre_tanimlari). kriterler.js varsayılan ve başlangıç kaynağıdır: migration 20261204120000'deki
// başlangıç tanımları ondan üretilir (npm run tanim-sql). Bu dosya ikisinin uyumunu denetler.
import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  KRITERLER, FILTRELER, MEKAN_TURLERI, OLCUM_CIHAZLARI, TEMEL_KRITERLER, kriterGorunur, sinirDisi, gurultuOlcumu, gurultuNotlari,
} from '../data/kriterler.js'
import { METIN } from '../sabitler.js'
import { SAYI_DESENI, SISTEM_KRITERLERI, VARSAYILAN_TANIMLAR } from './tanimlar.js'
import { filtreSatirdan, filtreSatira, kriterSatirdan, kriterSatira } from './tanimDonustur.js'
import { bloklariYerlestir, tanimBloklari } from './tanimSql.js'

const { gecerliDeger, kriterBul, degerMetni } = VARSAYILAN_TANIMLAR

const klasor = new URL('../../supabase/migrations/', import.meta.url)
const dosyalar = readdirSync(klasor).filter((f) => f.endsWith('.sql')).sort()
const sql = dosyalar.map((f) => readFileSync(new URL(f, klasor), 'utf8')).join('\n')
const tanimMigrationi = readFileSync(new URL('20261204120000_kriter_filtre_tanimlari.sql', klasor), 'utf8')

describe('kriterler.js ↔ migration 20261204120000 (başlangıç tanımları)', () => {
  it('migration\'daki otomatik bloklar kriterler.js\'ten üretilenle birebir aynı (npm run tanim-sql)', () => {
    expect(bloklariYerlestir(tanimMigrationi, tanimBloklari())).toBe(tanimMigrationi)
  })

  it('27 kriter ve 8 filtre; hepsi aktif, sıralı', () => {
    expect(KRITERLER).toHaveLength(27)
    expect(FILTRELER).toHaveLength(8)
    expect(KRITERLER.every((k) => k.aktif && k.sira > 0)).toBe(true)
    expect(new Set(KRITERLER.map((k) => k.sira)).size).toBe(27)
  })

  it('veritabanı satırına çevirip geri okumak tanımı değiştirmez', () => {
    for (const k of KRITERLER) expect(kriterSatirdan(kriterSatira(k)), k.anahtar).toEqual(k)
    for (const f of FILTRELER) expect(filtreSatirdan(filtreSatira(f)), f.anahtar).toEqual(f)
  })

  it('Sessiz ve Orta gürültü ölçüm kuralları aynen taşınır (< 47, ≤ 70)', () => {
    const satir = (a) => filtreSatira(FILTRELER.find((f) => f.anahtar === a))
    expect(satir('sessiz').olcum).toEqual({ alan: 'gurultu_yogun_db', en_fazla: 47, kapsayici: false })
    expect(satir('orta_gurultu').olcum).toEqual({ alan: 'gurultu_yogun_db', en_fazla: 70, kapsayici: true })
  })

  it('temel kriterler: filtrelerin kullandıkları + giriş türü, kapı genişliği, eşik', () => {
    const filtrede = new Set(FILTRELER.flatMap((f) => [...f.kosullar.flat().map((k) => k.alan), f.olcum?.alan]).filter((a) => a && a !== 'kat'))
    expect(TEMEL_KRITERLER.sort()).toEqual([...filtrede, 'giris_turu', 'kapi_genisligi_cm', 'esik_cm'].sort())
    expect(KRITERLER.filter((k) => k.temel).map((k) => k.anahtar).sort()).toEqual([...TEMEL_KRITERLER].sort())
  })

  it('sistem kriterleri JS ve SQL\'de aynı', () => {
    const satir = tanimMigrationi.match(/select p_anahtar in \(([^)]*)\)/)[1]
    expect([...satir.matchAll(/'([a-z_]+)'/g)].map((m) => m[1])).toEqual(SISTEM_KRITERLERI)
  })

  it('koruma mesajları JS (METIN.koruma) ve SQL\'de birebir aynı', () => {
    const M = METIN.koruma
    const yer = '%'
    const sabitler = [M.etiket, M.anahtarBicimi, M.anahtarDegismez, M.gecersizSecim, M.secenekYok, M.secenekEtiketi, M.sinirTip,
      M.sinirSira, M.bagliGecersiz, M.seviye, M.kosulYok, M.kosulKriterSec, M.katKosulu, M.olcumGecersiz, M.silinmez]
    const kaliplar = [M.anahtarVar(yer), M.secenekBicimi(yer), M.secenekTekrar(yer), M.sistemArsiv(yer), M.sistemDegismez(yer),
      M.filtredeArsiv(yer, yer), M.filtredeDegismez(yer, yer), M.degerliDegismez(yer, yer), M.bagliArsiv(yer, yer),
      M.secenekFiltrede(yer, yer), M.secenekKayitta(yer, yer), M.secenekBagli(yer, yer), M.kosulKriterYok(yer), M.kosulTip(yer),
      M.kosulDegerYok(yer), M.kosulDeger(yer, yer), M.arsivliDeger(yer)]
    for (const m of [...sabitler, ...kaliplar]) expect(tanimMigrationi, m).toContain(`'${m}'`)
    // seviye adı SQL'de case ile yazılır
    expect(M.kosulNesne(yer, 'mekan')).toBe('“%” bu seviyede kullanılamaz (filtre mekân seviyesinde).')
    expect(tanimMigrationi).toContain("'“%” bu seviyede kullanılamaz (filtre % seviyesinde).'")
  })

  it('kaldırılan alanlar (2026-11-27) başlangıç tanımlarında yok', () => {
    for (const eski of ['rampa_durumu', 'gun_isigi', 'yapay_isik', 'dogal_aydinlik_alan']) {
      expect(tanimBloklari().BASLANGIC, eski).not.toContain(`'${eski}'`)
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

  it('sayısal kriterler JS ve SQL\'de aynı ondalık desenini kullanır', () => {
    expect(SAYI_DESENI.source).toBe('^[0-9]{1,3}(\\.[0-9]{1,2})?$')
    expect(tanimMigrationi).toContain("p_deger ~ '^[0-9]{1,3}(\\.[0-9]{1,2})?$'")
  })

  it('ölçüm cihazı seçenekleri son CHECK kısıtıyla aynı (iPad + NIOSH dahil)', () => {
    const satir = sql.slice(sql.lastIndexOf('olcum_cihazi in ('))
    const degerler = [...satir.slice(0, satir.indexOf(')')).matchAll(/'([a-z_]+)'/g)].map((m) => m[1])
    expect(degerler.sort()).toEqual(OLCUM_CIHAZLARI.map((c) => c.deger).sort())
    expect(degerler).toContain('ipad_niosh')
  })

  it('yalnızca ekibin girdiği alanlar veritabanında da bildirimlere kapalı (yalniz_ekip)', () => {
    expect(KRITERLER.filter((x) => x.yalnizEkip).map((k) => k.anahtar)).toEqual(['gurultu_yogun_db'])
    expect(kriterSatira(kriterBul('gurultu_yogun_db')).yalniz_ekip).toBe(true)
    expect(tanimMigrationi).toContain('if not found or k.yalniz_ekip or not public.gecerli_kriter(')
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
    const kural = kriterBul('oturma').aciklama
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

describe('topluluk tanımları migration ile aynı', async () => {
  const { readFileSync } = await import('node:fs')
  const { DUZENLENEBILIR_KRITERLER } = await import('../data/kriterler.js')
  const { ETIKETLER } = await import('../data/etiketler.js')
  const { METIN } = await import('../sabitler.js')
  const sql = readFileSync('supabase/migrations/20261219120000_topluluk.sql', 'utf8')

  it('düzenlenebilir kriter listesi', () => {
    const blok = sql.match(/set kullanici_duzenleyebilir = true[\s\S]*?anahtar in \(([\s\S]*?)\)/i)[1]
    expect([...blok.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]).sort()).toEqual([...DUZENLENEBILIR_KRITERLER].sort())
  })
  it('etiketler', () => {
    for (const e of ETIKETLER) {
      const itiraz = e.itiraz ? `'${e.itiraz.alan}', '${e.itiraz.deger}'` : 'null, null'
      expect(sql.replace(/\s+/g, ' ').replace(/',\s*'/g, "', '")).toContain(`'${e.anahtar}', '${e.etiket}', '${e.nesne}', ${itiraz}`)
    }
  })
  it('hata metinleri', () => {
    const h = METIN.hatalar
    for (const m of [h.cokHizli, h.duzenlemeKapali, h.ekipOlctu, h.azOnceDegisti, h.geriAlinamaz, h.kendiBilgin, h.zatenGeriAlindi, h.sonradanDegisti, h.kayitGeriAlinamaz])
      expect(sql, m).toContain(m)
  })
})
