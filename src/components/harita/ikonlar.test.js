// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { binaIkonu, mekanIkonu } from './ikonlar.js'

const kok = (ikon) => {
  const d = document.createElement('div')
  d.innerHTML = ikon.options.html
  return d
}

describe('harita işaretçileri (B-09)', () => {
  it('mekân işaretçisinde ad kalıcı yazılmaz ama erişilebilir adın parçasıdır', () => {
    const d = kok(mekanIkonu({ ad: 'Okuma salonu' }, 'eksik'))
    expect(d.querySelector('.isaret-mekan').classList.contains('etiket-acik')).toBe(false)
    expect(d.querySelector('.isaret-ad').textContent).toBe('Okuma salonu')
    expect(d.querySelector('svg').getAttribute('aria-hidden')).toBe('true')
    expect(d.textContent).toContain('Okuma salonu, Bilgi eksik')
  })
  it('kartı açık mekânın adı görünür (dokununca)', () => {
    const d = kok(mekanIkonu({ ad: 'Okuma salonu' }, null, true))
    expect(d.querySelector('.isaret-mekan').classList.contains('etiket-acik')).toBe(true)
  })
  it('mekânsız binada "0 mekân" değil "yalnızca girişler"; parçalar ayraçlı', () => {
    const d = kok(binaIkonu({ ad: 'Kampüs dış alanı' }, 0, null))
    expect(d.textContent).toBe('Kampüs dış alanı, yalnızca girişler')
  })
})
