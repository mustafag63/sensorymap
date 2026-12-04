import { useId, useState } from 'react'
import { MEKAN_TURLERI, gecerliDeger, nesneKriterleri } from '../../data/kriterler.js'
import { alanKaydet, kayitKaydet, kayitSil } from '../../lib/veri.js'
import { useVeri } from '../../lib/veriBaglami.js'
import { METIN } from '../../sabitler.js'
import KonumSecici from './KonumSecici.jsx'
import KriterDuzenleyici from './KriterDuzenleyici.jsx'

const NESNE = { girisler: 'giris', mekanlar: 'mekan' }

// ISO ↔ <input type="datetime-local"> (yerel saat)
function yerelSaat(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}
const isoSaat = (yerel) => (yerel ? new Date(yerel).toISOString() : null)

function baslangicKriterleri(nesne, mevcut, dizin) {
  if (!nesne) return {}
  return Object.fromEntries(
    nesneKriterleri(nesne).map((k) => {
      const a = mevcut ? dizin.alan(nesne, mevcut.id, k.anahtar) : null
      return [
        k.anahtar,
        { deger: a?.deger ?? '', yerinde: a?.durum === 'dogrulanmis', olcum_zamani: yerelSaat(a?.olcum_zamani), olcum_cihazi: a?.olcum_cihazi ?? '' },
      ]
    }),
  )
}

const konumVar = (x) => x && x.enlem != null && x.boylam != null

// Konum haritasında referans olarak gösterilecek diğer kayıtlar (kendisi hariç).
function referanslar(dizin, tablo, mevcutId, binaId) {
  const r = (t, x) => ({ anahtar: `${t}:${x.id}`, ad: `${METIN.panel.turEtiketi[t]}: ${x.ad}`, enlem: x.enlem, boylam: x.boylam })
  const kendisiDegil = (t) => (x) => !(t === tablo && x.id === mevcutId)
  if (tablo === 'binalar') {
    return [
      ...dizin.binalar.filter(kendisiDegil('binalar')).map((x) => r('binalar', x)),
      ...(mevcutId ? dizin.girisleri(mevcutId).map((x) => r('girisler', x)) : []),
      ...(mevcutId ? dizin.mekanlari(mevcutId).map((x) => r('mekanlar', x)) : []),
    ]
  }
  const bina = binaId ? dizin.bina(binaId) : null
  if (!bina) return []
  return [
    r('binalar', bina),
    ...dizin.girisleri(bina.id).filter(kendisiDegil('girisler')).map((x) => r('girisler', x)),
    ...dizin.mekanlari(bina.id).filter(kendisiDegil('mekanlar')).map((x) => r('mekanlar', x)),
  ]
}

function BinaninKayitlari({ bina, ac }) {
  const { dizin } = useVeri()
  const satir = (tablo, x) => (
    <li key={`${tablo}:${x.id}`}>
      <span className="ikincil">{METIN.panel.turEtiketi[tablo]}:</span> {x.ad}{' '}
      <button type="button" className="dugme dugme-ikincil dugme-kucuk" onClick={() => ac(`${tablo}:${x.id}`)}>
        {METIN.panel.duzenle}
      </button>
    </li>
  )
  const girisler = dizin.girisleri(bina.id)
  const mekanlar = dizin.mekanlari(bina.id)
  return (
    <section className="binanin-kayitlari" aria-labelledby={`bina-${bina.id}-kayitlari`}>
      <h3 id={`bina-${bina.id}-kayitlari`}>{METIN.panel.binaninKayitlari}</h3>
      {girisler.length + mekanlar.length === 0 ? (
        <p>{METIN.panel.kayitYok}</p>
      ) : (
        <ul className="panel-listesi">{[...girisler.map((x) => satir('girisler', x)), ...mekanlar.map((x) => satir('mekanlar', x))]}</ul>
      )}
      <div className="dugme-grubu">
        <button type="button" className="dugme dugme-ikincil dugme-kucuk" onClick={() => ac(`yeni:girisler:${bina.id}`)}>
          {METIN.panel.girisEkle}
        </button>
        <button type="button" className="dugme dugme-ikincil dugme-kucuk" onClick={() => ac(`yeni:mekanlar:${bina.id}`)}>
          {METIN.panel.mekanEkle}
        </button>
      </div>
    </section>
  )
}

