// Bileşen testleri için yardımcı: sayfayı gerçek yönlendirici ve veri bağlamıyla jsdom'a çizer.
// Kullanan test dosyasının başında: // @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter, Route, Routes } from 'react-router'
import { VeriBaglami } from '../lib/veriBaglami.js'
import BulSayfasi from '../pages/BulSayfasi.jsx'
import MekanSayfasi from '../pages/MekanSayfasi.jsx'
import BinaSayfasi from '../pages/BinaSayfasi.jsx'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

/** `yol` adresindeki sayfayı (ana ekran, mekân ya da bina) çizer. Kök öğeyi ve kapatıcıyı döndürür. */
export async function sayfaCiz(dizin, yol, baglam = {}) {
  const kap = document.createElement('div')
  document.body.append(kap)
  const kok = createRoot(kap)
  await act(async () => {
    kok.render(
      <VeriBaglami.Provider value={{ dizin, yukleniyor: false, hata: null, yenile() {}, katki: ({ gonder }) => gonder(), ...baglam }}>
        <MemoryRouter initialEntries={[yol]}>
          <Routes>
            <Route path="/" element={<BulSayfasi />} />
            <Route path="/mekan/:id" element={<MekanSayfasi />} />
            <Route path="/bina/:id" element={<BinaSayfasi />} />
          </Routes>
        </MemoryRouter>
      </VeriBaglami.Provider>,
    )
  })
  return {
    kap,
    kapat: () => {
      act(() => kok.unmount())
      kap.remove()
    },
  }
}
