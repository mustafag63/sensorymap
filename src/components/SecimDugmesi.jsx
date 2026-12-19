import Ikon from './Ikon.jsx'

// Aç/kapa seçim düğmesi (aria-pressed). Seçili = dolu zemin ve ikonun yerinde ✓; genişlik değişmez
// (2026-12-19 görsel dil kararı; ✓ burada "seçildi" demek, uygunluk demek değil).
export default function SecimDugmesi({ id, secili, ikon, onClick, children }) {
  return (
    <button type="button" id={id} className="ihtiyac" aria-pressed={secili} onClick={onClick}>
      <Ikon ad={secili ? 'onay' : ikon} />
      <span className="ihtiyac-etiket">{children}</span>
    </button>
  )
}
