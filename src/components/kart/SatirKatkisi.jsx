import { useEffect, useRef } from 'react'
import { secenegi, secilebilirler } from '../../lib/aralik.js'
import { duzenlenebilirMi, satirAnahtari } from '../../lib/topluluk.js'
import { gorunenDeger } from '../../lib/gorunenDeger.js'
import { useTopluluk } from '../../lib/toplulukBaglami.js'
import { useVeri } from '../../lib/veriBaglami.js'
import { METIN } from '../../sabitler.js'
import Ikon from '../Ikon.jsx'

const T = METIN.topluluk

/** Katkının sonucu ve (5 sn) "Geri al". Ekran okuyucuya sayfanın tek canlı bölgesi duyurur. */
export function KatkiMesaji({ satir }) {
  const { bildirim, geriAl } = useTopluluk()
  if (bildirim?.satir !== satir) return null
  return (
    <p className={`katki-mesaji ${bildirim.hata ? 'hata-mesaji' : 'basari-mesaji'}`}>
      <span>{bildirim.metin}</span>
      {bildirim.geriAl != null && (
        <button type="button" className="dugme dugme-ikincil dugme-kucuk geri-al" onClick={() => geriAl(satir, bildirim.geriAl)}>
          {T.geriAl}
        </button>
      )}
    </p>
  )
}

/** Satırın seçim kontrolü: her seçenek bir düğme, tek dokunuş kaydeder. Esc ya da "Vazgeç" kapatır. */
export function SecenekSecimi({ kriter, hedef, deger, satir }) {
  const { sec, kapat } = useTopluluk()
  const { tanim } = useVeri().dizin
  const ilk = useRef(null)
  const simdiki = secenegi(kriter, deger) // ekibin kesin sayısı, içinde bulunduğu aralıkta seçili görünür
  useEffect(() => {
    ilk.current?.focus()
  }, [])
  return (
    <div className="secenek-secimi" role="group" aria-label={T.sec(kriter.etiket)} onKeyDown={(e) => e.key === 'Escape' && kapat()}>
      <span className="secenekler">
        {secilebilirler(kriter).map((s, i) => (
          <button
            key={s}
            ref={i === 0 ? ilk : null}
            type="button"
            className="secenek"
            aria-pressed={s === simdiki}
            onClick={() => sec(satir, hedef, s, s === simdiki)}
          >
            {gorunenDeger(tanim, kriter.anahtar, s)}
          </button>
        ))}
      </span>
      <button type="button" className="metin-dugmesi vazgec" onClick={kapat}>
        {T.vazgec}
      </button>
    </div>
  )
}

function Duzenle({ kriter, satir }) {
  const { ac, odak, odaklandi } = useTopluluk()
  const ref = useRef(null)
  useEffect(() => {
    if (odak !== satir) return
    ref.current?.focus()
    odaklandi()
  })
  return (
    <button ref={ref} type="button" className="metin-dugmesi duzenle" aria-expanded={false} onClick={() => ac(satir)}>
      <Ikon ad="kalem" />
      <span>
        {T.duzenle}
        <span className="visually-hidden">: {kriter.etiket}</span>
      </span>
    </button>
  )
}

/**
 * Bir bilgi satırının altındaki her şey: kaynak (children), "Düzenle", seçim ve mesaj. Doğrulama sorusu
 * yok: seçilen değer hemen kesin bilgi olur. Katkı kapalıysa yalnızca kaynak çizilir.
 */
export default function SatirKatkisi({ yer, nesne_turu, nesne_id, kriter, children }) {
  const { dizin } = useVeri()
  const t = useTopluluk()
  if (!t || !dizin.toplulukAcik) return children
  const alan = dizin.alan(nesne_turu, nesne_id, kriter.anahtar)
  const satir = satirAnahtari(yer, nesne_turu, nesne_id, kriter.anahtar)
  const hedef = { nesne_turu, nesne_id, alan_adi: kriter.anahtar, surum: alan?.surum ?? 0 }
  const duzenlenir = duzenlenebilirMi(kriter)
  const acik = duzenlenir && t.acik === satir
  return (
    <>
      <div className="kriter-alt">
        <div>{children}</div>
        {duzenlenir && !acik && <Duzenle kriter={kriter} satir={satir} />}
      </div>
      {acik && <SecenekSecimi kriter={kriter} hedef={hedef} deger={alan?.deger ?? null} satir={satir} />}
      <KatkiMesaji satir={satir} />
    </>
  )
}