// Silme iki adımlıdır: önce ne silineceği açıkça yazılır, sonra onay istenir.
function SilmeKutusu({ tablo, mevcut, silindi }) {
  const { dizin, yenile } = useVeri()
  const [acik, setAcik] = useState(false)
  const [hata, setHata] = useState(null)
  const [siliniyor, setSiliniyor] = useState(false)
  const uyari =
    tablo === 'binalar'
      ? METIN.panel.silBinaUyari(mevcut.ad, dizin.girisleri(mevcut.id).length, dizin.mekanlari(mevcut.id).length)
      : METIN.panel.silUyari(mevcut.ad)

  const sil = async () => {
    setSiliniyor(true)
    setHata(null)
    try {
      await kayitSil(tablo, mevcut.id)
      await yenile()
      silindi()
    } catch (err) {
      setHata(`${METIN.islemHatasi}: ${err.message}`)
      setSiliniyor(false)
    }
  }

  if (!acik) {
    return (
      <button type="button" className="dugme dugme-tehlike" onClick={() => setAcik(true)}>
        {METIN.panel.sil}
      </button>
    )
  }
  return (
    <div className="silme-onayi" role="alertdialog" aria-labelledby="silme-baslik" aria-describedby="silme-uyari">
      <p id="silme-baslik">
        <strong>{METIN.panel.silBaslik}</strong>
      </p>
      <p id="silme-uyari">
        {uyari} <strong>{METIN.panel.silGeriAlinamaz}</strong>
      </p>
      {hata && (
        <p className="hata-mesaji" role="alert">
          {hata}
        </p>
      )}
      <div className="dugme-grubu">
        <button type="button" className="dugme dugme-tehlike" onClick={sil} disabled={siliniyor}>
          {METIN.panel.silEvet}
        </button>
        <button type="button" className="dugme dugme-ikincil" onClick={() => setAcik(false)} disabled={siliniyor} autoFocus>
          {METIN.panel.vazgec}
        </button>
      </div>
    </div>
  )
}

