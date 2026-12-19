// "Ne yapacaksın?" seçenekleri ve her birine uyan mekân türleri (mekan_turu kriterinin değerleri).
// Yalnızca sıralamada kullanılır; Uygun / Bilgi eksik / Uygun değil kararını etkilemez.
export const AMACLAR = [
  { anahtar: 'ders', ikon: 'kitap', turler: ['kutuphane', 'calisma_salonu'] },
  { anahtar: 'yemek', ikon: 'yemek', turler: ['yemekhane', 'kafe'] },
  { anahtar: 'kahve', ikon: 'fincan', turler: ['kafe'] },
  { anahtar: 'spor', ikon: 'agirlik', turler: ['spor'] },
  { anahtar: 'farketmez', ikon: 'nokta', turler: [] },
]

export const amacBul = (anahtar) => AMACLAR.find((a) => a.anahtar === anahtar) ?? null
