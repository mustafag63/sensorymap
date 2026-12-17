import { describe, expect, it } from 'vitest'
import { eksikBilgiHedefi } from './bildirimHedefi.js'
import { dizin } from '../test/sentetik.js'

const d = dizin()
const filtre = (a) => d.tanim.filtreBul(a)

describe('eksikBilgiHedefi', () => {
  it('giriş filtresi: binanın ilk doğrulanmamış giriş alanı', () => {
    expect(eksikBilgiHedefi(filtre('basamaksiz'), d.mekan(1), d)).toEqual({ nesne_turu: 'giris', nesne_id: 11, alan: 'basamaksiz' })
  })

  it('mekân filtresi: mekânın ilk doğrulanmamış alanı', () => {
    expect(eksikBilgiHedefi(filtre('asansor'), d.mekan(2), d)).toEqual({ nesne_turu: 'mekan', nesne_id: 2, alan: 'asansor_var' })
  })

  it('ölçümlü filtre: yalnızca ekibin girdiği sayısal alan önerilmez, kategori önerilir', () => {
    const h = eksikBilgiHedefi(filtre('sessiz'), d.mekan(3), d)
    expect(h.alan).toBe('gurultu_yogun')
  })

  it('girişi olmayan binada null', () => {
    const bos = { ...d, girisleri: () => [] }
    expect(eksikBilgiHedefi(filtre('basamaksiz'), d.mekan(1), bos)).toBeNull()
  })
})
