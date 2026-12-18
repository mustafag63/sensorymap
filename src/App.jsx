import { Suspense, lazy } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router'
import VeriSaglayici from './components/VeriSaglayici.jsx'
import Duzen from './components/Duzen.jsx'
import HaritaSayfasi from './pages/HaritaSayfasi.jsx'
import BulunamadiSayfasi from './pages/BulunamadiSayfasi.jsx'
import MekanKarti from './components/kart/MekanKarti.jsx'
import BinaPaneli from './components/BinaPaneli.jsx'
import HakkindaSayfasi from './pages/HakkindaSayfasi.jsx'
import GizlilikSayfasi from './pages/GizlilikSayfasi.jsx'
import { METIN } from './sabitler.js'

// Ekip paneli (ve haritası, konum seçicisi) ayrı parça: ziyaretçi sayfaları onu indirmez (B-13).
const PanelSayfasi = lazy(() => import('./pages/PanelSayfasi.jsx'))

export default function App() {
  return (
    <BrowserRouter>
      <VeriSaglayici>
        <Routes>
          <Route element={<Duzen />}>
            <Route path="/" element={<HaritaSayfasi />}>
              <Route path="mekan/:id" element={<MekanKarti />} />
              <Route path="bina/:id" element={<BinaPaneli />} />
            </Route>
            <Route path="hakkinda" element={<HakkindaSayfasi />} />
            <Route path="gizlilik" element={<GizlilikSayfasi />} />
            <Route
              path="panel"
              element={
                <Suspense fallback={<p className="durum-mesaji">{METIN.yukleniyor}</p>}>
                  <PanelSayfasi />
                </Suspense>
              }
            />
            <Route path="*" element={<BulunamadiSayfasi />} />
          </Route>
        </Routes>
      </VeriSaglayici>
    </BrowserRouter>
  )
}
