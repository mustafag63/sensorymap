// @vitest-environment jsdom
// Durum ekranları (B-11): yükleniyor iskeleti ve hata + "Tekrar dene".
import { act } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { METIN } from '../sabitler.js'
import { sayfaCiz } from './ciz.jsx'

let acik
afterEach(() => acik?.kapat())

describe('durum ekranları', () => {
  it('yüklenirken duyurulan metin ve yer tutan iskelet', async () => {
    acik = await sayfaCiz(null, '/', { yukleniyor: true })
    expect(acik.kap.querySelector('.iskelet-kap [role="status"]').textContent).toBe(METIN.yukleniyor)
    expect(acik.kap.querySelectorAll('.iskelet-oge')).toHaveLength(3)
    expect(acik.kap.querySelector('.iskelet').getAttribute('aria-hidden')).toBe('true')
  })

  it('hata: ne yapılacağı yazar; "Tekrar dene" yeniden yükler', async () => {
    const yenile = vi.fn(() => Promise.resolve())
    acik = await sayfaCiz(null, '/', { hata: new Error('ağ'), yenile })
    const kutu = acik.kap.querySelector('[role="alert"]')
    expect(kutu.textContent).toContain(METIN.veriHatasi)
    const dugme = kutu.querySelector('button')
    expect(dugme.textContent).toBe(METIN.tekrarDene)
    await act(async () => dugme.click())
    expect(yenile).toHaveBeenCalledTimes(1)
  })
})
