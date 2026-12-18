// @vitest-environment jsdom
// Dokunulmaz kurallar, ekranda (render edilmiş liste ve kartta) — kütüphane testlerine ek olarak:
//  1. dB sayısı hiçbir yerde görünmez (gizli metin dahil).
//  2. Teyitsiz ya da eksik veri hiçbir ihtiyaç satırında ve sonuç rozetinde ✓ olmaz.
//  3. Önerilen giriş yalnızca doğrulanmış basamaksız / rampalı giriş varsa; yoksa sabit uyarı metni.
//  4. Teyitsiz veriye dayanan mekân "Uygun" grubunda görünmez.
import { act } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { mekanEslesmesi } from '../lib/eslesme.js'
import { METIN, SONUC_GRUPLARI } from '../sabitler.js'
import { sayfaCiz } from './ciz.jsx'
import { dizinOlustur } from '../lib/dizin.js'
import { DB, SENTETIK, dizin } from './sentetik.js'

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
    expect(uygun).not.toContain('Doğrulanmamış oda') // ölçüm teyitsiz → Bilgi eksik
    expect(uygun).not.toContain('Sınır oda') // 47–53 sınıra yakın → Uygun değil
    expect(kap.querySelector('.grup-eksik').textContent).toContain('Doğrulanmamış oda')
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

describe('ihtiyaç seçimi (K-1)', () => {
  it('seçili ihtiyaçta ✓ yok; seçili olduğu aria-pressed ve "Seçili" sözcüğüyle belli', async () => {
    const kap = await ciz('/?f=sessiz,basamaksiz')
    const dugmeler = [...kap.querySelectorAll('.ihtiyac-secici button.ihtiyac')]
    expect(dugmeler.length).toBeGreaterThan(0)
    for (const d of dugmeler) {
      expect(d.textContent).not.toContain('✓')
      const basili = d.getAttribute('aria-pressed') === 'true'
      expect(d.querySelector('.ihtiyac-isaret').textContent).toBe(basili ? METIN.ihtiyac.seciliIsaret : METIN.ihtiyac.secIsaret)
    }
    expect(dugmeler.filter((d) => d.getAttribute('aria-pressed') === 'true')).toHaveLength(2)
  })
})

// ✓ işareti yalnızca uygunluğu "uygun" olan bir öğenin içinde görünür (K-1).
function tikKontrolu(kap) {
  const yuruyen = document.createTreeWalker(kap, NodeFilter.SHOW_TEXT)
  let n
  while ((n = yuruyen.nextNode())) {
    if (!n.textContent.includes('✓')) continue
    expect(n.parentElement.closest('[data-uygunluk]')?.dataset.uygunluk, `"${n.parentElement.outerHTML}"`).toBe('uygun')
  }
}

describe('sonuç listesi (K-1)', () => {
  it('ihtiyaç seçilmemişken "Uygun" sözcüğü yok; her mekânda olgu + güvenilirlik satırı var', async () => {
    const kap = await ciz('/')
    const liste = kap.querySelector('.sonuc-listesi')
    expect(liste.textContent).not.toMatch(/\bUygun\b/)
    expect(liste.textContent).not.toContain('✓')
    const ogeler = liste.querySelectorAll('.sonuc-ogesi')
    expect(ogeler.length).toBe(3)
    for (const o of ogeler) expect(o.querySelectorAll('.olgu-satiri [data-guven]').length).toBeGreaterThan(0)
  })

  it('her grup başlığının altında Bilgi eksik ↔ Uygun değil farkını anlatan tek cümle var', async () => {
    const kap = await ciz('/?f=sessiz,basamaksiz&hepsi=1')
    for (const g of kap.querySelectorAll('.sonuc-grubu')) {
      const anahtar = [...g.classList].find((c) => c.startsWith('grup-')).slice(5)
      expect(g.querySelector('.grup-aciklama')?.textContent).toBe(SONUC_GRUPLARI[anahtar].aciklama)
    }
  })

  it.each(FILTRE_KUMELERI.filter((f) => f.length))('✓ yalnızca uygunluğu "uygun" olan öğede (f=%s)', async (...f) => {
    tikKontrolu(await ciz(adres('/', f.flat()) + (f.length ? '&hepsi=1' : '')))
  })

  it('görünen metinde "teyit" kökü yok (liste)', async () => {
    const kap = await ciz('/?f=sessiz,floresan_yok&hepsi=1')
    expect(kap.querySelector('.sonuc-listesi').textContent).not.toMatch(/teyit/i)
  })
})

