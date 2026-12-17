import { useSyncExternalStore } from 'react'

// Duyusal mod (Aşama 2 kararı, dar kapsam): renkleri azaltır, hareketi kapatır, haritayı gizler
// (yalnızca liste). Tercih yalnızca bu cihazda, localStorage'da tutulur; sunucuya gönderilmez.
// localStorage kapalı olabilir (gizli pencere, site verisi engeli): her erişim try/catch içinde,
// o durumda tercih yalnızca bu sekme açıkken geçerli kalır.
export const DUYUSAL_ANAHTAR = 'sensorymap.duyusalMod'

let acik = oku()
const dinleyiciler = new Set()

function oku() {
  try {
    return globalThis.localStorage?.getItem(DUYUSAL_ANAHTAR) === '1'
  } catch {
    return false
  }
}

function yaz(deger) {
  try {
    if (deger) globalThis.localStorage?.setItem(DUYUSAL_ANAHTAR, '1')
    else globalThis.localStorage?.removeItem(DUYUSAL_ANAHTAR)
  } catch {
    // Saklanamadı: tercih bu sekmede yine uygulanır.
  }
}

// <html data-duyusal="acik">: token'lar (src/stil/tokenlar.css) renkleri ve hareketi buna göre ayarlar.
export function duyusalUygula(deger = acik) {
  if (typeof document === 'undefined') return
  if (deger) document.documentElement.dataset.duyusal = 'acik'
  else delete document.documentElement.dataset.duyusal
}

export function duyusalModAcikMi() {
  return acik
}

export function duyusalModAyarla(deger) {
  acik = Boolean(deger)
  yaz(acik)
  duyusalUygula(acik)
  for (const f of dinleyiciler) f()
}

// Testler için: depodan yeniden oku.
export function duyusalModYenile() {
  acik = oku()
  duyusalUygula(acik)
  for (const f of dinleyiciler) f()
}

function abone(f) {
  dinleyiciler.add(f)
  return () => dinleyiciler.delete(f)
}

export function useDuyusalMod() {
  const deger = useSyncExternalStore(abone, duyusalModAcikMi, duyusalModAcikMi)
  return [deger, duyusalModAyarla]
}
