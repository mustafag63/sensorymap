// JS koruma kuralları; aynı durumlar supabase/tests/senaryolar.sql §11'de veritabanında denenir.
import { describe, expect, it } from 'vitest'
import { FILTRELER, KRITERLER } from '../data/kriterler.js'
import { anahtarUret, degerSayaci, filtreDenetle, islemTuru, kriterDenetle, kriterKilitleri } from './tanimKorumasi.js'

const kriter = (a) => KRITERLER.find((k) => k.anahtar === a)
const filtre = (a) => FILTRELER.find((f) => f.anahtar === a)
const alanlar = [
  { alan_adi: 'baskin_isik', deger: 'led' },
  { alan_adi: 'baskin_isik', deger: 'led' },
  { alan_adi: 'muzik', deger: 'var' },
  { alan_adi: 'sessiz_alan', deger: null },
]
const baglam = (ek = {}) => ({ kriterler: KRITERLER, filtreler: FILTRELER, degerSayisi: degerSayaci(alanlar), ...ek })
const yeniKriter = { anahtar: 'kapi_tutamagi', nesne: 'giris', grup: 'fiziksel', etiket: 'Kapı tutamağı', tip: 'secim',
  secenekler: [{ deger: 'var', etiket: 'Var' }, { deger: 'yok', etiket: 'Yok' }], aktif: true, sira: 105 }

describe('anahtar üretimi (Türkçe harf → ascii)', () => {
  it('etiketten anahtar', () => {
    expect(anahtarUret('Kapı tutamağı yüksekliği')).toBe('kapi_tutamagi_yuksekligi')
    expect(anahtarUret('  Işık / Gölge (öğle) ')).toBe('isik_golge_ogle')
    expect(anahtarUret('3. kat çıkışı')).toBe('kat_cikisi') // harfle başlamalı
    expect(anahtarUret('Ç')).toBe('c')
  })
})

describe('kriter ekleme', () => {
  it('geçerli yeni kriter', () => expect(kriterDenetle(null, yeniKriter, baglam())).toBeNull())
  it('anahtar benzersiz (arşivdekiler dahil)', () => {
    const arsivde = { ...yeniKriter, aktif: false }
    expect(kriterDenetle(null, yeniKriter, baglam({ kriterler: [...KRITERLER, arsivde] }))).toMatch(/zaten kullanılıyor/)
  })
  it('anahtar biçimi, etiket, seçenekler', () => {
    expect(kriterDenetle(null, { ...yeniKriter, anahtar: 'Kapı' }, baglam())).toMatch(/^Anahtar küçük harf/)
    expect(kriterDenetle(null, { ...yeniKriter, etiket: ' ' }, baglam())).toMatch(/^Etiket/)
    expect(kriterDenetle(null, { ...yeniKriter, secenekler: [] }, baglam())).toMatch(/en az bir seçenek/)
    expect(kriterDenetle(null, { ...yeniKriter, secenekler: [{ deger: 'a', etiket: 'A' }, { deger: 'a', etiket: 'B' }] }, baglam()))
      .toBe('“a” seçenek değeri birden fazla kez geçiyor.')
    expect(kriterDenetle(null, { ...yeniKriter, secenekler: [{ deger: 'Büyük', etiket: 'B' }] }, baglam())).toMatch(/küçük harf, rakam/)
  })
  it('önerilen sınır yalnızca sayısal kriterde ve en az ≤ en fazla', () => {
    expect(kriterDenetle(null, { ...yeniKriter, uygun: { enAz: 1 } }, baglam())).toMatch(/yalnızca sayısal/)
    const sayi = { ...yeniKriter, tip: 'sayi', secenekler: null }
    expect(kriterDenetle(null, { ...sayi, uygun: { enAz: 5, enFazla: 1 } }, baglam())).toMatch(/büyük olamaz/)
    expect(kriterDenetle(null, { ...sayi, uygun: { enAz: 1, enFazla: 5 } }, baglam())).toBeNull()
  })
  it('bağlı alan aynı nesnede, aktif, seçenekli ve değerler onun seçeneklerinden', () => {
    const b = (bagli, nesne = 'giris') => kriterDenetle(null, { ...yeniKriter, nesne, bagli }, baglam())
    expect(b({ alan: 'rampa_var', degerler: ['var'] })).toBeNull()
    expect(b({ alan: 'rampa_var', degerler: ['belki'] })).toMatch(/^Bağlı olduğu alan/)
    expect(b({ alan: 'rampa_var', degerler: ['var'] }, 'mekan')).toMatch(/^Bağlı olduğu alan/)
    expect(b({ alan: 'esik_cm', degerler: ['1'] })).toMatch(/^Bağlı olduğu alan/)
  })
})

