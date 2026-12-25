import { useEffect, useState } from 'react'

/** Şu anki zaman (ms); her `aralik` ms'de bir yenilenir, "5 dk önce" gibi metinler kendiliğinden ilerlesin. */
export function useSaat(aralik = 30000) {
  const [simdi, setSimdi] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setSimdi(Date.now()), aralik)
    return () => clearInterval(t)
  }, [aralik])
  return simdi
}
