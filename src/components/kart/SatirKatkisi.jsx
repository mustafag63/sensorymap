import { useEffect, useRef } from 'react'
import { secenegi, secilebilirler } from '../../lib/aralik.js'
import { duzenlenebilirMi, oncekiDogrulanmis, satirAnahtari, soruTuru, tartismaliMi } from '../../lib/topluluk.js'
import { gorunenDeger } from '../../lib/gorunenDeger.js'
import { useTopluluk } from '../../lib/toplulukBaglami.js'
import { useVeri } from '../../lib/veriBaglami.js'
import { METIN, kisaTarih } from '../../sabitler.js'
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

/** Evet / Hayır. secili: true | false | null (daha önceki cevabım; değiştirilebilir). konu: ekran okuyucu için. */
export function EvetHayir({ soru, konu, secili = null, cevapla }) {
  return (
    <div className="evet-hayir" role="group" aria-label={`${soru} ${konu}`}>
      <span>{soru}</span>
      <span className="secenekler">
        {[true, false].map((c) => (
          <button key={String(c)} type="button" className="secenek" aria-pressed={secili === c} onClick={() => secili !== c && cevapla(c)}>
            {c ? T.evet : T.hayir}
          </button>
        ))}
      </span>
    </div>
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
 * Bir bilgi satırının altındaki her şey: kaynak (children), "Düzenle", önceki doğrulanmış bilgi,
 * tartışma notu, "Bu bilgi doğru mu?" ve mesaj. Katkı kapalıysa yalnızca kaynak çizilir.
 */
export default function SatirKatkisi({ yer, nesne_turu, nesne_id, kriter, children }) {
  const { dizin } = useVeri()
  const t = useTopluluk()
  if (!t || !dizin.toplulukAcik) return children
  const alan = dizin.alan(nesne_turu, nesne_id, kriter.anahtar)
  const satir = satirAnahtari(yer, nesne_turu, nesne_id, kriter.anahtar)
  const hedef = { nesne_turu, nesne_id, alan_adi: kriter.anahtar, surum: alan?.surum ?? 0 }
  const duzenlenir = duzenlenebilirMi(kriter, nesne_turu, nesne_id, dizin)
  const acik = duzenlenir && t.acik === satir
  const soru = soruTuru(kriter, alan, dizin)
  const oy = dizin.oylar(nesne_turu, nesne_id, kriter.anahtar)
  const onceki = oncekiDogrulanmis(alan)
  const tartismali = tartismaliMi(alan, dizin)
  const konu = `${kriter.etiket}: ${gorunenDeger(dizin.tanim, kriter.anahtar, alan?.deger)}`
  const ters = soru === 'yanlis_mi' // "yanlış mı?" sorusunda Evet = itiraz

  return (
    <>
      <div className="kriter-alt">
        <div>{!tartismali && children}</div>
        {duzenlenir && !acik && <Duzenle kriter={kriter} satir={satir} />}
      </div>
      {onceki && <p className="kriter-kaynak onceki-bilgi">{T.onceki(gorunenDeger(dizin.tanim, kriter.anahtar, onceki), kisaTarih(alan.onceki_tarih))}</p>}
      {tartismali && <p className="kriter-uyari tartismali">{T.tartismali}</p>}
      {acik ? (
        <SecenekSecimi kriter={kriter} hedef={hedef} deger={alan?.deger ?? null} satir={satir} />
      ) : (
        soru &&
        (oy.kendi ? (
          <p className="kriter-not">{T.kendin}</p>
        ) : (
          <EvetHayir
            soru={ters ? T.yanlisMi : T.dogruMu}
            konu={konu}
            secili={oy.benim == null ? null : ters ? !oy.benim : oy.benim}
            cevapla={(c) => {
              const evet = ters ? !c : c
              t.oyla(satir, hedef, evet, { secimAc: !evet && duzenlenir })
            }}
          />
        ))
      )}
      <KatkiMesaji satir={satir} />
    </>
  )
}
