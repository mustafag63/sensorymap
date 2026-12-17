// @vitest-environment jsdom
// Duyusal mod (Aşama 2 kararı): harita gizlenir, liste tam çalışır; tercih yalnızca cihazda.
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router'
import { DUYUSAL_ANAHTAR, duyusalModYenile } from '../lib/duyusalMod.js'
import { METIN } from '../sabitler.js'
import GizlilikSayfasi from '../pages/GizlilikSayfasi.jsx'
import Header from '../components/Header.jsx'
import { sayfaCiz } from './ciz.jsx'
import { dizin } from './sentetik.js'

let kapat = () => {}
afterEach(() => {
  kapat()
  localStorage.clear()
  duyusalModYenile()
})

async function basitCiz(oge) {
  const kap = document.createElement('div')
  document.body.append(kap)
  const kok = createRoot(kap)
  await act(async () => kok.render(<MemoryRouter>{oge}</MemoryRouter>))
  kapat = () => {
    act(() => kok.unmount())
    kap.remove()
  }
  return kap
}

describe('duyusal mod', () => {
  it('açıkken ?g=harita olsa da harita yok, liste var; görünüm seçici yerine not ve kapatma düğmesi', async () => {
    localStorage.setItem(DUYUSAL_ANAHTAR, '1')
    duyusalModYenile()
    const s = await sayfaCiz(dizin(), '/?g=harita&f=sessiz')
    kapat = s.kapat
    expect(s.kap.querySelector('.harita-kapsayici')).toBeNull()
    expect(s.kap.querySelector('.gorunum-secici')).toBeNull()
    expect(s.kap.querySelector('.sonuc-listesi')).not.toBeNull()
    expect(s.kap.textContent).toContain(METIN.duyusal.haritaGizli)
    expect(s.kap.querySelectorAll('.sonuc-listesi a[href^="/mekan/"]').length).toBeGreaterThan(0)
  })

  it('"Duyusal modu kapat" görünüm seçiciyi geri getirir', async () => {
    localStorage.setItem(DUYUSAL_ANAHTAR, '1')
    duyusalModYenile()
    const s = await sayfaCiz(dizin(), '/')
    kapat = s.kapat
    const dugme = [...s.kap.querySelectorAll('button')].find((b) => b.textContent === METIN.duyusal.kapat)
    await act(async () => dugme.click())
    expect(s.kap.querySelector('.gorunum-secici')).not.toBeNull()
    expect(localStorage.getItem(DUYUSAL_ANAHTAR)).toBeNull()
  })

  it('üst menüdeki anahtar aria-pressed ile durumunu bildirir ve <html> özniteliğini değiştirir', async () => {
    const kap = await basitCiz(<Header />)
    const anahtar = kap.querySelector('.duyusal-dugmesi')
    expect(anahtar.getAttribute('aria-pressed')).toBe('false')
    await act(async () => anahtar.click())
    expect(anahtar.getAttribute('aria-pressed')).toBe('true')
    expect(document.documentElement.dataset.duyusal).toBe('acik')
    expect(localStorage.getItem(DUYUSAL_ANAHTAR)).toBe('1')
  })

  it('gizlilik sayfasında tercih notu birebir yer alır', async () => {
    const kap = await basitCiz(<GizlilikSayfasi />)
    expect(kap.textContent).toContain('Duyusal mod tercihi yalnızca cihazınızda saklanır, sunucuya gönderilmez.')
  })
})
