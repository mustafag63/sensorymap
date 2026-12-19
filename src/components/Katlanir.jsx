import { useId, useState } from 'react'
import Ikon from './Ikon.jsx'

/**
 * Aç/kapa düğmesi ve altındaki bölüm (aria-expanded + aria-controls). Kapalıyken içerik gizlidir.
 * zorla: true olduğunda bölüm açılır (içindeki bir satır düzenleniyor); sonra kullanıcı kapatabilir.
 */
export default function Katlanir({ baslik, sinif = '', zorla = false, children }) {
  const id = useId()
  const [acik, setAcik] = useState(zorla)
  const [oncekiZorla, setOncekiZorla] = useState(zorla)
  if (zorla !== oncekiZorla) {
    setOncekiZorla(zorla)
    if (zorla) setAcik(true)
  }
  return (
    <div className={`katlanir ${sinif}`.trim()}>
      <button type="button" className="katlanir-dugme" aria-expanded={acik} aria-controls={id} onClick={() => setAcik(!acik)}>
        <Ikon ad="ok" boyut={20} />
        <span>{baslik}</span>
      </button>
      <div id={id} className="katlanir-icerik" hidden={!acik}>
        {children}
      </div>
    </div>
  )
}
