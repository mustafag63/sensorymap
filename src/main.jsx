import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { duyusalUygula } from './lib/duyusalMod.js'

// Kayıtlı duyusal mod tercihi ilk çizimden önce uygulanır (renk/hareket sıçraması olmasın).
duyusalUygula()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
