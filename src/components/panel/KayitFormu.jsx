import { useEffect, useId, useState } from 'react'
import { MEKAN_TURLERI } from '../../data/kriterler.js'
import { bagliAktif, degisenAnahtarlar, doluluk, kayitSatirlari, kriterleriKopyala, tumunuDogrula } from '../../lib/panelKriter.js'
import { alanKaydet, kayitKaydet, kayitSil } from '../../lib/veri.js'
import { useVeri } from '../../lib/veriBaglami.js'
import { METIN } from '../../sabitler.js'
import KonumSecici from './KonumSecici.jsx'
import KriterDuzenleyici from './KriterDuzenleyici.jsx'

const NESNE = { girisler: 'giris', mekanlar: 'mekan' }
const GRUPLAR = ['fiziksel', 'duyusal']
const P = METIN.panel

const isoSaat = (yerel) => (yerel ? new Date(yerel).toISOString() : null)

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

// Temel olmayan kriterler katlanmış "Ayrıntılar (N)" altında; zorla: true iken açılır.
function AyrintiBolumu({ sayi, zorla, children }) {
  const [acik, setAcik] = useState(false)
  return (
    <details className="ayrinti-bolumu" open={acik || zorla} onToggle={(e) => setAcik(e.currentTarget.open)}>
      <summary>{P.ayrintilar(sayi)}</summary>
      {children}
    </details>
  )
}

