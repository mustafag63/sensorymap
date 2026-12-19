import { useParams } from 'react-router'
import { useVeri } from '../lib/veriBaglami.js'
import { useBaslikOdagi } from '../lib/useBaslikOdagi.js'
import { useSayfaBasligi } from '../lib/useSayfaBasligi.js'
import { METIN } from '../sabitler.js'
import DurumEkrani from '../components/DurumEkrani.jsx'
import GeriBaglantisi from '../components/GeriBaglantisi.jsx'
import Girisler from '../components/Girisler.jsx'
import IlkKatkiNotu from '../components/kart/IlkKatkiNotu.jsx'
import ToplulukSaglayici from '../components/kart/ToplulukSaglayici.jsx'
import SonucSatiri from '../components/SonucSatiri.jsx'

const B = METIN.bina

/** Bina sayfası (K-4, /bina/:id): önerilen giriş, diğer girişler ve binadaki mekânlar. */
export default function BinaSayfasi() {
  const { id } = useParams()
  const { dizin, yukleniyor, hata, yenile } = useVeri()
  const bina = dizin?.bina(Number(id))
  const baslik = dizin ? (bina?.ad ?? B.bulunamadi) : null
  const baslikRef = useBaslikOdagi(id, dizin != null)
  useSayfaBasligi(baslik)
  const mekanlar = bina ? [...dizin.mekanlari(bina.id)].sort((a, b) => a.kat - b.kat || a.ad.localeCompare(b.ad, 'tr')) : []

  return (
    <div className="detay-sayfasi bina-sayfasi">
      <GeriBaglantisi />
      {!dizin && <DurumEkrani yukleniyor={yukleniyor} hata={hata} yenile={yenile} />}
      {dizin && (
        <h1 ref={baslikRef} tabIndex={-1}>
          {baslik}
        </h1>
      )}
      {bina && (
        <ToplulukSaglayici key={bina.id}>
          <IlkKatkiNotu />
          <section className="detay-bolum" aria-labelledby="bina-girisler">
            <h2 id="bina-girisler">{METIN.mekan.giris}</h2>
            <Girisler binaId={bina.id} dizin={dizin} acik />
          </section>
          {mekanlar.length > 0 && (
            <section className="detay-bolum" aria-labelledby="bina-mekanlar">
              <h2 id="bina-mekanlar">{B.mekanlar(mekanlar.length)}</h2>
              <ul className="sonuc-ogeleri">
                {mekanlar.map((m) => (
                  <SonucSatiri key={m.id} mekan={m} dizin={dizin} />
                ))}
              </ul>
            </section>
          )}
        </ToplulukSaglayici>
      )}
    </div>
  )
}
