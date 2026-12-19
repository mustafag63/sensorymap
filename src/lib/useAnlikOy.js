import { METIN } from '../sabitler.js'
import { anlikOyYamasi } from './topluluk.js'
import { useTopluluk } from './toplulukBaglami.js'
import { anlikOyVer } from './veri.js'

const A = METIN.topluluk.suAn

/** Anlık oy gönderen işlev: "Şu an nasıl?" düğmeleri ve ses ölçümündeki "Oyuma ekle" kullanır. */
export function useAnlikOy(mekanId) {
  const { calistir } = useTopluluk()
  return (tur, deger, kaynak = 'elle', satir = 'suan') =>
    calistir(satir, {
      yama: anlikOyYamasi(mekanId, tur, deger),
      gonder: () => anlikOyVer({ mekan_id: mekanId, tur, deger, kaynak }),
      metin: A.kaydedildi(A.turler[tur].degerler[deger]),
    })
}
