// @vitest-environment jsdom
// Karşılama ("Nasıl bir yer arıyorsun?"), seçim özeti ve saklama kuralları.
import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TERCIH_ANAHTARI, tercihKaydet, tercihOku, tercihYenile } from '../lib/tercih.js'
import { iyelikEki } from '../metin/tr.js'
import { METIN } from '../sabitler.js'
import { sayfaCiz } from './ciz.jsx'
import { dizin } from './sentetik.js'

const S = METIN.sihirbaz
let acik
beforeEach(() => {
  localStorage.clear()
  tercihYenile()
})
afterEach(() => acik?.kapat())

async function ciz(yol = '/') {
  acik = await sayfaCiz(dizin(), yol)
  return acik.kap
}
const dugme = (kap, ad) => [...kap.querySelectorAll('button')].find((b) => b.textContent.trim() === ad)
const bas = (kap, ad) => act(async () => dugme(kap, ad).click())
const kare = () => act(async () => new Promise((r) => requestAnimationFrame(r)))
const saklanan = () => JSON.parse(localStorage.getItem(TERCIH_ANAHTARI))
async function yaz(kap, metin) {
  const kutu = kap.querySelector('#kisaca-yaz')
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(kutu, metin)
    kutu.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await bas(kap, S.yazGonder)
}

