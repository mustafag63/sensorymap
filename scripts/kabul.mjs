// Kabul testi (UX-INCELEME K-2 ve WCAG 2.2 AA): gerçek Chrome'da, örnek veri modunda.
//  1. Yerleşim: 320 px ve 375 px + yazı %200'de yatay taşma yok; üst çubuktaki bağlantı ve düğme
//     ekranda; "Geri" çalışıyor; üst çubuk, örnek veri şeridi ve altbilgi sabit/yapışkan değil.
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

const SAYFALAR = ['/', '/?f=basamaksiz,sessiz', '/?g=harita', '/?g=harita&b=1&f=sessiz', '/mekan/1', '/mekan/2?f=basamaksiz,asansor', '/bina/1', '/hakkinda', '/gizlilik', '/panel']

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

  const ust = await p.$$eval('.app-header a, .app-header button', (a) => a.map((x) => { const r = x.getBoundingClientRect(); return { m: x.textContent, sol: r.left, sag: r.right, h: r.height } }))
  tamam(ust.length === 3 && ust.every((m) => m.sol >= 0 && m.sag <= genislik && m.h >= 44), `üst çubuğun tamamı ekranda ve ≥ 44 px (${ust.map((m) => m.m).join(', ')})`)

  // Kısa ekranda seçim çubuğu yapışmaz (K-2).
  await git(p, '/?f=sessiz')
  await p.getByRole('button', { name: 'Değiştir' }).click()
  await p.setViewportSize({ width: genislik, height: 400 })
  tamam((await p.locator('.secim-cubugu').evaluate((e) => getComputedStyle(e).position)) === 'static', 'kısa ekranda seçim çubuğu sayfa akışında')
  await p.setViewportSize({ width: genislik, height: 720 })

  // Mekân sayfası: "Geri" ekranda ve aynı ihtiyaçlarla ana ekrana götürüyor.
  await git(p, '/mekan/1?f=sessiz')
  const geri = p.getByRole('link', { name: 'Geri' })
  const kutu = await geri.boundingBox()
  tamam(kutu && kutu.x >= 0 && kutu.x + kutu.width <= genislik && kutu.height >= 44, 'mekân sayfasında "Geri" ekranda ve ≥ 44 px')
  await geri.click()
  await p.waitForTimeout(200)
  tamam(new URL(p.url()).pathname + new URL(p.url()).search === '/?f=sessiz', '"Geri" ihtiyaçları koruyarak ana ekrana döndü')
  await p.close()
}

// ---------- 2. axe-core ----------
console.log('\n# axe-core (critical / serious)')
for (const genislik of [375, 1280]) {
  const p = await sayfaAc(genislik, false)
  for (const yol of SAYFALAR) {
    await git(p, yol)
    // Yapışkan seçim çubuğu sayfanın sonunda kendi yerindedir; ölçüm kaydırma konumuna göre değişmesin.
    await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await p.waitForTimeout(100)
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

// ---------- 3. Topluluk düzenlemesi: açık durumlar ----------
console.log('\n# Topluluk düzenlemesi (açık seçim, mesaj, panel sekmeleri)')
const axe = async (p, ad) => {
  await p.addScriptTag({ content: AXE })
  const ciddi = await p.evaluate(async () => (await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })).violations.filter((v) => ['critical', 'serious'].includes(v.impact)).map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`))
  tamam(ciddi.length === 0, `${ad}: ${ciddi.join('; ') || 'ciddi ihlal yok'}`)
  const g = await p.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth])
  tamam(g[0] <= g[1], `${ad}: yatay taşma yok (${g[0]} ≤ ${g[1]})`)
}
for (const [genislik, yazi200] of [[320, false], [375, true], [1280, false]]) {
  // Karşılama: üç adım, kısaca yazma, özet ve Değiştir.
  const k = await sayfaAc(genislik, yazi200)
  const kAd = `${genislik} px${yazi200 ? ', yazı %200' : ''}`
  const boy = async (ad) => {
    await k.waitForTimeout(250) // renk geçişi (150 ms) bitsin
    const kucuk = await k.$$eval('.bul-secim button, .bul-secim input', (l) => l.filter((b) => b.offsetParent && (b.getBoundingClientRect().height < 44 || b.getBoundingClientRect().width < 44)).map((b) => b.textContent || b.id))
    tamam(kucuk.length === 0, `${kAd}, ${ad}: bütün düğmeler ≥ 44×44 px${kucuk.length ? ` (küçük: ${kucuk.join(', ')})` : ''}`)
    await axe(k, `${kAd}, ${ad}`)
  }
  await git(k, '/')
  await boy('karşılama 1')
  await k.fill('#kisaca-yaz', 'sessiz asansörlü ders çalışacak yer')
  await k.keyboard.press('Enter')
  await boy('karşılama, kısaca yazılan')
  await k.locator('#amac-ders').click()
  await boy('karşılama 2')
  await k.getByRole('button', { name: 'Devam' }).click()
  await boy('karşılama 3')
  await k.getByRole('button', { name: 'Mekânları göster', exact: true }).click()
  await boy('kayıtlı tercih')
  await k.getByRole('button', { name: 'Değiştir' }).click()
  await boy('Değiştir açık')
  await k.close()

  const p = await sayfaAc(genislik, yazi200)
  const ad = `${genislik} px${yazi200 ? ', yazı %200' : ''}`
  await git(p, '/mekan/1?f=basamaksiz,asansor')
  const kucuk = await p.$$eval('.detay-sayfasi button, .ilk-katki-notu button', (l) => l.filter((b) => b.offsetParent && (b.getBoundingClientRect().height < 44 || b.getBoundingClientRect().width < 44)).map((b) => b.textContent))
  tamam(kucuk.length === 0, `${ad}: bütün düğmeler ≥ 44×44 px${kucuk.length ? ` (küçük: ${kucuk.join(', ')})` : ''}`)
  const oturma = p.locator('[aria-labelledby="detay-ortam"] [data-ozellik="oturma"]')
  await oturma.getByRole('button', { name: /^Düzenle/ }).click()
  await axe(p, `${ad}, açık seçim`)
  await oturma.locator('.secenek[aria-pressed="false"]').first().click()
  await p.waitForTimeout(200)
  await p.locator('.su-an').getByRole('button', { name: 'Gürültülü' }).click()
  await p.waitForTimeout(200)
  await p.locator('.etiketler .secenek').first().click()
  await p.waitForTimeout(200)
  await axe(p, `${ad}, mesaj ve seçili düğmeler`)
  await p.getByRole('link', { name: 'Ekip girişi' }).click()
  for (const sekme of ['Son değişiklikler', 'Etiketler']) {
    await p.getByRole('button', { name: sekme, exact: true }).click()
    await p.waitForTimeout(250)
    await axe(p, `${ad}, panel: ${sekme}`)
  }
  await p.close()
}

await tarayici.close()
if (hatalar.length) {
  console.log(`\nHATALAR (${hatalar.length}):\n${hatalar.join('\n')}`)
  process.exit(1)
}
console.log('\nKabul testi tamam.')
