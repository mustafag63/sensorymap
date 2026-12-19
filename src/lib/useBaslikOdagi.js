import { useEffect, useRef } from 'react'

/** Sayfa açılınca (veri geldiğinde) odak başlığa gelir; ekran okuyucu yeni sayfayı adıyla duyurur. */
export function useBaslikOdagi(anahtar, hazir) {
  const ref = useRef(null)
  useEffect(() => {
    ref.current?.focus({ preventScroll: true })
  }, [anahtar, hazir])
  return ref
}
