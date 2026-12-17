// @vitest-environment jsdom
// Dokunulmaz kurallar, ekranda (render edilmiş liste ve kartta) — kütüphane testlerine ek olarak:
//  1. dB sayısı hiçbir yerde görünmez (gizli metin dahil).
//  2. Teyitsiz ya da eksik veri hiçbir ihtiyaç satırında ve sonuç rozetinde ✓ olmaz.
//  3. Önerilen giriş yalnızca doğrulanmış basamaksız / rampalı giriş varsa; yoksa sabit uyarı metni.
//  4. Teyitsiz veriye dayanan mekân "Uygun" grubunda görünmez.
import { afterEach, describe, expect, it } from 'vitest'
import { dizinOlustur } from '../lib/dizin.js'
import { mekanEslesmesi } from '../lib/eslesme.js'
import { METIN } from '../sabitler.js'
import { sayfaCiz } from './ciz.jsx'

const D = 'dogrulanmis'
const T = 'teyitsiz'
const alan = ([nesne_turu, nesne_id, alan_adi, deger, durum]) => ({
  nesne_turu, nesne_id, alan_adi, deger, durum, kaynak: 'ekip', guncelleme: '2026-12-03T10:00:00Z',
})

// Ayırt edilebilir dB değerleri: ekranda hiçbir biçimde (46,37 / 46.37) geçmemeli.
const DB = { m1: '46.37', m2: '49.51', m3: '41.23' }

export const SENTETIK = {
  binalar: [
    { id: 1, ad: 'Teyitsiz Bina', enlem: 38.7, boylam: 35.4 },
    { id: 2, ad: 'Doğrulanmış Bina', enlem: 38.71, boylam: 35.41 },
  ],
  girisler: [
    { id: 11, bina_id: 1, ad: 'Teyitsiz kapı', enlem: 38.7, boylam: 35.4 },
    { id: 21, bina_id: 2, ad: 'Basamaksız kapı', enlem: 38.71, boylam: 35.41 },
    { id: 22, bina_id: 2, ad: 'Basamaklı kapı', enlem: 38.71, boylam: 35.41 },
  ],
  mekanlar: [
    { id: 1, bina_id: 1, ad: 'Sakin oda', tur: 'kutuphane', kat: 0 },
    { id: 2, bina_id: 2, ad: 'Sınır oda', tur: 'calisma_salonu', kat: 1 },
    { id: 3, bina_id: 2, ad: 'Teyitsiz oda', tur: 'kafe', kat: 0 },
  ],
  alanlar: [
    ['giris', 11, 'basamaksiz', 'var', T],
    ['giris', 11, 'kapi_genisligi_cm', '95', D],
    ['giris', 21, 'basamaksiz', 'var', D],
    ['giris', 21, 'kapi_genisligi_cm', '120', D],
    ['giris', 22, 'basamaksiz', 'yok', D],
    ['mekan', 1, 'gurultu_yogun', 'sessiz', D],
    ['mekan', 1, 'gurultu_yogun_db', DB.m1, D],
    ['mekan', 1, 'acik_floresan', 'yok', T],
    ['mekan', 2, 'gurultu_yogun', 'sessiz', D],
    ['mekan', 2, 'gurultu_yogun_db', DB.m2, D],
    ['mekan', 2, 'asansor_var', 'var', T],
    ['mekan', 2, 'asansor_calisiyor', 'evet', D],
    ['mekan', 3, 'gurultu_yogun', 'sessiz', T],
    ['mekan', 3, 'gurultu_yogun_db', DB.m3, T],
    ['mekan', 3, 'oturma', 'seyrek', D],
  ].map(alan),
}

export const dizin = () => dizinOlustur(structuredClone(SENTETIK))

const FILTRE_KUMELERI = [[], ['basamaksiz'], ['sessiz'], ['asansor'], ['floresan_yok'], ['basamaksiz', 'sessiz', 'asansor', 'seyrek_oturma']]
const adres = (yol, f) => (f.length ? `${yol}?f=${f.join(',')}` : yol)

let acik
afterEach(() => acik?.kapat())
async function ciz(yol) {
  acik = await sayfaCiz(dizin(), yol)
  return acik.kap
}

describe('ekranda dB görünmez', () => {
  const dbYok = (metin) => {
    expect(metin).not.toMatch(/\d\s*dB\b/)
    for (const d of Object.values(DB)) {
      expect(metin).not.toContain(d)
      expect(metin).not.toContain(d.replace('.', ','))
    }
  }

  for (const f of FILTRE_KUMELERI) {
    it(`liste, ihtiyaçlar: [${f.join(', ') || 'yok'}]`, async () => {
      dbYok((await ciz(adres('/', f))).textContent)
    })
    for (const id of [1, 2, 3]) {
      it(`kart ${id}, ihtiyaçlar: [${f.join(', ') || 'yok'}] (gizli bölümler dahil)`, async () => {
        dbYok((await ciz(adres(`/mekan/${id}`, f))).textContent)
      })
    }
  }
})

