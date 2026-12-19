import { createContext, useContext } from 'react'

export const ToplulukBaglami = createContext(null)

/** Mekân ve bina sayfalarındaki katkı işlemleri (ToplulukSaglayici.jsx); başka sayfada null. */
export function useTopluluk() {
  return useContext(ToplulukBaglami)
}
