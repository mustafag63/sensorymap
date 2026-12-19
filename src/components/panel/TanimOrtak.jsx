// Kriterler ve Filtreler sekmelerinin ortak parçaları.
import { useVeri } from '../../lib/veriBaglami.js'
import Ikon from '../Ikon.jsx'
import { METIN } from '../../sabitler.js'

const T = METIN.panel.tanim

/** ↑ ↓ düğmeleri (uçta olan pasif). */
export function SiraDugmeleri({ etiket, ilk, son, tasi, pasif }) {
  return (
    <span className="sira-dugmeleri">
      <button type="button" className="dugme dugme-ikincil dugme-kucuk" aria-label={T.yukari(etiket)} disabled={pasif || ilk} onClick={() => tasi(-1)}>
        <span aria-hidden="true">↑</span>
      </button>
      <button type="button" className="dugme dugme-ikincil dugme-kucuk" aria-label={T.asagi(etiket)} disabled={pasif || son} onClick={() => tasi(1)}>
        <span aria-hidden="true">↓</span>
      </button>
    </span>
  )
}

/** Kilitli alanın altındaki neden (alan aria-describedby ile bağlanır). */
export function KilitNotu({ id, neden }) {
  if (!neden) return null
  return (
    <p id={id} className="kilit-notu">
      <Ikon ad="kilit" />
      <span className="visually-hidden">{T.kilitliNeden} </span>
      {neden}
    </p>
  )
}

/** Panel düzenleyicisi tanım tabloları yokken salt okunur çalışır. */
export function TablolarYokUyarisi() {
  const { dizin } = useVeri()
  if (dizin.tanimTablolari) return null
  return (
    <p className="uyari-kutusu" role="note">
      {T.tablolarYok}
    </p>
  )
}
