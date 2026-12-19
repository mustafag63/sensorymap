// @vitest-environment jsdom
// Topluluk düzenlemesi, gerçek örnek kaynak ve gerçek VeriSaglayici ile ekranda.
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import VeriSaglayici from '../components/VeriSaglayici.jsx'
import { dizinOlustur } from '../lib/dizin.js'
import { eslesmeDizini, secilebilirler } from '../lib/aralik.js'
import { mekanEslesmesi } from '../lib/eslesme.js'
import { duzenlemeYamasi, oyYamasi, ziyaretCevabi, ziyaretSorulari } from '../lib/topluluk.js'
import * as kaynak from '../lib/veri.js'
import BulSayfasi from '../pages/BulSayfasi.jsx'
import MekanSayfasi from '../pages/MekanSayfasi.jsx'
import { METIN } from '../sabitler.js'
import { sayfaCiz } from './ciz.jsx'
import { SENTETIK } from './sentetik.js'

const T = METIN.topluluk
const kisi = (n) => localStorage.setItem('sensorymap.anonimKimlik', `test-${n}`)
let kok
let kap
async function ac(yol) {
  await kaynak.verileriGetir() // kaynak modülü yüklensin; ilk çizimde veri hazır olur
  kap = document.createElement('div')
  document.body.append(kap)
  kok = createRoot(kap)
  await act(async () => {
    kok.render(
      <VeriSaglayici>
        <MemoryRouter initialEntries={[yol]}>
          <Routes>
            <Route path="/" element={<BulSayfasi />} />
            <Route path="/mekan/:id" element={<MekanSayfasi />} />
          </Routes>
        </MemoryRouter>
      </VeriSaglayici>,
    )
  })
}
const kapat = () => {
  act(() => kok?.unmount())
  kap?.remove()
  kok = null
}
const dugme = (kutu, metin) => [...kutu.querySelectorAll('button')].find((b) => b.textContent.startsWith(metin))
const tikla = (b) => act(async () => b.click())
const satir = (a) => kap.querySelector(`.kriter-satiri[data-ozellik="${a}"]`) ?? kap.querySelector(`[data-ozellik="${a}"]`)
const canli = () => kap.querySelector('[data-canli]').textContent

beforeEach(() => localStorage.clear())
afterEach(() => {
  kapat()
  vi.restoreAllMocks()
})

describe('satırda düzenleme', () => {
  it('Düzenle → seçenek tek dokunuşla kaydeder; mesaj, önceki bilgi ve Geri al görünür; odak Düzenle düğmesinde', async () => {
    await ac('/mekan/1')
    expect(kap.querySelector('.ilk-katki-notu').textContent).toContain(T.ilkNot)
    await tikla(dugme(satir('oturma'), T.duzenle))
    const eski = satir('oturma').querySelector('.secenek[aria-pressed="true"]').textContent
    await tikla(satir('oturma').querySelector('.secenek[aria-pressed="false"]'))
    expect(satir('oturma').textContent).toContain(T.kaydedildi)
    expect(canli()).toBe(T.kaydedildi)
    expect(satir('oturma').querySelector('[data-guven]').dataset.guven).toBe('teyitsiz')
    expect(satir('oturma').querySelector('.onceki-bilgi').textContent).toContain(eski)
    expect(satir('oturma').textContent).toContain(T.kendin)
    expect(document.activeElement).toBe(dugme(satir('oturma'), T.duzenle))
    expect(kap.querySelector('.ilk-katki-notu')).toBeNull()
    await tikla(satir('oturma').querySelector('.geri-al'))
    expect(satir('oturma').querySelector('[data-guven]').dataset.guven).toBe('dogrulanmis')
    expect(satir('oturma').querySelector('.kriter-deger').textContent).toContain(eski)
  })

  it('Esc seçimi kaydetmeden kapatır; odak Düzenle düğmesine döner', async () => {
    await ac('/mekan/1')
    await tikla(dugme(satir('oturma'), T.duzenle))
    await act(async () => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })))
    expect(satir('oturma').querySelector('.secenek-secimi')).toBeNull()
    expect(document.activeElement).toBe(dugme(satir('oturma'), T.duzenle))
  })

  it('başkasının bilgisine 2 Evet → Doğrulandı', async () => {
    const a = (await kaynak.verileriGetir()).alanlar.find((x) => x.nesne_id === 1 && x.nesne_turu === 'mekan' && x.alan_adi === 'oturma')
    const secenek = a.deger === 'sik' ? 'seyrek' : 'sik'
    kisi('ekleyen')
    await kaynak.alanDuzenle({ ...a, deger: secenek })
    for (const n of ['b', 'c']) {
      kisi(n)
      await ac('/mekan/1')
      await tikla(dugme(satir('oturma').querySelector('.evet-hayir'), T.evet))
      expect(satir('oturma').textContent).toContain(T.oyKaydedildi)
      if (n === 'b') kapat()
    }
    expect(satir('oturma').querySelector('[data-guven]').dataset.guven).toBe('dogrulanmis')
  })

  it('hata olursa ekran eski hâline döner ve mesaj görünür', async () => {
    await ac('/mekan/1')
    const once = satir('baskin_isik').querySelector('.kriter-deger').textContent
    await tikla(dugme(satir('baskin_isik'), T.duzenle))
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => 'hizli')
    for (let i = 0; i < 10; i++) {
      const a = (await kaynak.verileriGetir()).alanlar.find((x) => x.nesne_id === 2 && x.alan_adi === 'muzik' && x.nesne_turu === 'mekan')
      await kaynak.alanDuzenle({ nesne_turu: 'mekan', nesne_id: 2, alan_adi: 'muzik', surum: a?.surum, deger: a?.deger === 'var' ? 'yok' : 'var' })
    }
    await tikla(satir('baskin_isik').querySelector('.secenek[aria-pressed="false"]'))
    expect(satir('baskin_isik').textContent).toContain(METIN.hatalar.cokHizli)
    expect(satir('baskin_isik').querySelector('.kriter-deger').textContent).toBe(once)
  })
})

