// Token renklerinin kontrastını denetler: açık ve koyu tema, duyusal mod (ikisinde de), yüksek kontrast tercihi.
// Metin ≥ 4,5:1, kontrol kenarı ve odak halkası ≥ 3:1 (WCAG 1.4.3, 1.4.11). Kaynak: src/styles/tokens.css.
//   npm run kontrast             → bütün çiftleri yazar; sınırın altında çift varsa hata koduyla biter
//   ... kontrast.mjs --uyar      → build öncesi: yalnızca sorunları yazar, derlemeyi durdurmaz
import { readFileSync } from 'node:fs'

const UYAR = process.argv.includes('--uyar')
const css = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
// Seçici parçasından sonraki ilk token bloğu: { '--ad': 'değer' }
function blok(baslangic) {
  const i = css.indexOf(baslangic)
  if (i < 0) throw new Error(`tokens.css içinde bulunamadı: ${baslangic}`)
  const ic = css.slice(i + baslangic.length).match(/[^{}]*\{([^{}]*)\}/)[1]
  return Object.fromEntries([...ic.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]))
}
const acik = blok(':root')
const koyu = { ...acik, ...blok('@media (prefers-color-scheme: dark) {') }
const kontrastli = blok('@media (prefers-contrast: more) {')
const duyusal = blok(":root[data-duyusal='acik']".slice(0, -1))
const MODLAR = {
  açık: acik,
  koyu,
  'duyusal, açık': { ...acik, ...duyusal },
  'duyusal, koyu': { ...koyu, ...duyusal },
  'yüksek kontrast, açık': { ...acik, ...kontrastli },
  'yüksek kontrast, koyu': { ...koyu, ...kontrastli },
}

const renk = (t, ad) => {
  const d = t[ad]
  const ref = d?.match(/^var\(--([\w-]+)\)$/)
  if (ref) return renk(t, ref[1])
  if (!/^#[0-9a-f]{6}$/i.test(d ?? '')) throw new Error(`--${ad}: altı haneli renk bekleniyordu (${d})`)
  return d
}
const parlaklik = (h) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const oran = (a, b) => {
  const [x, y] = [parlaklik(a), parlaklik(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

const DURUMLAR = ['uygun', 'eksik', 'degil', 'yok']
const METIN = [
  ...['metin', 'metin-ikincil', 'ana', 'degil-metin', 'uygun-metin'].flatMap((m) => [[m, 'zemin'], [m, 'yuzey']]),
  ['ana-uzerinde', 'ana'],
  ['metin', 'yok-zemin'],
  ...DURUMLAR.flatMap((d) => [[`${d}-metin`, `${d}-zemin`], [`${d}-metin`, 'yuzey']]), // ikincisi: şekiller ve harita işaretçileri (dolu olanda ters)
]
const KENAR = [['kontrol-kenar', 'yuzey'], ['kontrol-kenar', 'zemin'], ['ana', 'yuzey'], ['ana', 'zemin']]

const sorunlar = []
for (const [mod, t] of Object.entries(MODLAR)) {
  for (const [ciftler, sinir] of [[METIN, 4.5], [KENAR, 3]]) {
    for (const [on, arka] of ciftler) {
      const o = oran(renk(t, on), renk(t, arka))
      const satir = `${o >= sinir ? '✓' : '✗'} ${mod}  ${on} / ${arka}  ${o.toFixed(2)} (≥ ${sinir})`
      if (!(o >= sinir)) sorunlar.push(satir)
      if (!UYAR) console.log(satir)
    }
  }
}
if (sorunlar.length) {
  console.warn(`\nUYARI: kontrastı yetersiz ${sorunlar.length} renk çifti (src/styles/tokens.css):\n${sorunlar.join('\n')}\n`)
  if (!UYAR) process.exit(1)
} else if (!UYAR) console.log('\nKontrast denetimi tamam.')
