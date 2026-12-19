import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { verileriGetir } from '../lib/veri.js'
import { dizinOlustur } from '../lib/dizin.js'
import { VeriBaglami } from '../lib/veriBaglami.js'

export default function VeriSaglayici({ children }) {
  const [veri, setVeri] = useState(null)
  const [hata, setHata] = useState(null)
  const sonVeri = useRef(null)
  const istekNo = useRef(0)

  const yaz = useCallback((v) => {
    sonVeri.current = v
    setVeri(v)
  }, [])

  // Üst üste binen isteklerde yalnızca sonuncunun cevabı yazılır.
  const yenile = useCallback(() => {
    const no = ++istekNo.current
    return verileriGetir().then(
      (v) => {
        if (no !== istekNo.current) return
        yaz(v)
        setHata(null)
      },
      (e) => {
        if (no === istekNo.current) setHata(e)
      },
    )
  }, [yaz])

  useEffect(() => {
    yenile()
    return () => {
      istekNo.current += 1
    }
  }, [yenile])

  /** Katkı: yama(veri) hemen görünür, gonder() sunucuya yazar, sonra veri yenilenir. Hata olursa eski hâline döner. */
  const katki = useCallback(
    async ({ yama, gonder }) => {
      const once = sonVeri.current
      istekNo.current += 1 // yoldaki eski yenileme iyimser değeri ezmesin
      if (yama && once?.topluluk) yaz(yama(once))
      try {
        const sonuc = await gonder()
        await yenile()
        return sonuc
      } catch (e) {
        yaz(once)
        yenile()
        throw e
      }
    },
    [yaz, yenile],
  )

  const deger = useMemo(
    () => ({ dizin: veri ? dizinOlustur(veri) : null, yukleniyor: !veri && !hata, hata, yenile, katki }),
    [veri, hata, yenile, katki],
  )
  return <VeriBaglami.Provider value={deger}>{children}</VeriBaglami.Provider>
}