describe('Şu an nasıl?, etiketler', () => {
  it('oy "Şimdi:" satırını yazar; kayıtlı gürültü bilgisi değişmez', async () => {
    await ac('/mekan/2')
    expect(kap.textContent).not.toContain('Şimdi:')
    const guven = [...kap.querySelectorAll('[data-guven]')].map((x) => x.dataset.guven)
    await tikla(dugme(kap.querySelector('.su-an'), 'Gürültülü'))
    expect(kap.querySelector('.simdi-satiri').textContent).toBe('Şimdi: Gürültülü (son 2 saatte 1 kişi)')
    expect([...kap.querySelectorAll('[data-guven]')].map((x) => x.dataset.guven)).toEqual(guven)
  })

  it('etiket çipi basılı kalır ve sayısı yazar', async () => {
    await ac('/mekan/2')
    await tikla(dugme(kap.querySelector('.etiketler'), 'Çok kalabalıktı'))
    expect(dugme(kap.querySelector('.etiketler'), 'Çok kalabalıktı').getAttribute('aria-pressed')).toBe('true')
    expect(kap.querySelector('.son-etiketler').textContent).toBe('Son 7 günde: Çok kalabalıktı (1)')
  })
})

describe('katkı kapalıyken (migration yok)', () => {
  it('sayfa salt okunur: düzenleme, oy, ziyaret, etiket yok; hata bildirimi en altta kalır', async () => {
    const s = await sayfaCiz(dizinOlustur({ ...structuredClone(SENTETIK), topluluk: null }), '/mekan/1?f=basamaksiz')
    for (const x of ['.duzenle', '.evet-hayir', '.su-an', '.ziyaret', '.etiketler', '.ilk-katki-notu', '.biliyorum']) expect(s.kap.querySelector(x), x).toBeNull()
    expect([...s.kap.querySelectorAll('.detay-bolum')].at(-1).querySelector('.hata-bildir')).not.toBeNull()
    s.kapat()
  })
})

describe('ziyaret cevabı', () => {
  const d = dizinOlustur(structuredClone(SENTETIK))
  const soru = (m, f) => ziyaretSorulari(d.mekan(m), [f], d)[0]
  it('karşılanan ihtiyaçta Evet → Evet oyu; Hayır → Hayır oyu ve seçim', () => {
    const s = soru(2, 'basamaksiz')
    expect(s.girisAdi).toBe('Basamaksız kapı')
    expect(ziyaretCevabi(s, true)).toMatchObject({ oylar: [{ evet: true }], sec: null })
    expect(ziyaretCevabi(s, false)).toMatchObject({ oylar: [{ evet: false }], sec: { alan_adi: 'basamaksiz' } })
  })
  it('gürültü ziyarette sorulmaz', () => {
    expect(soru(1, 'sessiz')).toBeUndefined()
  })
})

