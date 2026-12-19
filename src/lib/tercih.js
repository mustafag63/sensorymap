import { useSyncExternalStore } from 'react'

// Kişinin ihtiyaçları ve "ne yapacaksın" seçimi: yalnızca bu cihazda (localStorage). Sunucuya gönderilmez;
// adres çubuğuna da yazılmaz, çünkü adres her yenilemede barındırma sunucusuna gider.
// localStorage kapalı olabilir: her erişim try/catch içinde, o durumda seçim bu sekme açıkken geçerli.
export const TERCIH_ANAHTARI = 'sensorymap.tercih'

const dinleyiciler = new Set()
// tercih: null = hiç seçilmedi (karşılama görünür). Yalnızca bu sekmede: gecildi ("Şimdilik geç") ve
// secimAcik ("Değiştir" açık; mekâna gidip dönünce sayfa aynı kalsın).
let durum = { tercih: oku(), gecildi: false, secimAcik: false }

function oku() {
  try {
    const t = JSON.parse(globalThis.localStorage?.getItem(TERCIH_ANAHTARI) ?? 'null')
    if (!t || !Array.isArray(t.ihtiyaclar)) return null
    return { amac: typeof t.amac === 'string' ? t.amac : null, ihtiyaclar: t.ihtiyaclar.filter((x) => typeof x === 'string') }
  } catch {
    return null
  }
}

function ayarla(yeni) {
  durum = yeni
  for (const f of dinleyiciler) f()
}

export const tercihOku = () => durum

export function tercihKaydet({ amac = null, ihtiyaclar = [] }) {
  const tercih = { amac, ihtiyaclar }
  try {
    globalThis.localStorage?.setItem(TERCIH_ANAHTARI, JSON.stringify(tercih))
  } catch {
    // Saklanamadı: seçim bu sekmede yine uygulanır.
  }
  ayarla({ ...durum, tercih, gecildi: false })
}

/** "Tercihlerimi bu cihazdan sil": karşılama yeniden görünür. */
export function tercihSil() {
  try {
    globalThis.localStorage?.removeItem(TERCIH_ANAHTARI)
  } catch {
    // depolama kapalı: silinecek kayıt da yok
  }
  ayarla({ tercih: null, gecildi: false, secimAcik: false })
}

/** "Şimdilik geç" (true) ya da karşılamayı yeniden açma (false). */
export const karsilamayiGec = (gecildi = true) => ayarla({ ...durum, gecildi })

/** "Değiştir" / "Tamam" */
export const secimiAc = (secimAcik) => ayarla({ ...durum, secimAcik })

/** Testler için: depodan yeniden oku. */
export const tercihYenile = () => ayarla({ tercih: oku(), gecildi: false, secimAcik: false })

function abone(f) {
  dinleyiciler.add(f)
  return () => dinleyiciler.delete(f)
}

export const useTercih = () => useSyncExternalStore(abone, tercihOku, tercihOku)
