import { useSyncExternalStore } from 'react'

// Haritada liste ve harita yan yana yalnızca bu genişlikte (harita.css'teki sınırla aynı).
const SORGU = '(min-width: 1024px)'
const sorgu = () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(SORGU) : null)

function abone(f) {
  const m = sorgu()
  m?.addEventListener('change', f)
  return () => m?.removeEventListener('change', f)
}

export function useGenisEkran() {
  return useSyncExternalStore(abone, () => sorgu()?.matches ?? false, () => false)
}
