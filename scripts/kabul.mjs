// Kabul testi (UX-INCELEME K-2 ve WCAG 2.2 AA): gerçek Chrome'da, örnek veri modunda.
//  1. Yerleşim: 320 px ve 375 px + yazı %200'de yatay taşma yok; menünün tamamı ve kartın "Kapat"
//     düğmesi ekranda ve çalışıyor; menü, örnek veri bandı ve alt bilgi sabit/yapışkan değil.
//  2. axe-core: 375 ve 1280 px'te ana sayfalar; "critical" ya da "serious" ihlal varsa başarısız.
// Önce dev sunucusunu örnek veri modunda başlatın (VITE_SUPABASE_URL= npm run dev -- --port 5199),
// sonra: npm run kabul. Adres: SM_URL (varsayılan http://127.0.0.1:5199).
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { chromium } from 'playwright-core'

const URL_KOK = process.env.SM_URL ?? 'http://127.0.0.1:5199'
const AXE = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8')
const hatalar = []
const tamam = (kosul, mesaj) => {
  console.log(`${kosul ? '✓' : '✗'} ${mesaj}`)
  if (!kosul) hatalar.push(mesaj)
}

const SAYFALAR = ['/', '/?f=basamaksiz,sessiz', '/?g=harita', '/mekan/1', '/mekan/2?f=basamaksiz,asansor', '/bina/1', '/hakkinda', '/gizlilik', '/panel']

const tarayici = await chromium.launch({ channel: 'chrome' })

async function sayfaAc(genislik, yazi200) {
  const p = await tarayici.newPage({ viewport: { width: genislik, height: 720 } })
  p.on('pageerror', (e) => hatalar.push(`${p.url()}: ${e.message}`))
  if (yazi200) await p.addInitScript(() => document.addEventListener('DOMContentLoaded', () => (document.documentElement.style.fontSize = '200%')))
  return p
}

async function git(p, yol) {
  await p.goto(URL_KOK + yol)
  await p.waitForSelector('#icerik')
  await p.waitForTimeout(400)
}

// ---------- 1. Yerleşim ----------
for (const [genislik, yazi200, ad] of [[320, false, '320 px'], [375, true, '375 px, yazı %200'], [1280, true, '1280 px, yazı %200']]) {
  console.log(`\n# ${ad}`)
  const p = await sayfaAc(genislik, yazi200)
  for (const yol of SAYFALAR) {
    await git(p, yol)
    const g = await p.evaluate(() => ({ belge: document.documentElement.scrollWidth, ekran: window.innerWidth }))
    tamam(g.belge <= g.ekran, `${yol}: yatay taşma yok (${g.belge} ≤ ${g.ekran})`)
  }

  await git(p, '/')
  const konumlar = await p.evaluate(() =>
    ['.app-header', '.ornek-veri-uyarisi', '.app-footer'].map((s) => {
      const e = document.querySelector(s)
      return e ? `${s}:${getComputedStyle(e).position}` : `${s}:yok`
    }),
  )
  tamam(konumlar.every((k) => /:(static|relative|yok)$/.test(k)), `kabuk sabit/yapışkan değil (${konumlar.join(', ')})`)

  // Menü: dar ekranda "Menü" ile açılır; bağlantıların hepsi ekranın içinde.
  const menuDugmesi = p.locator('.menu-dugmesi')
  if (await menuDugmesi.isVisible()) await menuDugmesi.click()
  const menu = await p.$$eval('.ana-menu a', (a) => a.map((x) => { const r = x.getBoundingClientRect(); return { m: x.textContent, sol: r.left, sag: r.right, gorunur: r.width > 0 } }))
  tamam(menu.length === 3 && menu.every((m) => m.gorunur && m.sol >= 0 && m.sag <= genislik), `menünün tamamı ekranda (${menu.map((m) => m.m).join(', ')})`)

  // Kart: "Kapat" ekranda ve çalışıyor (kart içinde aşağı kaydırıldıktan sonra da).
  await git(p, '/mekan/1')
  const kapat = p.getByRole('button', { name: 'Kapat' })
  const kutu = await kapat.boundingBox()
  tamam(kutu && kutu.x >= 0 && kutu.x + kutu.width <= genislik && kutu.height >= 44, `kartta "Kapat" ekranda ve ≥ 44 px (${kutu && Math.round(kutu.x + kutu.width)} ≤ ${genislik})`)
  await p.evaluate(() => {
    const k = document.querySelector('.mekan-karti')
    k.scrollTop = k.scrollHeight
    window.scrollTo(0, document.documentElement.scrollHeight)
  })
  await p.waitForTimeout(200)
  tamam(await kapat.isVisible(), '"Kapat" kart kaydırılınca da görünür')
  await kapat.click()
  await p.waitForTimeout(200)
  tamam(!(await p.locator('.mekan-karti').count()), '"Kapat" kartı kapattı')
  await p.close()
}

// ---------- 2. axe-core ----------
console.log('\n# axe-core (critical / serious)')
for (const genislik of [375, 1280]) {
  const p = await sayfaAc(genislik, false)
  for (const yol of SAYFALAR) {
    await git(p, yol)
    await p.addScriptTag({ content: AXE })
    const ihlaller = await p.evaluate(async () => {
      const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } })
      return r.violations.map((v) => ({ id: v.id, etki: v.impact, n: v.nodes.length, hedef: v.nodes[0]?.target.join(' ') }))
    })
    const ciddi = ihlaller.filter((v) => v.etki === 'critical' || v.etki === 'serious')
    const diger = ihlaller.filter((v) => !ciddi.includes(v))
    tamam(ciddi.length === 0, `${genislik} px ${yol}: ${ciddi.length ? ciddi.map((v) => `${v.id} (${v.etki}, ${v.n}: ${v.hedef})`).join('; ') : 'ciddi ihlal yok'}`)
    if (diger.length) console.log(`   (orta/düşük: ${diger.map((v) => `${v.id} ×${v.n}`).join(', ')})`)
  }
  await p.close()
}

await tarayici.close()
if (hatalar.length) {
  console.log(`\nHATALAR (${hatalar.length}):\n${hatalar.join('\n')}`)
  process.exit(1)
}
console.log('\nKabul testi tamam.')
