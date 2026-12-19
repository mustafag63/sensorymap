import { useMemo } from 'react'
import { useSearchParams } from 'react-router'
import { amacBul } from './amaclar.js'
import { useTercih } from './tercih.js'

/**
 * Geçerli ihtiyaçlar: paylaşılan bağlantıdaki ?f= varsa o, yoksa bu cihazda saklı seçim.
 * baglanti: ?f= saklı seçimden farklı; o zaman "ne yapacaksın" seçimi uygulanmaz (bağlantıda yazmaz).
 * Veri gelmeden filtre bilinmez; arşivlenmiş ya da bilinmeyen filtre yok sayılır.
 */
export function useIhtiyaclar(tanim) {
  const [params] = useSearchParams()
  const { tercih, gecildi, secimAcik } = useTercih()
  const f = params.get('f')
  return useMemo(() => {
    const coz = (p) => (tanim ? tanim.filtreleriCoz(p) : [])
    const kendi = coz(tercih?.ihtiyaclar.join(','))
    const gelen = coz(f)
    const baglanti = gelen.length > 0 && gelen.join(',') !== kendi.join(',')
    return { filtreler: baglanti ? gelen : kendi, amac: baglanti ? null : (amacBul(tercih?.amac)?.anahtar ?? null), baglanti, tercih, gecildi, secimAcik }
  }, [tanim, f, tercih, gecildi, secimAcik])
}
