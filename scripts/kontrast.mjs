// Token renklerinin kontrastını denetler (açık ve koyu tema): metin ≥ 6,9:1, kontrol kenarı ≥ 3:1.
// Kaynak: src/stil/tokenlar.css. Çalıştırma: npm run kontrast
import { readFileSync } from 'node:fs'

const css = readFileSync(new URL('../src/stil/tokenlar.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
const oku = (blok) => Object.fromEntries([...blok.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})\b/gi)].map((m) => [m[1], m[2]]))
const koyuBas = css.indexOf('@media (prefers-color-scheme: dark)')
const acik = oku(css.slice(0, koyuBas))
const koyu = { ...acik, ...oku(css.slice(koyuBas, css.indexOf('@media (prefers-contrast', koyuBas))) }

const parlaklik = (h) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const oran = (a, b) => {
  const [x, y] = [parlaklik(a), parlaklik(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

const METIN = [
  ['metin', 'zemin'], ['metin', 'yuzey'], ['ikincil', 'zemin'], ['ikincil', 'yuzey'],
  ['vurgu', 'zemin'], ['vurgu', 'yuzey'], ['vurgu-ustu', 'vurgu'], ['vurgu-ustu', 'vurgu-koyu'], ['metin', 'vurgu-zemin'],
  ['uygun-metin', 'uygun-zemin'], ['eksik-metin', 'eksik-zemin'], ['degil-metin', 'degil-zemin'],
  ['dogrulandi', 'yuzey'], ['dogrulanmadi', 'yuzey'], ['bilgi-yok', 'yuzey'], ['bilgi-yok', 'zemin'],
  ['uyari-metin', 'uyari-zemin'], ['hata', 'yuzey'], ['hata', 'hata-zemin'],
]
const KENAR = [['kenar', 'yuzey'], ['kenar', 'zemin'], ['uyari-kenar', 'uyari-zemin'], ['vurgu', 'vurgu-zemin']]

let hata = 0
for (const [tema, t] of [['açık', acik], ['koyu', koyu]]) {
  for (const [ciftler, sinir] of [[METIN, 6.9], [KENAR, 3]]) {
    for (const [on, arka] of ciftler) {
      const o = oran(t[on], t[arka])
      if (!(o >= sinir)) hata += 1
      console.log(`${o >= sinir ? '✓' : '✗'} ${tema}  ${on} / ${arka}  ${o.toFixed(2)} (≥ ${sinir})`)
    }
  }
}
if (hata) {
  console.log(`\n${hata} çift sınırın altında.`)
  process.exit(1)
}
console.log('\nKontrast denetimi tamam.')
