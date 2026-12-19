import DurumRozeti from './DurumRozeti.jsx'

/**
 * Tek özellik satırı (mekân ve bina sayfalarının her yerinde aynı): etiket solda, değer ve güvenilirlik
 * sağda; kaynak, uyarı ve eylemler altta (children).
 */
export default function OzellikSatiri({ etiket, deger, durum = 'veri_yok', uzun = false, ozellik, children }) {
  return (
    <li className="kriter-satiri" data-ozellik={ozellik}>
      <div className={`kriter-ust${uzun ? ' uzun-deger' : ''}`}>
        <span className="kriter-etiket">{etiket}</span>
        <span className="kriter-sag">
          {deger && <span className="kriter-deger">{deger}</span>}
          <DurumRozeti durum={durum} />
        </span>
      </div>
      {children}
    </li>
  )
}
