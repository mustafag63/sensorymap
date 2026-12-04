import { useMemo } from 'react'
import { useVeri } from './veriBaglami.js'
import { degerSayaci } from './tanimKorumasi.js'

/** Koruma denetimleri için bağlam: tüm tanımlar (arşiv dahil) ve kayıt sayacı. */
export function useTanimBaglami() {
  const { dizin } = useVeri()
  return useMemo(
    () => ({
      kriterler: dizin.tanim.tumKriterler,
      filtreler: dizin.tanim.tumFiltreler,
      degerSayisi: degerSayaci(dizin.alanlar, dizin.bekleyenBildirimler),
      doluSayisi: degerSayaci(dizin.alanlar),
    }),
    [dizin],
  )
}