describe('mekân kartı (K-1)', () => {
  it.each([1, 2, 3])('ihtiyaç seçilmemişken kartta "Uygun" sözcüğü ve ✓ yok; olgu satırları var (mekân %i)', async (id) => {
    const kap = await ciz(`/mekan/${id}`)
    const kart = kap.querySelector('.mekan-karti')
    for (const d of kart.querySelectorAll('[hidden]')) d.removeAttribute('hidden')
    expect(kart.textContent).not.toMatch(/\bUygun\b/)
    expect(kart.textContent).not.toContain('✓')
    expect(kart.querySelectorAll('.kart-ozet .olgu-satiri [data-guven]').length).toBeGreaterThan(2)
  })

  it.each(FILTRE_KUMELERI)('kartta ✓ yalnızca uygunluğu "uygun" olan öğede (f=%s)', async (...f) => {
    for (const id of [1, 2, 3]) tikKontrolu(await ciz(adres(`/mekan/${id}`, f.flat())))
  })

  it('plakanın altında Bilgi eksik ↔ Uygun değil farkını anlatan cümle', async () => {
    const kap = await ciz('/mekan/3?f=sessiz')
    const sonuc = kap.querySelector('.kart-ozet [data-uygunluk]').dataset.uygunluk
    expect(kap.querySelector('.plaka-aciklama').textContent).toBe(SONUC_GRUPLARI[sonuc].aciklama)
  })

  it.each([1, 2, 3])('kartın görünen metninde "teyit" kökü yok (mekân %i)', async (id) => {
    const kap = await ciz(`/mekan/${id}?f=sessiz,basamaksiz,asansor`)
    for (const d of kap.querySelectorAll('[hidden]')) d.removeAttribute('hidden')
    expect(kap.querySelector('.mekan-karti').textContent).not.toMatch(/teyit/i)
  })
})

describe('asansör "Sığıyor / Sığmıyor" satırında güvenilirlik etiketi', () => {
  const satir = (kap) => kap.querySelector('.olgu-alt-tekerlekli')
  it('doğrulanmış değer: "Sığmıyor" ve "Doğrulandı" aynı satırda', async () => {
    const s = satir(await ciz('/mekan/2'))
    expect(s.textContent).toContain('Sığmıyor')
    expect(s.querySelector('[data-guven]').dataset.guven).toBe('dogrulanmis')
    expect(s.textContent).toContain(METIN.guven.dogrulanmis)
  })
  it('doğrulanmamış değer: "Doğrulanmadı" etiketi, ✓ yok', async () => {
    const veri = structuredClone(SENTETIK)
    veri.alanlar.find((a) => a.nesne_id === 2 && a.alan_adi === 'asansor_tekerlekli').durum = 'teyitsiz'
    acik = await sayfaCiz(dizinOlustur(veri), '/mekan/2')
    const s = satir(acik.kap)
    expect(s.textContent).toContain('Sığmıyor')
    expect(s.querySelector('[data-guven]').dataset.guven).toBe('teyitsiz')
    expect(s.textContent).toContain(METIN.guven.teyitsiz)
    expect(s.textContent).not.toContain('✓')
  })
})