describe('kriter güncelleme: kilitler (SQL ile aynı mesajlar)', () => {
  const g = (anahtar, degisiklik, b = baglam()) => kriterDenetle(kriter(anahtar), { ...kriter(anahtar), ...degisiklik }, b)

  it('anahtar hiç değişmez', () => expect(g('muzik', { anahtar: 'muzik2' })).toBe('Anahtar değiştirilemez: kayıtlı değerler bu anahtarla bağlı.'))
  it('sistem kriteri arşivlenemez; tipi değişmez', () => {
    expect(g('basamaksiz', { aktif: false })).toBe('“Basamaksız giriş” bir sistem kriteri; arşivlenemez.')
    expect(g('gurultu_yogun_db', { tip: 'metin' })).toBe('“Gürültü ölçümü (yoğun saat)” bir sistem kriteri; nesnesi ve tipi değiştirilemez.')
  })
  it('aktif filtrede kullanılan kriter arşivlenemez; nesnesi değişmez', () => {
    expect(g('baskin_isik', { aktif: false })).toBe('“Baskın ışık” şu aktif filtrelerde kullanılıyor: “Doğal ışık”. Önce bu filtreleri düzenleyin ya da arşivleyin.')
    expect(g('oturma', { nesne: 'giris' })).toBe('“Oturma yoğunluğu” şu aktif filtrelerde kullanılıyor: “Seyrek oturma”. Nesnesi ve tipi değiştirilemez.')
  })
  it('filtre arşivliyse kriter arşivlenebilir', () => {
    const filtreler = FILTRELER.map((f) => (f.anahtar === 'dogal_isik' ? { ...f, aktif: false } : f))
    expect(g('baskin_isik', { aktif: false }, baglam({ filtreler }))).toBeNull()
  })
  it('değeri olan kriterin tipi değişmez; değersiz olanınki değişir', () => {
    expect(g('muzik', { tip: 'metin', secenekler: null })).toBe('“Arka plan müziği” kriterinin 1 kayıtta değeri var; nesnesi ve tipi değiştirilemez.')
    expect(g('sessiz_alan', { tip: 'metin', secenekler: null })).toBeNull() // boş (null) değer sayılmaz
  })
  it('üst alanı arşivlenecek kriterin bağlı çocukları varsa durur', () => {
    const filtreler = FILTRELER.filter((f) => f.anahtar !== 'rampa')
    // rampa_var sistem kriteri; bağlılık kuralını sistem olmayan bir üst alanla dene:
    const ust = { ...yeniKriter, anahtar: 'kapi_kolu', etiket: 'Kapı kolu' }
    const cocuk = { ...yeniKriter, anahtar: 'kol_yuksekligi', etiket: 'Kol yüksekliği', tip: 'sayi', secenekler: null, bagli: { alan: 'kapi_kolu', degerler: ['var'] } }
    const b = baglam({ kriterler: [...KRITERLER, ust, cocuk], filtreler })
    expect(kriterDenetle(ust, { ...ust, aktif: false }, b)).toBe('Şu kriterler “Kapı kolu” kriterine bağlı: “Kol yüksekliği”. Önce onların bağlantısını kaldırın ya da arşivleyin.')
    expect(kriterDenetle(ust, { ...ust, secenekler: [{ deger: 'yok', etiket: 'Yok' }] }, b)).toBe('“var” seçeneğine şu kriterler bağlı: “Kol yüksekliği”. Kaldırılamaz.')
  })
  it('seçenek değeri: filtrede ya da kayıtta kullanılıyorsa kaldırılamaz; etiket değişebilir', () => {
    const sec = (degerler) => kriter('baskin_isik').secenekler.filter((s) => degerler.includes(s.deger))
    expect(g('baskin_isik', { secenekler: sec(['led', 'floresan', 'los']) }))
      .toBe('“dogal” seçeneği şu filtrelerde kullanılıyor: “Doğal ışık”. Kaldırılamaz (etiketini değiştirebilirsiniz).')
    expect(g('baskin_isik', { secenekler: sec(['dogal', 'floresan', 'los']) })).toBe('“led” seçeneği 2 kayıtta kullanılıyor. Kaldırılamaz (etiketini değiştirebilirsiniz).')
    expect(g('baskin_isik', { secenekler: sec(['dogal', 'led', 'floresan']) })).toBeNull() // "los" kullanılmıyor
    const yeniEtiket = kriter('baskin_isik').secenekler.map((s) => (s.deger === 'dogal' ? { ...s, etiket: 'Gün ışığı' } : s))
    expect(g('baskin_isik', { secenekler: yeniEtiket })).toBeNull()
  })
  it('panel kilit nedenleri', () => {
    const k = kriterKilitleri(kriter('oturma'), baglam())
    expect(k.anahtar).toMatch(/değiştirilemez/)
    expect(k.arsiv).toMatch(/Seyrek oturma/)
    expect(k.kullanan.map((f) => f.anahtar)).toEqual(['seyrek_oturma'])
    expect(kriterKilitleri(kriter('mobilya_duzeni'), baglam())).toMatchObject({ nesne: null, tip: null, arsiv: null, degerSayisi: 0 })
  })
})

