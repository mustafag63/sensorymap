import { Suspense, lazy } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router'
import VeriSaglayici from './components/VeriSaglayici.jsx'
import Duzen from './components/Duzen.jsx'
import KaydirmaYonetimi from './components/KaydirmaYonetimi.jsx'
import BulSayfasi from './pages/BulSayfasi.jsx'
import BulunamadiSayfasi from './pages/BulunamadiSayfasi.jsx'
import MekanSayfasi from './pages/MekanSayfasi.jsx'
import BinaSayfasi from './pages/BinaSayfasi.jsx'
import HakkindaSayfasi from './pages/HakkindaSayfasi.jsx'
import GizlilikSayfasi from './pages/GizlilikSayfasi.jsx'
import { METIN } from './sabitler.js'

// Ekip paneli (ve haritası, konum seçicisi) ayrı parça: ziyaretçi sayfaları onu indirmez (B-13).
const PanelSayfasi = lazy(() => import('./pages/PanelSayfasi.jsx'))

export default function App() {
  return (
    <BrowserRouter>
      <VeriSaglayici>
        <KaydirmaYonetimi />
        <Routes>
          <Route element={<Duzen />}>
            <Route path="/" element={<BulSayfasi />} />
            <Route path="mekan/:id" element={<MekanSayfasi />} />
            <Route path="bina/:id" element={<BinaSayfasi />} />
            <Route path="hakkinda" element={<HakkindaSayfasi />} />
            <Route path="gizlilik" element={<GizlilikSayfasi />} />
            <Route path="*" element={<BulunamadiSayfasi />} />
          </Route>
          <Route element={<Duzen panel />}>
            <Route
              path="panel"
              element={
                <Suspense fallback={<p className="durum-mesaji">{METIN.yukleniyor}</p>}>
                  <PanelSayfasi />
                </Suspense>
              }
            />
          </Route>
        </Routes>
      </VeriSaglayici>
    </BrowserRouter>
  )
}