// Başka mekânın kayıtlı kriterlerini forma doldurur (kaydetmez; bkz. kriterleriKopyala).
function KriterKopyalama({ mevcutId, kopyala }) {
  const { dizin } = useVeri()
  const kimlik = useId()
  const [kaynakId, setKaynakId] = useState('')
  const adaylar = dizin.mekanlar.filter((m) => m.id !== mevcutId)
  if (adaylar.length === 0) return null
  return (
    <details className="kriter-kopyalama">
      <summary>{P.kopyalaBaslik}</summary>
      <p id={`${kimlik}-ipucu`} className="ipucu">
        {P.kopyalaIpucu}
      </p>
      <div className="kopyalama-satiri">
        <div className="form-alani">
          <label htmlFor={`${kimlik}-kaynak`}>{P.kopyalaKaynak}</label>
          <select id={`${kimlik}-kaynak`} value={kaynakId} onChange={(e) => setKaynakId(e.target.value)} aria-describedby={`${kimlik}-ipucu`}>
            <option value="">{METIN.panel.secin}</option>
            {adaylar.map((m) => (
              <option key={m.id} value={m.id}>
                {`${m.ad} (${dizin.bina(m.bina_id)?.ad ?? ''}) – ${P.doluluk(doluluk(dizin.tanim, 'mekan', kayitSatirlari(dizin, 'mekan', m.id)))}`}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          className="dugme dugme-ikincil"
          disabled={!kaynakId}
          onClick={() => kopyala(kayitSatirlari(dizin, 'mekan', Number(kaynakId)))}
        >
          {P.kopyala}
        </button>
      </div>
    </details>
  )
}

/** Bina, giriş ya da mekân ekleme/düzenleme. `mevcut` yoksa yeni kayıt; varsayilanBina yeni giriş/mekânda önceden seçili bina. */
function KayitFormu({ tablo, mevcut, kaydedildi, varsayilanBina, kirliBildir }) {
  const { dizin, yenile } = useVeri()
  const { tanim } = dizin
  const kimlik = useId()
  const nesne = NESNE[tablo]
  const [baslangicKayit] = useState(() => ({
    ad: mevcut?.ad ?? '',
    bina_id: mevcut?.bina_id ?? varsayilanBina ?? '',
    tur: mevcut?.tur ?? MEKAN_TURLERI[0].deger,
    kat: mevcut?.kat ?? 0,
    notlar: mevcut?.notlar ?? '',
    foto_url: mevcut?.foto_url ?? '',
    enlem: mevcut?.enlem ?? null,
    boylam: mevcut?.boylam ?? null,
  }))
  const [kayit, setKayit] = useState(baslangicKayit)
  const [baslangic] = useState(() => (nesne ? kayitSatirlari(dizin, nesne, mevcut?.id) : {}))
  const [kriterler, setKriterler] = useState(baslangic)
  const [hata, setHata] = useState(null)
  const [kriterMesaji, setKriterMesaji] = useState('')
  const [kaydediliyor, setKaydediliyor] = useState(false)
  const turKayitta = !mevcut || !tanim.kriterBul('mekan_turu')
  const alan = (ad) => (e) => setKayit({ ...kayit, [ad]: e.target.value })
  const seciliBina = nesne ? dizin.bina(Number(kayit.bina_id)) : null

  const degisenKriterler = degisenAnahtarlar(baslangic, kriterler)
  const degisenKayitAlanlari = Object.keys(kayit).filter((a) => String(kayit[a] ?? '') !== String(baslangicKayit[a] ?? ''))
  const degisiklikSayisi = degisenKriterler.length + degisenKayitAlanlari.length
  const kirli = degisiklikSayisi > 0 && !kaydediliyor
  useEffect(() => {
    kirliBildir?.(kirli)
  }, [kirli, kirliBildir])
  useEffect(() => () => kirliBildir?.(false), [kirliBildir])

  const kriterDegistir = (anahtar) => (s) => setKriterler((onceki) => ({ ...onceki, [anahtar]: s }))
  const duzenleyici = (k) => (
    <KriterDuzenleyici
      key={k.anahtar}
      kriter={k}
      satir={kriterler[k.anahtar]}
      degistir={kriterDegistir(k.anahtar)}
      kayitliDurum={mevcut ? (dizin.alan(nesne, mevcut.id, k.anahtar)?.durum ?? 'veri_yok') : 'veri_yok'}
      degisti={degisenKriterler.includes(k.anahtar)}
      aktif={bagliAktif(k, kriterler)}
    />
  )
  const dogrula = () => {
    const yeni = tumunuDogrula(tanim, nesne, kriterler)
    setKriterMesaji(P.tumunuDogrulandi(degisenAnahtarlar(kriterler, yeni).length))
    setKriterler(yeni)
  }

  const kaydet = async (e) => {
    e.preventDefault()
    if (!kayit.ad.trim()) return setHata(METIN.panel.adGerekli)
    if (kayit.enlem == null || kayit.boylam == null) return setHata(METIN.panel.konumGerekli)
    if (nesne && !kayit.bina_id) return setHata(METIN.panel.binaGerekli)

    const degisenler = degisenKriterler.map(tanim.kriterBul).filter(Boolean)
    const gecersiz = degisenler.find((k) => {
      const d = kriterler[k.anahtar].deger.trim()
      return d !== '' && !tanim.gecerliDeger(nesne, k.anahtar, d)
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
            <option value="">{METIN.panel.secin}</option>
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
          {/* Kayıtlı mekânın türü aşağıda, diğer kriterler gibi düzenlenir (mekan_turu). */}
          {turKayitta && <div className="form-alani">
            <label htmlFor={`${kimlik}-tur`}>{METIN.panel.tur}</label>
            <select id={`${kimlik}-tur`} value={kayit.tur} onChange={alan('tur')}>
              {(tanim.kriterBul('mekan_turu')?.secenekler ?? MEKAN_TURLERI).map((t) => (
                <option key={t.deger} value={t.deger}>
                  {t.etiket}
                </option>
              ))}
            </select>
          </div>}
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
          <legend>{P.kriterler}</legend>
          <p className="kriter-sayaci">{P.kriterDolulugu(doluluk(tanim, nesne, kriterler))}</p>
          <div className="dugme-grubu">
            <button type="button" className="dugme dugme-ikincil dugme-kucuk" onClick={dogrula} aria-describedby={`${kimlik}-dogrula-ipucu`}>
              {P.tumunuDogrula}
            </button>
          </div>
          <p id={`${kimlik}-dogrula-ipucu`} className="ipucu">
            {P.tumunuDogrulaIpucu} {P.temizleIpucu}
          </p>
          {tablo === 'mekanlar' && (
            <KriterKopyalama
              mevcutId={mevcut?.id}
              kopyala={(kaynak) => {
                const { satirlar, kopyalanan, atlanan } = kriterleriKopyala(tanim, nesne, kriterler, kaynak)
                setKriterler(satirlar)
                setKriterMesaji(
                  kopyalanan.length === 0
                    ? P.kopyalanacakYok
                    : P.kopyalandi(kopyalanan.length, atlanan.map((x) => tanim.kriterBulTum(x).etiket).join(', ')),
                )
              }}
            />
          )}
          <p className="basari-mesaji kriter-mesaji" role="status">
            {kriterMesaji}
          </p>
          {GRUPLAR.map((grup) => {
            const liste = tanim.nesneKriterleri(nesne, grup).filter((k) => k.anahtar !== 'mekan_turu' || !turKayitta)
            if (liste.length === 0) return null
            const grupDegisen = liste.filter((k) => degisenKriterler.includes(k.anahtar)).length
            return (
              <details key={grup} className="kriter-grubu" open>
                <summary>
                  <span className="kriter-grubu-adi">{P.kriterGruplari[grup]}</span>{' '}
                  <span className="kriter-grubu-sayaci">{P.doluluk(doluluk(tanim, nesne, kriterler, grup))}</span>
                  {grupDegisen > 0 && (
                    <span className="kaydedilmedi-isareti">
                      <span aria-hidden="true">● </span>
                      {P.grupDegisiklik(grupDegisen)}
                    </span>
                  )}
                </summary>
                {liste.filter((k) => k.temel).map(duzenleyici)}
                {liste.some((k) => !k.temel) && (
                  <AyrintiBolumu
                    sayi={liste.filter((k) => !k.temel).length}
                    // Kaydedilmemiş değişiklik içeren ayrıntılar kendiliğinden açılır.
                    zorla={liste.some((k) => !k.temel && degisenKriterler.includes(k.anahtar))}
                  >
                    {liste.filter((k) => !k.temel).map(duzenleyici)}
                  </AyrintiBolumu>
                )}
              </details>
            )
          })}
        </fieldset>
      )}

      <div className="kaydet-cubugu">
        {hata && (
          <p className="hata-mesaji" role="alert">
            {hata}
          </p>
        )}
        <div className="kaydet-cubugu-ic">
          <span className={degisiklikSayisi > 0 ? 'kaydedilmedi-isareti' : 'ikincil'}>
            {degisiklikSayisi > 0 && <span aria-hidden="true">● </span>}
            {P.degisiklikSayisi(degisiklikSayisi)}
          </span>
          <button type="submit" className="dugme" disabled={kaydediliyor}>
            {P.kaydet}
          </button>
        </div>
      </div>
    </form>
  )
}

/**
 * Form + (mevcut kayıtta) binanın alt kayıtları ve silme.
 * ac(secim): başka bir kaydı aç ('girisler:5', 'yeni:mekanlar:3' …). silindi(): kayıt silindi.
 */
export default function KayitDuzenleme({ tablo, mevcut, kaydedildi, silindi, ac, varsayilanBina, kirliBildir }) {
  return (
    <>
      <KayitFormu tablo={tablo} mevcut={mevcut} kaydedildi={kaydedildi} varsayilanBina={varsayilanBina} kirliBildir={kirliBildir} />
      {mevcut && tablo === 'binalar' && <BinaninKayitlari bina={mevcut} ac={ac} />}
      {mevcut && (
        <div className="silme-bolumu">
          <SilmeKutusu tablo={tablo} mevcut={mevcut} silindi={silindi} />
        </div>
      )}
    </>
  )
}
