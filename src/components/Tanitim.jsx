import { METIN } from '../sabitler.js'

/** Uzun tanıtım metni ("SensoryMap nedir?"); yalnızca Hakkında sayfasında gösterilir. */
export function TanitimMetni() {
  const T = METIN.tanitim
  return (
    <>
      <p>{T.metin}</p>
      <p className="tanitim-adimlar">{T.adimlar}</p>
    </>
  )
}
