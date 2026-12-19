import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { alanDuzenle, duzenlemeGeriAl, oyVer } from '../../lib/veri.js'
import { duzenlemeYamasi, oyYamasi } from '../../lib/topluluk.js'
import { ToplulukBaglami } from '../../lib/toplulukBaglami.js'
import { useVeri } from '../../lib/veriBaglami.js'
import { METIN } from '../../sabitler.js'

const T = METIN.topluluk
const GERI_AL_MS = 5000
const YENILEME_ARASI_MS = 10000

/**
 * Sayfadaki bütün katkıların ortak durumu: hangi satırın seçimi açık, son mesaj ve "Geri al", klavye
 * odağı, tek canlı bölge (aria-live). Satırlar yer değiştirse de (ör. önerilen giriş değişince)
 * mesaj ve odak doğru satırda kalır. satir: satirAnahtari() sonucu.
 */
export default function ToplulukSaglayici({ mekanId = null, ilkSatir = null, children }) {
  const { katki, yenile } = useVeri()
  const [acik, setAcik] = useState(ilkSatir)
  const [bildirim, setBildirim] = useState(null) // { satir, metin, hata, geriAl }
  const [odak, setOdak] = useState(null) // "Düzenle" düğmesi odaklanacak satır
  const [katkiYapildi, setKatkiYapildi] = useState(false)
  const suruyor = useRef(new Set())

  // "Geri al" 5 saniye görünür; klavyeyle üzerindeyken kaybolmaz.
  const geriAlNo = bildirim?.geriAl
  useEffect(() => {
    if (geriAlNo == null) return undefined
    const t = setInterval(() => {
      if (document.activeElement?.closest('.geri-al')) return
      setBildirim((b) => (b?.geriAl === geriAlNo ? { ...b, geriAl: null } : b))
    }, GERI_AL_MS)
    return () => clearInterval(t)
  }, [geriAlNo])

  // Sekmeye dönünce başkalarının katkıları görünsün.
  useEffect(() => {
    const son = { an: Date.now() }
    const don = () => {
      if (document.visibilityState !== 'visible' || Date.now() - son.an < YENILEME_ARASI_MS) return
      son.an = Date.now()
      yenile()
    }
    document.addEventListener('visibilitychange', don)
    return () => document.removeEventListener('visibilitychange', don)
  }, [yenile])

  /** Ortak akış: iyimser güncelle, gönder, mesaj ver; hata olursa veri geri döner. Başarıda sonucu, hatada null döner. */
  const calistir = useCallback(
    async (satir, { yama, gonder, metin }) => {
      if (suruyor.current.has(satir)) return null
      suruyor.current.add(satir)
      setBildirim(null)
      const tusluyken = document.activeElement
      try {
        const sonuc = (await katki({ yama, gonder })) ?? {}
        setKatkiYapildi(true)
        setBildirim({ satir, metin: typeof metin === 'function' ? metin(sonuc) : metin, geriAl: sonuc.degisti ? sonuc.id : null })
        // Cevap düğmesi doğrulanınca kalkarsa odak satırın "Düzenle" düğmesine geçer.
        // Satırın kendisi de kalktıysa (bekleyenler listesi) sayfa başlığına; sayfa kaymaz.
        const bosta = () => tusluyken && !tusluyken.isConnected && document.activeElement === document.body
        requestAnimationFrame(() => {
          if (!bosta()) return
          setOdak(satir)
          requestAnimationFrame(() => bosta() && document.querySelector('h1')?.focus({ preventScroll: true }))
        })
        return sonuc
      } catch (e) {
        setBildirim({ satir, metin: e.message || METIN.hatalar.bilinmeyen, hata: true })
        return null
      } finally {
        suruyor.current.delete(satir)
      }
    },
    [katki],
  )

  const deger = useMemo(
    () => ({
      mekanId, acik, bildirim, odak, katkiYapildi, calistir,
      /** mesajKalsin: cevabın mesajı, doğrusunu seçmek için açılan seçimle birlikte görünür kalır. */
      ac: (satir, mesajKalsin = false) => {
        if (!mesajKalsin) setBildirim(null)
        setAcik(satir)
      },
      kapat: () => {
        setOdak(acik)
        setAcik(null)
      },
      odaklandi: () => setOdak(null),
      /** hedef: { nesne_turu, nesne_id, alan_adi, surum } */
      sec: (satir, hedef, yeniDeger, ayni) => {
        setOdak(satir)
        setAcik(null)
        if (ayni) return setBildirim({ satir, metin: T.ayniDeger })
        return calistir(satir, { yama: duzenlemeYamasi(hedef, yeniDeger), gonder: () => alanDuzenle({ ...hedef, deger: yeniDeger }), metin: T.kaydedildi })
      },
      geriAl: (satir, id) => {
        setOdak(satir)
        return calistir(satir, { gonder: () => duzenlemeGeriAl(id), metin: T.geriAlindi })
      },
      oyla: async (satir, hedef, evet, { secimAc = false, metin = T.oyKaydedildi } = {}) => {
        const sonuc = await calistir(satir, {
          yama: oyYamasi(hedef, evet),
          gonder: () => oyVer({ ...hedef, evet, mekan_id: mekanId }),
          metin: secimAc ? T.dogrusunuSec : metin,
        })
        if (sonuc && secimAc) setAcik(satir)
      },
    }),
    [mekanId, acik, bildirim, odak, katkiYapildi, calistir],
  )

  return (
    <ToplulukBaglami.Provider value={deger}>
      {children}
      <p className="visually-hidden" aria-live="polite" data-canli>
        {bildirim?.metin}
      </p>
    </ToplulukBaglami.Provider>
  )
}
