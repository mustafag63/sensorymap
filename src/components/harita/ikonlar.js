// Leaflet divIcon üreticileri. İşaretçiler her zaman metin içerir; sonuç
// renk dışında şekil (✓ daire, ? kesikli daire, ✕ kare), kenar biçimi ve gizli metinle belirtilir (SPEC §5.1).
import L from 'leaflet'
import { METIN, SONUC_GRUPLARI } from '../../sabitler.js'

const kac = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

// Ikon.jsx'teki çizgi ikonlarının aynısı (Leaflet HTML metni istediği için burada düz SVG).
const cizgi = (ic) =>
  `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ic}</svg>`
export const KAPI_SVG = cizgi('<path d="M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17M3 21h18"/><circle cx="14.5" cy="12" r="1"/>')
export const BASAMAKSIZ_SVG = cizgi('<path d="M3 19h18V8zM3 19l18-11"/>')
export const MEKAN_SVG = cizgi('<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>')

// Ekran okuyucu için parçalar arasında gizli ayraç: "Ana Bina, 3 mekân" ("Ana Bina3 mekân" değil).
const AYRAC = '<span class="visually-hidden">, </span>'

function sonucParcalari(sonuc) {
  if (!sonuc) return { sinif: '', sekil: '', metin: '' }
  const { sekil, ikon: isaret } = SONUC_GRUPLARI[sonuc]
  return { sinif: ` sonuc-${sonuc}`, sekil: `<span class="plaka-sekil plaka-sekil-${sekil}" aria-hidden="true">${isaret}</span>`, metin: `<span class="visually-hidden">, ${kac(SONUC_GRUPLARI[sonuc].kisa)}</span>` }
}

function ikon(html) {
  return L.divIcon({ className: 'isaret-kok', iconSize: null, html })
}

export function binaIkonu(bina, mekanSayisi, sonuc) {
  const s = sonucParcalari(sonuc)
  return ikon(
    `<span class="isaret isaret-bina${s.sinif}" data-bina="${Number(bina.id)}">${s.sekil}<span class="isaret-ad">${kac(bina.ad)}</span>${AYRAC}` +
      `<span class="isaret-rozet">${kac(METIN.harita.mekanSayisi(mekanSayisi))}</span>${s.metin}</span>`,
  )
}

// Yakın zoom'da mekân adları kalıcı yazılmaz (üst üste biniyordu, B-09): işaretçi simgedir; ad üzerine
// gelince, odakta ve kartı açık mekânda (dokununca) görünür. Erişilebilir ad her zaman tam addır.
export function mekanIkonu(mekan, sonuc, secili = false) {
  const s = sonucParcalari(sonuc)
  return ikon(
    `<span class="isaret isaret-mekan${s.sinif}${secili ? ' etiket-acik' : ''}" data-mekan="${Number(mekan.id)}">${s.sekil}${MEKAN_SVG}<span class="isaret-ad">${kac(mekan.ad)}</span>${s.metin}</span>`,
  )
}

// onerilen: binanın önerilen girişi (girisSirasi.js) → kalın kenar + "Önerilen" yazısı.
export function girisIkonu(giris, basamaksiz, onerilen = false) {
  const yazilar = [onerilen && METIN.harita.onerilen, basamaksiz && METIN.harita.basamaksiz].filter(Boolean)
  const etiket = yazilar.length ? `<span class="isaret-ad">${kac(yazilar.join(' · '))}</span>` : ''
  return ikon(
    `<span class="isaret isaret-giris${basamaksiz ? ' basamaksiz' : ''}${onerilen ? ' onerilen' : ''}">${basamaksiz ? BASAMAKSIZ_SVG : KAPI_SVG}${etiket}` +
      `${etiket ? AYRAC : ''}<span class="visually-hidden">${kac(METIN.harita.giris)}: ${kac(giris.ad)}</span></span>`,
  )
}