// GÖREV ŞARTI: doğrulanmamış bilgi hiçbir senaryoda "Uygun"a katkı vermez.
describe('doğrulanmamış değer asla "Uygun"a katkı vermez', () => {
  const saglayan = (veri) => {
    const d = dizinOlustur(veri)
    const uygun = new Set()
    for (const m of d.mekanlar)
      for (const f of d.tanim.filtreler)
        if (mekanEslesmesi(m, [f.anahtar], eslesmeDizini(d), d.tanim).detay[0].sonuc === 'saglar') uygun.add(`${m.id}:${f.anahtar}`)
    return uygun
  }
  const yalnizDogrulanmis = (veri) => ({ ...veri, alanlar: veri.alanlar.filter((a) => a.durum === 'dogrulanmis') })
  const denetle = (veri, ne) => {
    const temiz = saglayan(yalnizDogrulanmis(veri))
    for (const u of saglayan(veri)) expect(temiz.has(u), `${ne}: ${u} doğrulanmamış bilgiyle Uygun oldu`).toBe(true)
  }

  it('her düzenlenebilir alanın her seçeneği, her nesnede: iyimser görünüm dahil', async () => {
    const veri = await kaynak.verileriGetir()
    denetle(veri, 'başlangıç')
    const d = dizinOlustur(veri)
    let sayi = 0
    for (const k of d.tanim.kriterler.filter((x) => x.duzenlenebilir)) {
      for (const n of k.nesne === 'giris' ? d.girisler : d.mekanlar) {
        for (const s of secilebilirler(k)) {
          const h = { nesne_turu: k.nesne, nesne_id: n.id, alan_adi: k.anahtar }
          const yeni = duzenlemeYamasi(h, s)(veri)
          denetle(yeni, `${k.anahtar}=${s}`)
          denetle(oyYamasi(h, true)(yeni), `${k.anahtar}=${s} + Evet`)
          // Eksik kalan diğer bilgiler doğrulanmış olsa bile yeni değer tek başına Uygun yapamaz.
          const oncesi = saglayan({ ...veri, alanlar: veri.alanlar.filter((a) => !(a.nesne_turu === h.nesne_turu && a.nesne_id === h.nesne_id && a.alan_adi === h.alan_adi)) })
          for (const u of saglayan(yeni)) expect(oncesi.has(u), `${k.anahtar}=${s}: ${u}`).toBe(true)
          sayi++
        }
      }
    }
    expect(sayi).toBeGreaterThan(100)
  })

  it('rastgele düzenleme, oy ve etiket dizileri (örnek kaynak): her adımda', async () => {
    let x = 20261219
    const rast = (n) => {
      x = (Math.imul(x, 1103515245) + 12345) >>> 0
      return (x >>> 8) % n
    }
    const basari = { duzenle: 0, oy: 0 }
    for (let i = 0; i < 400; i++) {
      kisi(`r${rast(60)}`)
      const veri = await kaynak.verileriGetir()
      const d = dizinOlustur(veri)
      const k = d.tanim.kriterler.filter((z) => z.duzenlenebilir)[rast(17)]
      const liste = k.nesne === 'giris' ? d.girisler : d.mekanlar
      const n = liste[rast(liste.length)]
      const h = { nesne_turu: k.nesne, nesne_id: n.id, alan_adi: k.anahtar, surum: d.alan(k.nesne, n.id, k.anahtar)?.surum ?? 0 }
      const duzenlemeMi = rast(3) === 0
      try {
        if (duzenlemeMi) await kaynak.alanDuzenle({ ...h, deger: k.secenekler[rast(k.secenekler.length)].deger })
        else await kaynak.oyVer({ ...h, evet: rast(3) > 0 })
        basari[duzenlemeMi ? 'duzenle' : 'oy']++
      } catch {
        // kural gereği reddedildi (kendi bilgisi, boş değer, hız sınırı)
      }
      denetle(await kaynak.verileriGetir(), `adım ${i}`)
    }
    expect(basari.duzenle).toBeGreaterThan(30)
    expect(basari.oy).toBeGreaterThan(30)
  })
})