describe('teyitsiz ya da eksik veri ✓ olmaz', () => {
  // Her ihtiyaç satırı ve sonuç rozeti, eslesme.js'in sonucuyla bağımsız olarak karşılaştırılır.
  for (const f of FILTRE_KUMELERI.filter((x) => x.length)) {
    for (const id of [1, 2, 3]) {
      it(`kart ${id}, ihtiyaçlar: [${f.join(', ')}]`, async () => {
        const d = dizin()
        const beklenen = mekanEslesmesi(d.mekan(id), f, d, d.tanim)
        const kap = await ciz(adres(`/mekan/${id}`, f))
        const ozet = kap.querySelector('.mekan-karti .ihtiyac-ozeti')
        const rozet = ozet.querySelector('.sonuc-rozeti').textContent
        if (beklenen.sonuc === 'uygun') expect(rozet).toContain('✓')
        else expect(rozet).not.toContain('✓')
        const satirlar = [...ozet.querySelectorAll('.ihtiyac-durumu')]
        expect(satirlar).toHaveLength(beklenen.detay.length)
        for (const det of beklenen.detay) {
          const satir = satirlar.find((s) => s.textContent.includes(`${det.filtre.etiket}:`))
          if (det.sonuc === 'saglar') expect(satir.textContent).toContain('✓')
          else expect(satir.textContent, `${det.filtre.anahtar}: ${det.sonuc}`).not.toContain('✓')
        }
      })
    }
  }

  it('teyitsiz veriye dayanan mekân listede "Uygun" grubunda değil', async () => {
    const kap = await ciz('/?f=sessiz')
    const uygun = kap.querySelector('.grup-uygun')?.textContent ?? ''
    expect(uygun).toContain('Sakin oda') // doğrulanmış 46,37 → sessiz
    expect(uygun).not.toContain('Teyitsiz oda') // ölçüm teyitsiz → Bilgi eksik
    expect(uygun).not.toContain('Sınır oda') // 47–53 sınıra yakın → Uygun değil
    expect(kap.querySelector('.grup-eksik').textContent).toContain('Teyitsiz oda')
  })
})

describe('önerilen giriş kuralı', () => {
  it('yalnızca teyitsiz basamaksız giriş varsa önerilen giriş yok, sabit uyarı var', async () => {
    const kap = await ciz('/mekan/1')
    const kart = kap.querySelector('.mekan-karti')
    expect(kart.textContent).not.toContain(METIN.kart.onerilenGiris)
    expect(kart.textContent).toContain(METIN.kart.dogrulanmisGirisYok)
  })

  it('doğrulanmış basamaksız giriş önerilir, basamaklı önerilmez', async () => {
    const kap = await ciz('/mekan/2')
    const kart = kap.querySelector('.mekan-karti')
    expect(kart.textContent).toContain(METIN.kart.onerilenGiris)
    expect(kart.textContent).toContain('Basamaksız kapı')
    expect(kart.textContent).not.toContain(METIN.kart.dogrulanmisGirisYok)
  })
})

describe('güvenilirlik etiketi (K-1)', () => {
  it('hiçbir güvenilirlik etiketinde ✓ yok; metinler Doğrulandı / Doğrulanmadı / Bilgi yok', async () => {
    const kap = await ciz('/mekan/1')
    const etiketler = [...kap.querySelectorAll('[data-guven]')]
    expect(etiketler.length).toBeGreaterThan(0)
    const gorulen = new Set()
    for (const e of etiketler) {
      expect(e.textContent).not.toContain('✓')
      gorulen.add(e.dataset.guven)
      expect(e.textContent).toMatch({ dogrulanmis: /^Doğrulandı/, teyitsiz: /^Doğrulanmadı/, veri_yok: /^Bilgi yok/ }[e.dataset.guven])
    }
    expect([...gorulen].sort()).toEqual(['dogrulanmis', 'teyitsiz', 'veri_yok'])
  })

  it('uygunluk plakasında ✓ yalnızca "Uygun" için', async () => {
    for (const f of FILTRE_KUMELERI.filter((x) => x.length)) {
      for (const id of [1, 2, 3]) {
        const kap = await ciz(adres(`/mekan/${id}`, f))
        for (const p of kap.querySelectorAll('[data-uygunluk]')) {
          if (p.dataset.uygunluk === 'uygun') expect(p.textContent).toContain('✓')
          else expect(p.textContent).not.toContain('✓')
        }
        acik.kapat()
        acik = null
      }
    }
  })
})
