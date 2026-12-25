import { useId } from 'react'
import { OLCUM_CIHAZLARI, sinirDisi } from '../../data/kriterler.js'
import { useVeri } from '../../lib/veriBaglami.js'
import { aralikMi } from '../../lib/aralik.js'
import { bosSatir, satiriTemizle } from '../../lib/panelKriter.js'
import Ikon from '../Ikon.jsx'
import { METIN } from '../../sabitler.js'
import DurumRozeti from '../DurumRozeti.jsx'

const P = METIN.panel
const bosMu = (s) => Object.keys(bosSatir()).every((a) => !s[a])

/**
 * Bir kriter satırı: değer + "Yerinde doğrulandı" (+ gürültüde ölçüm zamanı ve cihazı).
 * kayitliDurum: veritabanındaki durum (rozet). degisti: kaydedilmemiş değişiklik var mı.
 * aktif: false → bağlı alanın üst alanı "var" değil; girdiler pasif, "Temizle" kayıtlı değer için açık kalır.
 */
export default function KriterDuzenleyici({ kriter, satir, degistir, kayitliDurum = 'veri_yok', degisti = false, aktif = true }) {
  const kimlik = useId()
  const { kriterBulTum, degerMetni } = useVeri().dizin.tanim
  const guncelle = (ek) => degistir({ ...satir, ...ek })
  const bos = satir.deger === ''
  const sinir = kriter.tip === 'sayi' && !bos ? sinirDisi(kriter, satir.deger) : null
  const etiketEk = <span className="visually-hidden"> ({kriter.etiket})</span>

  const aciklamalar = [kriter.aciklama && `${kimlik}-kural`, sinir && `${kimlik}-sinir`, !aktif && `${kimlik}-pasif`]
    .filter(Boolean)
    .join(' ')
  const ortak = { id: kimlik, disabled: !aktif, 'aria-describedby': aciklamalar || undefined }

  let girdi
  if (kriter.tip === 'secim') {
    girdi = (
      <select {...ortak} value={satir.deger} onChange={(e) => guncelle({ deger: e.target.value })}>
        <option value="">{P.veriYokSecenek}</option>
        {kriter.secenekler.map((s) => (
          <option key={s.deger} value={s.deger}>
            {s.etiket}
          </option>
        ))}
      </select>
    )
  } else if (kriter.tip === 'sayi') {
    girdi = (
      <span className="birimli-girdi">
        <input
          {...ortak}
          type="number"
          inputMode="decimal"
          min="0"
          max="999"
          step="0.01"
          value={aralikMi(satir.deger) ? '' : satir.deger}
          onChange={(e) => guncelle({ deger: e.target.value })}
        />
        <span className="birim" aria-hidden="true">
          {kriter.birim}
        </span>
      </span>
    )
  } else {
    girdi = <input {...ortak} type="text" maxLength={200} value={satir.deger} onChange={(e) => guncelle({ deger: e.target.value })} />
  }

  const ust = kriter.bagli && kriterBulTum(kriter.bagli.alan)

  return (
    <div className={`kriter-duzenleyici${degisti ? ' kriter-degisti' : ''}${aktif ? '' : ' kriter-pasif'}`}>
      <div className="kriter-baslik-satiri">
        <label htmlFor={kimlik} className="kriter-etiket">
          {kriter.etiket}
          {kriter.birim ? ` (${kriter.birim})` : ''}
        </label>
        <span className="kriter-durumlari">
          <span className="visually-hidden">{P.kayitliDurum} </span>
          <DurumRozeti durum={kayitliDurum} panel />
          {degisti && (
            <span className="kaydedilmedi-isareti">
              <span aria-hidden="true">● </span>
              {P.kaydedilmedi}
            </span>
          )}
        </span>
      </div>

      <div className="kriter-girdi-satiri">
        {girdi}
        <label className="onay-kutusu">
          <input type="checkbox" checked={satir.yerinde} disabled={bos || !aktif} onChange={(e) => guncelle({ yerinde: e.target.checked })} />
          {P.yerinde}
          {etiketEk}
        </label>
        <button
          type="button"
          className="dugme dugme-ikincil dugme-kucuk"
          aria-label={P.temizleEtiket(kriter.etiket)}
          disabled={bosMu(satir)}
          onClick={() => degistir(satiriTemizle())}
        >
          {P.temizle}
        </button>
      </div>

      {kriter.aciklama && (
        <p id={`${kimlik}-kural`} className="ipucu kriter-ipucu">
          {kriter.aciklama}
        </p>
      )}
      {kriter.tip === 'sayi' && aralikMi(satir.deger) && <p className="ipucu">{P.kayitliAralik(degerMetni(kriter.anahtar, satir.deger))}</p>}
      {sinir && (
        <p id={`${kimlik}-sinir`} className="kriter-uyari">
          <Ikon ad="uyari" />
          {P.sinirUyari(
            sinir.enAz != null
              ? METIN.kart.sinirAz(degerMetni(kriter.anahtar, String(sinir.enAz)))
              : METIN.kart.sinirFazla(degerMetni(kriter.anahtar, String(sinir.enFazla))),
          )}
        </p>
      )}
      {!aktif && (
        <p id={`${kimlik}-pasif`} className="ipucu kriter-pasif-notu">
          {P.bagliPasif(ust?.etiket ?? kriter.bagli.alan, degerMetni(kriter.bagli.alan, kriter.bagli.degerler[0]))}
          {!bos && ` ${P.bagliKayitli}`}
        </p>
      )}

      {kriter.olcum && (
        <div className="olcum-alanlari">
          <div className="form-alani">
            <label htmlFor={`${kimlik}-olcum`}>
              {P.olcumZamani}
              {etiketEk}
            </label>
            <input
              id={`${kimlik}-olcum`}
              type="datetime-local"
              value={satir.olcum_zamani}
              disabled={bos}
              onChange={(e) => guncelle({ olcum_zamani: e.target.value })}
            />
          </div>
          <div className="form-alani">
            <label htmlFor={`${kimlik}-cihaz`}>
              {P.olcumCihazi}
              {etiketEk}
            </label>
            <select id={`${kimlik}-cihaz`} value={satir.olcum_cihazi} disabled={bos} onChange={(e) => guncelle({ olcum_cihazi: e.target.value })}>
              <option value="">{P.cihazBilinmiyor}</option>
              {OLCUM_CIHAZLARI.map((c) => (
                <option key={c.deger} value={c.deger}>
                  {c.etiket}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
    </div>
  )
}
