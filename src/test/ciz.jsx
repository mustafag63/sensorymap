// Bileşen testleri için yardımcı: sayfayı gerçek yönlendirici ve veri bağlamıyla jsdom'a çizer.
// Kullanan test dosyasının başında: // @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter, Route, Routes } from 'react-router'
import { VeriBaglami } from '../lib/veriBaglami.js'
import HaritaSayfasi from '../pages/HaritaSayfasi.jsx'
import MekanKarti from '../components/kart/MekanKarti.jsx'
import BinaPaneli from '../components/BinaPaneli.jsx'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

/** Ana sayfayı (liste + açık kart ya da bina paneli) `yol` adresinde çizer. Kök öğeyi ve kapatıcıyı döndürür. */
export async function sayfaCiz(dizin, yol, baglam = {}) {
  const kap = document.createElement('div')
  document.body.append(kap)
  const kok = createRoot(kap)
  await act(async () => {
    kok.render(
      <VeriBaglami.Provider value={{ dizin, yukleniyor: false, hata: null, yenile() {}, ...baglam }}>
        <MemoryRouter initialEntries={[yol]}>
          <Routes>
            <Route path="/" element={<HaritaSayfasi />}>
              <Route path="mekan/:id" element={<MekanKarti />} />
              <Route path="bina/:id" element={<BinaPaneli />} />
            </Route>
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
