import { useEffect, useMemo, useState } from 'react'
import { oneriler } from '../lib/arama.js'
import { METIN } from '../sabitler.js'
import Ikon from './Ikon.jsx'

const A = METIN.arama
const LISTE_ID = 'arama-onerileri'
const secenekId = (o) => `oneri-${o.tur}-${o.id}`

/**
 * "Nereye gideceksin?" (ARIA 1.2 combobox, liste otomatik tamamlama): yazarken öneri listesi açılır.
 * ↑/↓ öneriler arasında gezer, Enter seçer, Esc listeyi kapatır; odak kutuda kalır, etkin öneri
 * aria-activedescendant ile bildirilir. Fare ve dokunma: öneriye tıklamak seçer.
 *  - Mekân seçilince mekanSec(id) (kart açılır; haritada o mekâna yakınlaşılır).
 *  - Bina seçilince binaSec(ad) (?q= binanın adı → liste o binanın mekânlarına daralır).
 * sayi: aramayla bulunan mekân sayısı (sorgu boşsa null); sonuç ve öneri sayısı canlı bölgede.
 */
export default function AramaKutusu({ deger, degistir, temizle, sayi, dizin, mekanSec, binaSec }) {
  const [acik, setAcik] = useState(false)
  const [aktif, setAktif] = useState(-1)
  const o = useMemo(() => (dizin ? oneriler(deger, dizin) : { mekanlar: [], binalar: [] }), [deger, dizin])
  const duz = [...o.mekanlar, ...o.binalar]
  const listeAcik = acik && duz.length > 0
  const aramaVar = deger.trim() !== ''
  const aktifId = listeAcik && aktif >= 0 && duz[aktif] ? secenekId(duz[aktif]) : undefined

  // Etkin öneri görünür kalsın (uzun listede klavyeyle gezinirken).
  useEffect(() => {
    if (aktifId) document.getElementById(aktifId)?.scrollIntoView({ block: 'nearest' })
  }, [aktifId])

  const kapat = () => {
    setAcik(false)
    setAktif(-1)
  }
  const sec = (oge) => {
    kapat()
    if (oge.tur === 'mekan') mekanSec(oge.id)
    else binaSec(oge.ad)
  }

  const tus = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (!listeAcik) {
        setAcik(true)
        setAktif(duz.length > 0 ? 0 : -1)
      } else setAktif((aktif + 1) % duz.length)
    } else if (e.key === 'ArrowUp' && listeAcik) {
      e.preventDefault()
      setAktif(aktif <= 0 ? duz.length - 1 : aktif - 1)
    } else if (e.key === 'Enter' && listeAcik && aktif >= 0) {
      e.preventDefault()
      sec(duz[aktif])
    } else if (e.key === 'Escape' && listeAcik) {
      // Yalnızca listeyi kapatır; açık kartı da kapatmasın (kart Esc'i belgede dinler).
      e.preventDefault()
      e.nativeEvent.stopPropagation()
      kapat()
    }
  }

  const secenek = (oge, i) => (
    <div
      key={secenekId(oge)}
      id={secenekId(oge)}
      role="option"
      aria-selected={i === aktif}
      className={`oneri${i === aktif ? ' oneri-aktif' : ''}`}
      // Odak kutuda kalsın: seçim tıklamayla (fare ya da dokunma) yapılır.
      onMouseDown={(e) => e.preventDefault()}
      onMouseMove={() => aktif !== i && setAktif(i)}
      onClick={() => sec(oge)}
    >
      <span className="oneri-ad">{oge.ad}</span>
      {oge.tur === 'mekan' && <span className="oneri-ek"> · {oge.bina}</span>}
      {oge.giris && <span className="oneri-ek"> · {oge.giris}</span>}
    </div>
  )

  const sonucMetni = !aramaVar ? '' : sayi > 0 ? A.bulundu(sayi) : A.bulunamadi

  return (
    <div className="arama-kutusu">
      <label htmlFor="arama-kutusu">{A.etiket}</label>
      <div className="arama-alani">
        <Ikon ad="buyutec" />
        <input
          id="arama-kutusu"
          type="search"
          role="combobox"
          value={deger}
          placeholder={A.ornek}
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={listeAcik}
          aria-controls={LISTE_ID}
          aria-activedescendant={aktifId}
          aria-describedby="arama-sonucu"
          onChange={(e) => {
            degistir(e.target.value)
            setAcik(true)
            setAktif(-1)
          }}
          onKeyDown={tus}
          onBlur={kapat}
        />
        <div id={LISTE_ID} role="listbox" aria-label={A.oneriler} className="oneri-listesi" hidden={!listeAcik}>
          {o.mekanlar.length > 0 && (
            <div role="group" aria-labelledby="oneri-grup-mekan">
              <div id="oneri-grup-mekan" role="presentation" className="oneri-grup">
                {A.grupMekan}
              </div>
              {o.mekanlar.map((m, i) => secenek(m, i))}
            </div>
          )}
          {o.binalar.length > 0 && (
            <div role="group" aria-labelledby="oneri-grup-bina">
              <div id="oneri-grup-bina" role="presentation" className="oneri-grup">
                {A.grupBina}
              </div>
              {o.binalar.map((b, i) => secenek(b, o.mekanlar.length + i))}
            </div>
          )}
        </div>
      </div>
      <div id="arama-sonucu" className="arama-sonucu" role="status">
        {sonucMetni && <p>{listeAcik ? `${sonucMetni}. ${A.oneriSayisi(duz.length)}` : sonucMetni}</p>}
      </div>
      {aramaVar && sayi === 0 && (
        <button type="button" className="dugme dugme-ikincil dugme-kucuk" onClick={temizle}>
          {A.temizle}
        </button>
      )}
    </div>
  )
}
