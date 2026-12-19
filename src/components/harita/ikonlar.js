// Leaflet divIcon üreticileri. İşaretçiler her zaman metin içerir; sonuç
// renk dışında şekil (✓ daire, ? kesikli daire, ✗ kare), kenar biçimi ve gizli metinle belirtilir (SPEC §5.1).
import L from 'leaflet'
import { METIN, SONUC_GRUPLARI } from '../../sabitler.js'

const kac = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

export const KAPI_SVG =
  '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path fill="currentColor" d="M6 2h11a1 1 0 0 1 1 1v17h2v2H4v-2h1V3a1 1 0 0 1 1-1Zm1 2v16h9V4H7Zm6 7a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4Z"/></svg>'
export const BASAMAKSIZ_SVG =
  '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path fill="currentColor" d="M2 20h20v2H2v-2Zm2-2L20 8v10H4Zm12-4.4L10.6 17H16v-3.4Z"/></svg>'

export const MEKAN_SVG =
  '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12 2a7 7 0 0 1 7 7c0 5-7 13-7 13S5 14 5 9a7 7 0 0 1 7-7Zm0 4.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z"/></svg>'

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
