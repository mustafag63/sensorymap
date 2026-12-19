import { useEffect, useRef } from 'react'

/** Listede üzerine gelinen ya da odaklanan mekânın işaretçisini vurgular (ikonu yeniden çizmeden). */
export function useVurgu(vurgulu, ikon) {
  const ref = useRef(null)
  useEffect(() => {
    ref.current?.getElement()?.querySelector('.isaret')?.classList.toggle('vurgulu', !!vurgulu)
  }, [vurgulu, ikon])
  return ref
}