describe('ilk giriş', () => {
  it('karşılama listenin üstünde; liste yerinde duruyor; tek h1', async () => {
    const kap = await ciz()
    expect(kap.querySelector('h1').textContent).toBe(S.baslik)
    expect(kap.querySelectorAll('h1')).toHaveLength(1)
    expect(kap.querySelectorAll('.sonuc-ogesi')).toHaveLength(3)
    expect(kap.querySelector('.sihirbaz').compareDocumentPosition(kap.querySelector('.sonuc-listesi')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('üç adım: seçim, Geri, odak adımın başlığında; sonunda cihazda saklanır ve duyurulur', async () => {
    const kap = await ciz()
    await bas(kap, 'Ders çalışmak')
    expect(document.activeElement.textContent).toBe(S.sorular.ulasim)
    expect(kap.querySelector('.sihirbaz-ilerleme').textContent).toContain('2 / 3')
    await bas(kap, METIN.geri)
    expect(dugme(kap, 'Ders çalışmak').getAttribute('aria-pressed')).toBe('true')
    await bas(kap, 'Ders çalışmak')
    await bas(kap, 'Basamaksız giriş')
    expect(localStorage.getItem(TERCIH_ANAHTARI)).toBeNull() // bitmeden saklanmaz
    await bas(kap, S.devam)
    await bas(kap, 'Sessiz')
    await bas(kap, S.goster)
    await kare()
    expect(saklanan()).toEqual({ amac: 'ders', ihtiyaclar: ['basamaksiz', 'sessiz'] })
    expect(kap.querySelector('.sihirbaz')).toBeNull()
    expect(kap.querySelector('.tercih-ozeti').textContent).toContain('Senin için: Basamaksız giriş · Sessiz · Ders çalışmak')
    expect(document.activeElement.id).toBe('ozet-baslik')
    expect(kap.querySelector('[aria-live]').textContent).toBe('Sana göre 3 mekân sıralandı; hepsini karşılayan yok.')
    expect(kap.querySelector('.liste-notu').textContent).toContain('Tüm ihtiyaçlarını karşılayan doğrulanmış mekân yok. En yakın seçenekler aşağıda.')
    expect(kap.querySelector('.grup-eksik .sonuc-ogesi')).not.toBeNull()
  })

  it('"İhtiyacım yok" diğerlerini kaldırır, bir ihtiyaç seçilince kendisi kalkar; Atla seçimi bırakmaz', async () => {
    const kap = await ciz()
    await bas(kap, S.atla)
    const basili = (ad) => dugme(kap, ad).getAttribute('aria-pressed')
    await bas(kap, 'Basamaksız giriş')
    await bas(kap, S.hicbiri.ulasim)
    expect([basili('Basamaksız giriş'), basili(S.hicbiri.ulasim)]).toEqual(['false', 'true'])
    await bas(kap, 'Basamaksız giriş')
    expect([basili('Basamaksız giriş'), basili(S.hicbiri.ulasim)]).toEqual(['true', 'false'])
    await bas(kap, S.atla)
    await bas(kap, S.atla)
    expect(saklanan()).toEqual({ amac: null, ihtiyaclar: [] })
  })

  it('"Şimdilik geç" ve Esc: hiçbir şey saklanmaz, karşılama yeniden açılabilir', async () => {
    const kap = await ciz()
    await act(async () => dugme(kap, 'Yemek').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })))
    expect(kap.querySelector('.sihirbaz')).toBeNull()
    expect(localStorage.getItem(TERCIH_ANAHTARI)).toBeNull()
    await bas(kap, METIN.ozet.sec)
    expect(kap.querySelector('.sihirbaz')).not.toBeNull()
    await bas(kap, S.gec)
    expect(kap.querySelector('.sihirbaz')).toBeNull()
  })
})

describe('kısaca yazma', () => {
  it('çiplerle onaylatır; çip çıkarılır ve eklenir; metin saklanmaz, adrese ve ağa gitmez', async () => {
    const ag = vi.spyOn(globalThis, 'fetch')
    const kap = await ciz()
    await yaz(kap, 'sessiz asansörlü ders çalışacak yer')
    expect(kap.querySelector('.anlasilan-mesaj').textContent).toBe('Anladığım: Asansör · Sessiz · Ders çalışmak. Doğru mu?')
    const cip = (ad) => [...kap.querySelectorAll('.anlasilan .ihtiyac')].find((b) => b.textContent === ad)
    await act(async () => cip('Asansörle ulaşılabilir').click())
    await bas(kap, S.baskaEkle)
    await act(async () => cip('Doğal ışık').click())
    await bas(kap, S.evetGoster)
    expect(saklanan()).toEqual({ amac: 'ders', ihtiyaclar: ['sessiz', 'dogal_isik'] })
    expect(JSON.stringify({ ...localStorage })).not.toContain('çalışacak')
    expect(window.location.href).not.toMatch(/sessiz|f=/)
    expect(ag).not.toHaveBeenCalled()
    ag.mockRestore()
  })
  it('anlaşılmazsa seçenekler mesajın altında açılır', async () => {
    const kap = await ciz()
    await yaz(kap, 'merhaba')
    expect(kap.querySelector('.anlasilan-mesaj').textContent).toBe(S.anlasilmadi)
    expect(kap.querySelectorAll('.anlasilan .ihtiyac').length).toBe(dizin().tanim.filtreler.length)
  })
})

describe('kayıtlı tercih', () => {
  it('sihirbaz yok; Değiştir aynı seçimleri açar, dokunuş hemen saklanır', async () => {
    tercihKaydet({ amac: 'kahve', ihtiyaclar: ['sessiz'] })
    const kap = await ciz()
    expect(kap.querySelector('.sihirbaz')).toBeNull()
    expect(kap.querySelector('.ihtiyac-secici')).toBeNull()
    await bas(kap, METIN.ozet.degistir)
    await bas(kap, 'Seyrek oturma')
    await bas(kap, 'Spor')
    expect(saklanan()).toEqual({ amac: 'spor', ihtiyaclar: ['sessiz', 'seyrek_oturma'] })
    await bas(kap, METIN.ozet.tamam)
    expect(kap.querySelector('.ihtiyac-secici')).toBeNull()
  })

  it('mekân sayfası da saklı seçime göre sonuç verir', async () => {
    tercihKaydet({ amac: null, ihtiyaclar: ['sessiz'] })
    expect((await ciz('/mekan/1')).querySelectorAll('.sonuc-kutusu .ihtiyac-durumu')).toHaveLength(1)
  })

  it('?f= önceliklidir ve saklı seçimi değiştirmez', async () => {
    tercihKaydet({ amac: 'ders', ihtiyaclar: ['sessiz'] })
    const kap = await ciz('/?f=basamaksiz,asansor')
    expect(kap.querySelector('.tercih-ozeti').textContent).toMatch(/^Bağlantıdaki seçim: Basamaksız giriş · Asansör/)
    await act(async () => kap.querySelector('.kaldir-cipleri button')?.click())
    expect(saklanan().ihtiyaclar).toEqual(['sessiz'])
    await bas(kap, METIN.ozet.kendineDon)
    expect(kap.querySelector('.tercih-ozeti').textContent).toContain('Senin için: Sessiz')
  })

  it('türü uyan satırda neden: "Çalışma yeri"; yalnızca amaç seçiliyse uyanlar önce', async () => {
    tercihKaydet({ amac: 'ders', ihtiyaclar: ['sessiz'] })
    const kap = await ciz()
    expect(kap.querySelector('.grup-uygun .neden').textContent).toContain('Çalışma yeri')
    await act(async () => tercihKaydet({ amac: 'ders', ihtiyaclar: [] }))
    expect([...kap.querySelectorAll('.sonuc-ad')].map((x) => x.textContent)).toEqual(['Sakin oda', 'Sınır oda', 'Doğrulanmamış oda'])
    expect(kap.querySelector('.sonuc-listesi').textContent).not.toMatch(/\bUygun\b|✓/)
  })

  it('bozuk kayıt ve kapalı depo sayfayı bozmaz', async () => {
    localStorage.setItem(TERCIH_ANAHTARI, '{bozuk')
    tercihYenile()
    expect(tercihOku().tercih).toBeNull()
    const yaz = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('kapalı')
    })
    tercihKaydet({ amac: null, ihtiyaclar: ['sessiz'] })
    yaz.mockRestore()
    expect((await ciz()).querySelector('.tercih-ozeti').textContent).toContain('Sessiz')
  })
})

it('iyelik eki sayının okunuşuna uyar', () => {
  const yazilan = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((n) => `${n}’${iyelikEki(n)}`)
  expect(yazilan.join(' ')).toBe('1’i 2’si 3’ü 4’ü 5’i 6’sı 7’si 8’i 9’u 10’u 12’si 20’si 30’u 40’ı 50’si 60’ı 70’i 80’i 90’ı 100’ü')
})
