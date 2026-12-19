import { useTopluluk } from '../lib/toplulukBaglami.js'
import DurumRozeti from './DurumRozeti.jsx'

/**
 * Tek özellik satırı (mekân ve bina sayfalarının her yerinde aynı): etiket solda, değer ve güvenilirlik
 * sağda; kaynak, uyarı ve eylemler altta (children). ac: değer düzenlenebiliyorsa satırın anahtarı; değere
 * dokunmak seçenekleri açar (klavye ve ekran okuyucu için aynı iş "Düzenle" düğmesindedir).
 */
export default function OzellikSatiri({ etiket, deger, durum = 'veri_yok', uzun = false, ozellik, ac = null, children }) {
  const t = useTopluluk()
  const dokun = ac && t ? { className: 'kriter-sag dokunulur', onClick: () => t.acik !== ac && t.ac(ac) } : { className: 'kriter-sag' }
  return (
    <li className="kriter-satiri" data-ozellik={ozellik}>
      <div className={`kriter-ust${uzun ? ' uzun-deger' : ''}`}>
        <span className="kriter-etiket">{etiket}</span>
        <span {...dokun}>
          {deger && <span className="kriter-deger">{deger}</span>}
          <DurumRozeti durum={durum} />
        </span>
      </div>
      {children}
    </li>
  )
}
