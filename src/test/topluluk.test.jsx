// @vitest-environment jsdom
// Topluluk düzenlemesi, gerçek örnek kaynak ve gerçek VeriSaglayici ile ekranda.
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import VeriSaglayici from '../components/VeriSaglayici.jsx'
import { dizinOlustur } from '../lib/dizin.js'
import { eslesmeDizini } from '../lib/aralik.js'
import { mekanEslesmesi } from '../lib/eslesme.js'
import { anlikOzet, duzenlemeYamasi, gecenDakika } from '../lib/topluluk.js'
import * as kaynak from '../lib/veri.js'
import BulSayfasi from '../pages/BulSayfasi.jsx'
import MekanSayfasi from '../pages/MekanSayfasi.jsx'
import { METIN } from '../sabitler.js'
import { sayfaCiz } from './ciz.jsx'
import { SENTETIK } from './sentetik.js'

const T = METIN.topluluk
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
  it('Düzenle → seçenek tek dokunuşla, onaysız kaydeder; mesaj ve Geri al görünür; odak Düzenle düğmesinde', async () => {
    await ac('/mekan/1')
    expect(kap.querySelector('.ilk-katki-notu').textContent).toContain(T.ilkNot)
    await tikla(dugme(satir('oturma'), T.duzenle))
    const eski = satir('oturma').querySelector('.secenek[aria-pressed="true"]').textContent
    await tikla(satir('oturma').querySelector('.secenek[aria-pressed="false"]'))
    expect(satir('oturma').textContent).toContain(T.kaydedildi)
    expect(canli()).toBe(T.kaydedildi)
    // Doğrulama yok: etiket, "önceki bilgi" ve "doğrulama bekleniyor" notu çizilmez.
    expect(satir('oturma').querySelector('[data-guven]')).toBeNull()
    expect(satir('oturma').querySelector('.onceki-bilgi')).toBeNull()
    expect(satir('oturma').textContent).not.toContain(T.kendin)
    expect(satir('oturma').querySelector('.evet-hayir')).toBeNull()
    expect(document.activeElement).toBe(dugme(satir('oturma'), T.duzenle))
    expect(kap.querySelector('.ilk-katki-notu')).toBeNull()
    await tikla(satir('oturma').querySelector('.geri-al'))
    expect(satir('oturma').querySelector('.kriter-deger').textContent).toContain(eski)
  })

  it('Esc seçimi kaydetmeden kapatır; odak Düzenle düğmesine döner', async () => {
    await ac('/mekan/1')
    await tikla(dugme(satir('oturma'), T.duzenle))
    await act(async () => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })))
    expect(satir('oturma').querySelector('.secenek-secimi')).toBeNull()
    expect(document.activeElement).toBe(dugme(satir('oturma'), T.duzenle))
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
  it('oy "Şimdi:" satırını yazar ve kayıtlı gürültü bilgisini onaysız değiştirir', async () => {
    await ac('/mekan/2')
    expect(kap.textContent).not.toContain('Şimdi:')
    await tikla(dugme(kap.querySelector('.su-an'), 'Sessiz'))
    expect(satir('gurultu_yogun').querySelector('.kriter-deger').textContent).toContain('Sessiz')
    await tikla(dugme(kap.querySelector('.su-an'), 'Gürültülü'))
    expect(satir('gurultu_yogun').querySelector('.kriter-deger').textContent).toContain('Gürültülü')
    expect(kap.querySelector('.simdi-satiri').textContent).toMatch(/^Şimdi: Gürültülü · son 2 saatte 1 kişi · az önce \(\d{1,2} \S+ \d{4}, \d\d:\d\d\)$/)
  })

  it('cevap yoksa ilk cevaba çağırır', async () => {
    await ac('/mekan/2')
    expect(kap.querySelector('.su-an').textContent).toContain(T.suAn.henuzYok)
  })

  it('başka seçeneğe dokununca onaysız hemen değişir; hızlı dokunuşta en son seçim kalır', async () => {
    await ac('/mekan/2')
    const su = () => kap.querySelector('.su-an')
    const basili = () => [...su().querySelectorAll('[aria-label$="Kalabalık"] .secenek[aria-pressed="true"]')].map((b) => b.textContent)
    const grup = () => su().querySelector('[aria-label$="Kalabalık"]')
    await act(async () => {
      dugme(grup(), 'Az').click()
      dugme(grup(), 'Çok').click() // ilki yoldayken
    })
    expect(basili()).toEqual(['Çok'])
    expect((await kaynak.verileriGetir()).topluluk.anlik.filter((x) => x.mekan_id === 2 && x.tur === 'kalabalik')).toEqual([
      expect.objectContaining({ deger: 'cok', kisi: 1, benim: true }),
    ])
    expect(grup().querySelector('.simdi-satiri').textContent).toContain('Şimdi: Çok')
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

describe('anlık özet', () => {
  const dizin = { anlikOylar: () => [
    { deger: 'orta', kisi: 1, son: '2026-12-25T10:50:00Z' },
    { deger: 'gurultulu', kisi: 3, son: '2026-12-25T10:30:00Z' },
  ] }
  it('en çok söyleneni, toplamı, en son cevabın zamanını ve dağılımı verir', () => {
    expect(anlikOzet(1, 'gurultu', dizin)).toEqual({
      deger: 'gurultulu', kisi: 3, toplam: 4, son: '2026-12-25T10:50:00Z',
      dagilim: [{ deger: 'gurultulu', kisi: 3 }, { deger: 'orta', kisi: 1 }],
    })
    expect(anlikOzet(1, 'gurultu', { anlikOylar: () => [] })).toBeNull()
  })
  it('geçen süre dakika olarak; saat farkında eksiye düşmez', () => {
    const t = Date.parse('2026-12-25T11:15:30Z')
    expect(gecenDakika('2026-12-25T10:50:00Z', t)).toBe(25)
    expect(gecenDakika('2026-12-25T11:20:00Z', t)).toBe(0)
    expect(T.suAn.neZaman(0, '14:32')).toBe('az önce (14:32)')
    expect(T.suAn.neZaman(75, '14:32')).toBe('1 sa 15 dk önce (14:32)')
  })
})

// Doğrulama yok (20261225120000): kullanıcının değişikliği hemen kesin bilgidir ve eşleşmeye yansır.
describe('değişiklik onaysız, hemen geçerli', () => {
  it('iyimser görünüm sunucuyla aynı: düzenlenen değer kesin ve eşleşmede hemen sayılır', async () => {
    const veri = await kaynak.verileriGetir()
    const h = { nesne_turu: 'mekan', nesne_id: 1, alan_adi: 'oturma' }
    const d = dizinOlustur(duzenlemeYamasi(h, 'seyrek')(veri))
    expect(d.alan('mekan', 1, 'oturma')).toMatchObject({ deger: 'seyrek', durum: 'dogrulanmis', kaynak: 'kullanici' })
    expect(mekanEslesmesi(d.mekan(1), ['seyrek_oturma'], eslesmeDizini(d), d.tanim).detay[0].sonuc).toBe('saglar')
    const d2 = dizinOlustur(duzenlemeYamasi(h, 'sik')(veri))
    expect(mekanEslesmesi(d2.mekan(1), ['seyrek_oturma'], eslesmeDizini(d2), d2.tanim).detay[0].sonuc).toBe('saglamaz')
  })

  it('veri yüklenirken kalan "teyitsiz" satırlar da kesin gelir', async () => {
    expect((await kaynak.verileriGetir()).alanlar.some((a) => a.durum === 'teyitsiz')).toBe(false)
    expect(kaynak.kesinlestir({ alanlar: [{ deger: 'var', durum: 'teyitsiz' }, { deger: null, durum: 'veri_yok' }] }).alanlar.map((a) => a.durum)).toEqual(['dogrulanmis', 'veri_yok'])
  })

  it('ekip ölçümünden sonra kullanıcı gürültüyü değiştirirse eşleşme yeni bilgiye bakar', () => {
    const veri = structuredClone(SENTETIK)
    const d = dizinOlustur(duzenlemeYamasi({ nesne_turu: 'mekan', nesne_id: 1, alan_adi: 'gurultu_yogun' }, 'gurultulu')(veri))
    expect(mekanEslesmesi(d.mekan(1), ['sessiz'], eslesmeDizini(d), d.tanim).detay[0].sonuc).toBe('saglamaz')
  })
})