describe('listede uygun ihtiyaçlar özetlenir (B-12)', () => {
  const F = ['basamaksiz', 'sessiz', 'asansor', 'seyrek_oturma']
  it('oran "x / y ihtiyaç uygun"; tek tek yalnızca Bilgi eksik ve Uygun değil; ekran okuyucu aynı özeti okur', async () => {
    const kap = await ciz(adres('/', F))
    const ogeler = [...kap.querySelectorAll('.sonuc-ogeleri > li')]
    expect(ogeler.length).toBeGreaterThan(0)
    let gizlenenUygun = 0
    for (const li of ogeler) {
      const oran = li.querySelector('.oran')
      const [d, t] = oran.querySelector('[aria-hidden="true"]').textContent.match(/\d+/g).map(Number)
      expect(oran.textContent).toContain(METIN.liste.oran(d, t))
      expect(oran.querySelector('.visually-hidden').textContent).toBe(METIN.liste.oranSesli(d, t))
      const satirlar = [...li.querySelectorAll('.ihtiyac-durumu')]
      expect(satirlar.every((x) => x.dataset.uygunluk !== 'uygun')).toBe(true)
      expect(satirlar.length).toBe(t - d)
      gizlenenUygun += d
    }
    expect(gizlenenUygun).toBeGreaterThan(0) // test boşa geçmesin: en az bir uygun ihtiyaç özetlendi
  })
  it('kartta her ihtiyaç tek tek kalır', async () => {
    const kap = await ciz(adres('/mekan/2', F))
    expect(kap.querySelectorAll('.mekan-karti .ihtiyac-durumu').length).toBe(F.length)
  })
})

describe('asansör ölçüleri özette (B-07)', () => {
  it('kat satırının altında sandalye, kabin ve kapı; doğrulanmamış ölçü işaretli', async () => {
    const kap = await ciz('/mekan/2')
    const alt = kap.querySelector('.olgu-alt').textContent
    expect(alt).toContain('Sığmıyor')
    expect(alt).toMatch(/Kapı 80 cm \(doğrulanmadı\)/)
  })
})

describe('katkı eylemleri kartta görünür (K-3)', () => {
  const biliyorumDugmeleri = (kap) => [...kap.querySelectorAll('.kart-ozet button.biliyorum')]

  it('her "Bilgi eksik" ihtiyacın yanında "Bu bilgiyi biliyorum" var, diğerlerinde yok', async () => {
    const kap = await ciz('/mekan/1?f=basamaksiz,sessiz,floresan_yok')
    for (const li of kap.querySelectorAll('.kart-ozet .ihtiyac-durumu')) {
      const var_ = !!li.querySelector('button.biliyorum')
      expect(var_, li.textContent).toBe(li.dataset.uygunluk === 'eksik')
    }
    expect(biliyorumDugmeleri(kap).length).toBeGreaterThan(0)
  })

  it('"Bu bilgiyi biliyorum" formu eksik kriter seçili açar; odak değer alanında', async () => {
    const kap = await ciz('/mekan/1?f=basamaksiz')
    const dugme = biliyorumDugmeleri(kap)[0]
    expect(dugme.textContent).toMatch(new RegExp(`^${METIN.katki.biliyorum}`))
    await act(async () => dugme.click())
    const form = kap.querySelector('.katki-formu')
    const [hedef, kriter] = form.querySelectorAll('select')
    expect(hedef.value).toBe('giris:11')
    expect(kriter.value).toBe('basamaksiz')
    expect(document.activeElement.id).toMatch(/-deger$/)
  })

  it('listedeki bağlantı ve doğrudan adres (?bildir=) formu aynı seçimle açar', async () => {
    let kap = await ciz('/?f=basamaksiz')
    const a = kap.querySelector('.sonuc-listesi a.biliyorum-baglantisi')
    expect(a.getAttribute('href')).toMatch(/^\/mekan\/\d+\?f=basamaksiz&bildir=basamaksiz$/)
    kap = await ciz('/mekan/1?f=basamaksiz&bildir=basamaksiz')
    const [hedef, kriter] = kap.querySelectorAll('.katki-formu select')
    expect([hedef.value, kriter.value]).toEqual(['giris:11', 'basamaksiz'])
  })

  it('doğrulanmayı bekleyen bilgi katlı bölüme inmeden görünür: "Bu bilgiyi doğrula" ve "Farklı, düzelt"', async () => {
    const kap = await ciz('/mekan/1')
    const bolum = kap.querySelector('.bekleyenler')
    expect(bolum.closest('[hidden]')).toBeNull()
    expect(bolum.textContent).toContain(METIN.kart.teyitEt)
    const duzelt = [...bolum.querySelectorAll('button')].find((b) => b.textContent.startsWith(METIN.katki.duzelt))
    await act(async () => duzelt.click())
    const [hedef, kriter] = kap.querySelectorAll('.katki-formu select')
    expect([hedef.value, kriter.value]).toEqual(['mekan:1', 'acik_floresan'])
  })
})