describe('filtre denetimi', () => {
  const yeni = (ek) => ({ anahtar: 'muziksiz', etiket: 'Müzik yok', seviye: 'mekan', kosullar: [[{ alan: 'muzik', degerler: ['yok'] }]], aktif: true, ...ek })
  const d = (f, b = baglam()) => filtreDenetle(null, f, b)

  it('geçerli filtre; mevcut 8 filtre de geçerli', () => {
    expect(d(yeni())).toBeNull()
    for (const f of FILTRELER) expect(filtreDenetle(f, f, baglam()), f.anahtar).toBeNull()
  })
  it('koşul kuralları (SQL ile aynı mesajlar)', () => {
    expect(d(yeni({ kosullar: [[{ alan: 'basamaksiz', degerler: ['var'] }]] }))).toBe('“Basamaksız giriş” bu seviyede kullanılamaz (filtre mekân seviyesinde).')
    expect(d(yeni({ kosullar: [[{ alan: 'muzik', degerler: ['az'] }]] }))).toBe('“az” değeri “Arka plan müziği” kriterinde yok.')
    expect(d(yeni({ kosullar: [[{ alan: 'ic_kapi_cm', degerler: ['90'] }]] }))).toMatch(/seçenekli bir kriter değil/)
    expect(d(yeni({ kosullar: [[]] }))).toBe('Filtrede en az bir koşul olmalı; boş alternatif olamaz.')
    expect(d(yeni({ kosullar: [[{ alan: '', degerler: [] }]] }))).toBe('Her koşul için bir kriter seçin.')
    expect(d(yeni({ kosullar: [[{ alan: 'muzik', degerler: [] }]] }))).toBe('“Arka plan müziği” koşulunda en az bir değer seçin.')
    expect(d(yeni({ seviye: 'giris', kosullar: [[{ alan: 'kat', degerler: [0] }]] }))).toMatch(/^Kat koşulu/)
    expect(d(yeni({ olcum: { alan: 'muzik', enFazla: 3, kapsayici: true } }))).toMatch(/^Ölçüm kuralı/)
    expect(d(yeni({ olcum: { alan: 'gurultu_yogun_db', enFazla: 60, kapsayici: true } }))).toBeNull()
  })
  it('arşivdeki kritere başvuran filtre geri açılamaz; arşivlenen filtre denetlenmez', () => {
    const kriterler = KRITERLER.map((k) => (k.anahtar === 'baskin_isik' ? { ...k, aktif: false } : k))
    const f = { ...filtre('dogal_isik'), aktif: false }
    expect(filtreDenetle(f, { ...f, aktif: true }, baglam({ kriterler }))).toBe('Koşuldaki “baskin_isik” kriteri yok ya da arşivde.')
    expect(filtreDenetle(filtre('dogal_isik'), f, baglam({ kriterler }))).toBeNull()
  })
})

describe('değişiklik kaydı işlem türü', () => {
  it('ekle / güncelle / arşivle / geri al', () => {
    expect(islemTuru(null, { aktif: true })).toBe('ekle')
    expect(islemTuru({ aktif: true }, { aktif: true })).toBe('guncelle')
    expect(islemTuru({ aktif: true }, { aktif: false })).toBe('arsivle')
    expect(islemTuru({ aktif: false }, { aktif: true })).toBe('geri_al')
  })
})

describe('panel yardımcıları', () => {
  it('seçenek değeri üretimi', async () => {
    const { degerUret } = await import('./tanimKorumasi.js')
    expect(degerUret('Gün ışığı')).toBe('gun_isigi')
    expect(degerUret('1. kat')).toBe('1_kat')
  })
  it('sıra değişimi: komşuyla yer değiştirir; uçlarda boş', async () => {
    const { siraDegisimi } = await import('./tanimKorumasi.js')
    const l = [{ anahtar: 'a', sira: 10 }, { anahtar: 'b', sira: 20 }, { anahtar: 'c', sira: 30 }]
    expect(siraDegisimi(l, 'b', -1)).toEqual([{ anahtar: 'b', sira: 10 }, { anahtar: 'a', sira: 20 }])
    expect(siraDegisimi(l, 'a', -1)).toEqual([])
    expect(siraDegisimi(l, 'c', 1)).toEqual([])
    const esit = [{ anahtar: 'a', sira: 5 }, { anahtar: 'b', sira: 5 }]
    expect(siraDegisimi(esit, 'b', -1)).toEqual([{ anahtar: 'b', sira: 5 }, { anahtar: 'a', sira: 15 }])
  })
})