/** Bina, giriş ya da mekân ekleme/düzenleme. `mevcut` yoksa yeni kayıt; varsayilanBina yeni giriş/mekânda önceden seçili bina. */
function KayitFormu({ tablo, mevcut, kaydedildi, varsayilanBina }) {
  const { dizin, yenile } = useVeri()
  const kimlik = useId()
  const nesne = NESNE[tablo]
  const [kayit, setKayit] = useState(() => ({
    ad: mevcut?.ad ?? '',
    bina_id: mevcut?.bina_id ?? varsayilanBina ?? '',
    tur: mevcut?.tur ?? MEKAN_TURLERI[0].deger,
    kat: mevcut?.kat ?? 0,
    notlar: mevcut?.notlar ?? '',
    foto_url: mevcut?.foto_url ?? '',
    enlem: mevcut?.enlem ?? null,
    boylam: mevcut?.boylam ?? null,
  }))
  const [baslangic] = useState(() => baslangicKriterleri(nesne, mevcut, dizin))
  const [kriterler, setKriterler] = useState(baslangic)
  const [hata, setHata] = useState(null)
  const [kaydediliyor, setKaydediliyor] = useState(false)
  const alan = (ad) => (e) => setKayit({ ...kayit, [ad]: e.target.value })
  const seciliBina = nesne ? dizin.bina(Number(kayit.bina_id)) : null

  const kaydet = async (e) => {
    e.preventDefault()
    if (!kayit.ad.trim()) return setHata(METIN.panel.adGerekli)
    if (kayit.enlem == null || kayit.boylam == null) return setHata(METIN.panel.konumGerekli)
    if (nesne && !kayit.bina_id) return setHata(METIN.panel.binaGerekli)

    const degisenler = nesne
      ? nesneKriterleri(nesne).filter((k) => JSON.stringify(kriterler[k.anahtar]) !== JSON.stringify(baslangic[k.anahtar]))
      : []
    const gecersiz = degisenler.find((k) => {
      const d = kriterler[k.anahtar].deger.trim()
      return d !== '' && !gecerliDeger(nesne, k.anahtar, d)
    })
    if (gecersiz) return setHata(`${METIN.hatalar.gecersizDeger} (${gecersiz.etiket})`)

    const ortak = { ad: kayit.ad.trim(), enlem: kayit.enlem, boylam: kayit.boylam, ...(mevcut ? { id: mevcut.id } : {}) }
    const veri = {
      binalar: { ...ortak, notlar: kayit.notlar.trim() || null },
      girisler: { ...ortak, bina_id: Number(kayit.bina_id) },
      mekanlar: {
        ...ortak,
        bina_id: Number(kayit.bina_id),
        tur: kayit.tur,
        kat: Number(kayit.kat),
        foto_url: kayit.foto_url.trim() || null,
      },
    }[tablo]

    setKaydediliyor(true)
    setHata(null)
    try {
      const kaydedilen = await kayitKaydet(tablo, veri)
      for (const k of degisenler) {
        const s = kriterler[k.anahtar]
        await alanKaydet({
          nesne_turu: nesne,
          nesne_id: kaydedilen.id,
          alan_adi: k.anahtar,
          deger: s.deger.trim(),
          yerinde: s.yerinde,
          olcum_zamani: k.olcum ? isoSaat(s.olcum_zamani) : null,
          olcum_cihazi: k.olcum ? s.olcum_cihazi || null : null,
        })
      }
      await yenile()
      kaydedildi(tablo, kaydedilen.id)
    } catch (err) {
      setHata(`${METIN.islemHatasi}: ${err.message}`)
      setKaydediliyor(false)
    }
  }

  return (
    <form className="kayit-formu" onSubmit={kaydet} noValidate>
      <div className="form-alani">
        <label htmlFor={`${kimlik}-ad`}>{METIN.panel.ad}</label>
        <input id={`${kimlik}-ad`} type="text" maxLength={120} value={kayit.ad} onChange={alan('ad')} required />
      </div>

      {nesne && (
        <div className="form-alani">
          <label htmlFor={`${kimlik}-bina`}>{METIN.panel.bina}</label>
          <select id={`${kimlik}-bina`} value={kayit.bina_id} onChange={alan('bina_id')} required>
            <option value="">{METIN.bildirim.secin}</option>
            {dizin.binalar.map((b) => (
              <option key={b.id} value={b.id}>
                {b.ad}
              </option>
            ))}
          </select>
        </div>
      )}

      {tablo === 'mekanlar' && (
        <>
          <div className="form-alani">
            <label htmlFor={`${kimlik}-tur`}>{METIN.panel.tur}</label>
            <select id={`${kimlik}-tur`} value={kayit.tur} onChange={alan('tur')}>
              {MEKAN_TURLERI.map((t) => (
                <option key={t.deger} value={t.deger}>
                  {t.etiket}
                </option>
              ))}
            </select>
          </div>
          <div className="form-alani">
            <label htmlFor={`${kimlik}-kat`}>{METIN.panel.kat}</label>
            <input id={`${kimlik}-kat`} type="number" min="-5" max="50" step="1" value={kayit.kat} onChange={alan('kat')} />
          </div>
          <div className="form-alani">
            <label htmlFor={`${kimlik}-foto`}>{METIN.panel.fotoUrl}</label>
            <input id={`${kimlik}-foto`} type="url" placeholder="https://" value={kayit.foto_url} onChange={alan('foto_url')} />
          </div>
        </>
      )}

      {tablo === 'binalar' && (
        <div className="form-alani">
          <label htmlFor={`${kimlik}-notlar`}>{METIN.panel.notlar}</label>
          <textarea id={`${kimlik}-notlar`} maxLength={1000} value={kayit.notlar} onChange={alan('notlar')} />
        </div>
      )}

      <KonumSecici
        enlem={kayit.enlem}
        boylam={kayit.boylam}
        sec={(enlem, boylam) => setKayit((k) => ({ ...k, enlem, boylam }))}
        digerleri={referanslar(dizin, tablo, mevcut?.id, Number(kayit.bina_id) || null)}
        merkez={konumVar(seciliBina) ? [seciliBina.enlem, seciliBina.boylam] : undefined}
      />

      {nesne && (
        <fieldset className="kriter-alanlari">
          <legend>{METIN.panel.kriterler}</legend>
          {nesneKriterleri(nesne).map((k) => (
            <KriterDuzenleyici
              key={k.anahtar}
              kriter={k}
              satir={kriterler[k.anahtar]}
              degistir={(s) => setKriterler((onceki) => ({ ...onceki, [k.anahtar]: s }))}
            />
          ))}
        </fieldset>
      )}

      {hata && (
        <p className="hata-mesaji" role="alert">
          {hata}
        </p>
      )}
      <div className="dugme-grubu form-sonu">
        <button type="submit" className="dugme" disabled={kaydediliyor}>
          {METIN.panel.kaydet}
        </button>
      </div>
    </form>
  )
}

/**
 * Form + (mevcut kayıtta) binanın alt kayıtları ve silme.
 * ac(secim): başka bir kaydı aç ('girisler:5', 'yeni:mekanlar:3' …). silindi(): kayıt silindi.
 */
export default function KayitDuzenleme({ tablo, mevcut, kaydedildi, silindi, ac, varsayilanBina }) {
  return (
    <>
      <KayitFormu tablo={tablo} mevcut={mevcut} kaydedildi={kaydedildi} varsayilanBina={varsayilanBina} />
      {mevcut && tablo === 'binalar' && <BinaninKayitlari bina={mevcut} ac={ac} />}
      {mevcut && (
        <div className="silme-bolumu">
          <SilmeKutusu tablo={tablo} mevcut={mevcut} silindi={silindi} />
        </div>
      )}
    </>
  )
}
