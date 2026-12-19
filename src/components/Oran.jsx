import { METIN } from '../sabitler.js'

/** "2 / 3 ihtiyaç karşılanıyor" (yalnızca gösterim; durum eslesme.js'ten). ozet: ihtiyacOzeti() çıktısı. */
export default function Oran({ ozet }) {
  return (
    <span className="oran">
      <span aria-hidden="true">{METIN.liste.oran(ozet.dogrulanan, ozet.toplam)}</span>
      <span className="visually-hidden">{METIN.liste.oranSesli(ozet.dogrulanan, ozet.toplam)}</span>
    </span>
  )
}
