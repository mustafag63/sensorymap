import { describe, expect, it } from 'vitest'
import { binaGecisi, biliyorumGecisi, geriGidilebilir, kartGecisi } from './kartGecisi.js'

const yer = (pathname, search = '', state = null) => ({ pathname, search, state })

describe('kart geçişi ve geri tuşu', () => {
  it('listeden açılış: yeni geçmiş kaydı, listeden işaretli, arama korunur', () => {
    expect(kartGecisi(7, yer('/', '?f=sessiz'))).toEqual({ to: '/mekan/7?f=sessiz', replace: false, state: { listeden: true, search: '?f=sessiz' } })
  })

  it('kart açıkken başka mekân: kartın yerini alır, listeden bilgisi korunur', () => {
    expect(kartGecisi(8, yer('/mekan/7', '?f=sessiz', { listeden: true, search: '?f=sessiz' }))).toMatchObject({ replace: true, state: { listeden: true } })
    expect(kartGecisi(8, yer('/mekan/7', '', null))).toMatchObject({ replace: true, state: { listeden: false } })
  })

  it('kapanış: listeden açıldıysa ve arama/ihtiyaç değişmediyse geri; değilse değil', () => {
    expect(geriGidilebilir(yer('/mekan/7', '?f=sessiz', { listeden: true, search: '?f=sessiz' }))).toBe(true)
    expect(geriGidilebilir(yer('/mekan/7', '?f=sessiz,rampa', { listeden: true, search: '?f=sessiz' }))).toBe(false)
    expect(geriGidilebilir(yer('/mekan/7', '', null))).toBe(false) // doğrudan bağlantıyla açıldı
  })
})

describe('biliyorumGecisi', () => {
  it('bildir parametresini ekler; kapanınca geri gidilebilir', () => {
    const g = biliyorumGecisi(4, 'sessiz', { pathname: '/', search: '?f=sessiz,basamaksiz' })
    expect(g.to).toBe('/mekan/4?f=sessiz,basamaksiz&bildir=sessiz')
    expect(geriGidilebilir({ state: g.state, search: '?f=sessiz,basamaksiz&bildir=sessiz' })).toBe(true)
  })
})

describe('binaGecisi', () => {
  it('listeden yeni kayıt; kart açıkken yer değiştirir', () => {
    expect(binaGecisi(2, yer('/', '?f=sessiz'))).toEqual({ to: '/bina/2?f=sessiz', replace: false, state: { listeden: true, search: '?f=sessiz' } })
    const g = binaGecisi(2, yer('/mekan/1', '', { listeden: true, search: '' }))
    expect(g.replace).toBe(true)
    expect(g.state.listeden).toBe(true)
  })
})
