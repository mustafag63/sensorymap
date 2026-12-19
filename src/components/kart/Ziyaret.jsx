import { useEffect, useRef } from 'react'
import { oyVer } from '../../lib/veri.js'
import { gorunenDeger } from '../../lib/gorunenDeger.js'
import { oyYamasi, satirAnahtari, ziyaretCevabi, ziyaretCevabim, ziyaretSorulari } from '../../lib/topluluk.js'
import { useTopluluk } from '../../lib/toplulukBaglami.js'
import { useVeri } from '../../lib/veriBaglami.js'
import { METIN } from '../../sabitler.js'
import { EvetHayir, KatkiMesaji, SecenekSecimi } from './SatirKatkisi.jsx'

const Z = METIN.topluluk.ziyaret
const T = METIN.topluluk
const hedefi = ({ nesne_turu, nesne_id, alan_adi, surum }) => ({ nesne_turu, nesne_id, alan_adi, surum })

function Soru({ soru, mekan }) {
  const { dizin } = useVeri()
  const { acik, ac, calistir, odak, odaklandi } = useTopluluk()
  const satir = `ziyaret|${soru.anahtar}`
  // Seçim kapanınca odak aynı sorunun ilk düğmesine döner.
  const oge = useRef(null)
  useEffect(() => {
    if (!odak?.startsWith(satir)) return
    oge.current?.querySelector('button')?.focus()
    odaklandi()
  })
  const secilen = soru.satirlar.find((s) => acik === satirAnahtari(satir, s.nesne_turu, s.nesne_id, s.alan_adi))
  const etiket = soru.etiket + (soru.girisAdi ? ` (${soru.girisAdi})` : '')
  const metin = soru.deger == null ? etiket : `${etiket}: ${gorunenDeger(dizin.tanim, soru.anahtar, soru.deger)}`

  const cevapla = async (evet) => {
    const c = ziyaretCevabi(soru, evet)
    if (!c) return
    const { oylar, sec } = c
    if (oylar.length > 0) {
      const sonuc = await calistir(satir, {
        yama: (veri) => oylar.reduce((v, o) => oyYamasi(o.satir, o.evet)(v), veri),
        gonder: async () => {
          for (const o of oylar) if (o.satir.benim !== o.evet) await oyVer({ ...hedefi(o.satir), evet: o.evet, kaynak: 'ziyaret', mekan_id: mekan.id })
        },
        metin: sec ? T.dogrusunuSec : T.oyKaydedildi,
      })
      if (!sonuc) return
    }
    if (sec) ac(satirAnahtari(satir, sec.nesne_turu, sec.nesne_id, sec.alan_adi), oylar.length > 0)
  }

  return (
    <li className="ziyaret-satiri" ref={oge}>
      {secilen ? (
        <>
          <p>{T.sec(dizin.tanim.kriterBul(secilen.alan_adi).etiket + (soru.girisAdi ? ` (${soru.girisAdi})` : ''))}</p>
          <SecenekSecimi
            kriter={dizin.tanim.kriterBul(secilen.alan_adi)}
            hedef={hedefi(secilen)}
            deger={secilen.deger}
            satir={satirAnahtari(satir, secilen.nesne_turu, secilen.nesne_id, secilen.alan_adi)}
          />
        </>
      ) : (
        <EvetHayir soru={metin} konu="" secili={ziyaretCevabim(soru)} cevapla={cevapla} />
      )}
      <KatkiMesaji satir={satir} />
      {soru.satirlar.map((s) => (
        <KatkiMesaji key={s.alan_adi} satir={satirAnahtari(satir, s.nesne_turu, s.nesne_id, s.alan_adi)} />
      ))}
    </li>
  )
}

/** "Buraya gittin mi?": seçili ihtiyaçlar (yoksa temel bilgiler) için Evet / Hayır. Puan ve ortalama yok. */
export default function Ziyaret({ mekan, filtreler }) {
  const { dizin } = useVeri()
  if (!dizin.toplulukAcik) return null
  const sorular = ziyaretSorulari(mekan, filtreler, dizin)
  const kisi = dizin.geriBildirimSayisi(mekan.id)
  if (sorular.length === 0 && kisi === 0) return null
  const ihtiyacli = filtreler.length > 0
  return (
    <section className="detay-bolum ziyaret" aria-labelledby="ziyaret-baslik">
      <h2 id="ziyaret-baslik">{Z.baslik}</h2>
      {sorular.length > 0 && (
        <>
          <p>{ihtiyacli ? Z.ihtiyaclar : Z.temel}</p>
          <ul className="ziyaret-listesi">
            {sorular.map((s) => (
              <Soru key={s.anahtar} soru={s} mekan={mekan} />
            ))}
          </ul>
        </>
      )}
      {kisi > 0 && <p className="ipucu">{Z.kisi(kisi)}</p>}
    </section>
  )
}
