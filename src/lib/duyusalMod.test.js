// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DUYUSAL_ANAHTAR, duyusalModAcikMi, duyusalModAyarla, duyusalModYenile } from './duyusalMod.js'

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
  duyusalModYenile()
})

describe('duyusal mod tercihi', () => {
  it('yalnızca localStorage\'a yazılır ve <html> özniteliğini ayarlar', () => {
    duyusalModAyarla(true)
    expect(localStorage.getItem(DUYUSAL_ANAHTAR)).toBe('1')
    expect(document.documentElement.dataset.duyusal).toBe('acik')
    duyusalModAyarla(false)
    expect(localStorage.getItem(DUYUSAL_ANAHTAR)).toBeNull()
    expect(document.documentElement.dataset.duyusal).toBeUndefined()
  })

  it('kayıtlı tercih yeniden okunur', () => {
    localStorage.setItem(DUYUSAL_ANAHTAR, '1')
    duyusalModYenile()
    expect(duyusalModAcikMi()).toBe(true)
  })

  it('localStorage hata verirse çökmez; tercih bu sekmede yine uygulanır', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('engelli')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('engelli')
    })
    expect(() => duyusalModYenile()).not.toThrow()
    expect(duyusalModAcikMi()).toBe(false)
    expect(() => duyusalModAyarla(true)).not.toThrow()
    expect(duyusalModAcikMi()).toBe(true)
    expect(document.documentElement.dataset.duyusal).toBe('acik')
  })

  it('ağ isteği yapmaz', () => {
    const fetchCasusu = vi.spyOn(globalThis, 'fetch').mockImplementation(() => Promise.reject(new Error('yok')))
    duyusalModAyarla(true)
    duyusalModAyarla(false)
    expect(fetchCasusu).not.toHaveBeenCalled()
  })
})