describe('ses ölçümü kayıtlı kategoriyle yan yana (dB yok)', () => {
  it('ölçüm bölümünde kartta kayıtlı kategori ve güvenilirliği görünür; sayı yok', async () => {
    const kap = await ciz('/mekan/1')
    const dugme = [...kap.querySelectorAll('button')].find((b) => b.textContent === METIN.kart.ses.olc)
    await act(async () => dugme.click())
    const satir = kap.querySelector('.ses-kayitli')
    expect(satir.textContent).toContain(METIN.kart.ses.kayitli)
    expect(satir.textContent).toContain('Sessiz')
    expect(satir.querySelector('[data-guven="dogrulanmis"]')).not.toBeNull()
    expect(satir.textContent).not.toMatch(/\d/)
    expect(kap.querySelector('.ses-olcumu').textContent).toContain('Telefon bir desibelmetre değildir')
  })
})

describe('bina paneli /bina/:id (K-4)', () => {
  it('doğrudan bağlantıyla açılır; başlık bina adı, odak başlıkta, sayfa başlığı bina adı', async () => {
    const kap = await ciz('/bina/2')
    const h2 = kap.querySelector('.bina-paneli h2')
    expect(h2.textContent).toBe('Doğrulanmış Bina')
    expect(document.activeElement).toBe(h2)
    expect(document.title).toMatch(/^Doğrulanmış Bina – /)
  })

  it('doğrulanmış basamaksız giriş varsa "Önerilen giriş" o; diğer girişler ayrı başlıkta', async () => {
    const kap = await ciz('/bina/2')
    const [onerilen, diger] = kap.querySelectorAll('.bina-paneli section[aria-labelledby^="bina-"]')
    expect(onerilen.querySelector('h3').textContent).toBe(METIN.bina.onerilenGiris)
    expect(onerilen.querySelector('h4').textContent).toBe('Basamaksız kapı')
    expect(diger.querySelector('h3').textContent).toBe(METIN.bina.digerGirisler(1))
    expect(diger.textContent).toContain('Basamaklı kapı')
  })

  it('doğrulanmış erişilebilir giriş yoksa "Önerilen giriş" yok, sabit metin var', async () => {
    const kap = await ciz('/bina/1')
    const panel = kap.querySelector('.bina-paneli')
    expect(panel.textContent).not.toContain(METIN.bina.onerilenGiris)
    expect(panel.textContent).toContain('Bu bina için doğrulanmış erişilebilir giriş bilgisi yok')
  })

  it('bina panelinde ✓, dB ve "teyit" yok; mekânlar karta bağlanır', async () => {
    const kap = await ciz('/bina/2')
    const panel = kap.querySelector('.bina-paneli')
    expect(panel.textContent).not.toContain('✓')
    expect(panel.textContent).not.toMatch(/dB|teyit/i)
    expect([...panel.querySelectorAll('a[href^="/mekan/"]')].map((a) => a.textContent).sort()).toEqual(['Sınır oda', 'Doğrulanmamış oda'].sort())
  })

  it('kartta bina adı bina paneline bağlantı', async () => {
    const kap = await ciz('/mekan/2')
    expect(kap.querySelector('.kart-bina a').getAttribute('href')).toBe('/bina/2')
  })

  it('Esc paneli kapatır', async () => {
    const kap = await ciz('/bina/2')
    await act(async () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })))
    expect(kap.querySelector('.bina-paneli')).toBeNull()
  })
})
