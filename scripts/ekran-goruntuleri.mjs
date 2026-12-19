// Masaüstü (1280 px) ve mobil (375 px) ekran görüntüleri.
//   npm run ekran           → docs/ekran/topluluk/ (topluluk düzenlemesi: detay sayfası ve panel)
//   npm run ekran -- genel  → docs/ekran/sonra/ (bütün sayfalar)
// Önce dev sunucusunu ÖRNEK VERİ modunda başlatın: VITE_SUPABASE_URL= npm run dev -- --port 5199
// Adres: SM_URL ortam değişkeni (varsayılan http://127.0.0.1:5199). Sistemdeki Chrome kullanılır.
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright-core'

const URL_KOK = process.env.SM_URL ?? 'http://127.0.0.1:5199'
const GENEL = process.argv.includes('genel')
const KLASOR = new URL(GENEL ? '../docs/ekran/sonra/' : '../docs/ekran/topluluk/', import.meta.url)
mkdirSync(KLASOR, { recursive: true })

const BOYUTLAR = [
  { ad: 'masaustu', width: 1280, height: 800 },
  { ad: 'mobil', width: 375, height: 812 },
]

const hatalar = []
const karoDurumlari = new Map()

// Harita karoları yüklenip görünür olana kadar bekler (soluk/gri görüntü olmasın).
async function karolariBekle(p) {
  await p.waitForLoadState('networkidle')
  await p.waitForFunction(() => {
    const karolar = [...document.querySelectorAll('.leaflet-tile')]
    return karolar.length === 0 || karolar.every((k) => k.classList.contains('leaflet-tile-loaded') && getComputedStyle(k).opacity === '1')
  }, null, { timeout: 15000 }).catch(() => hatalar.push(`${p.url()}: karolar 15 sn içinde yüklenmedi`))
  await p.waitForTimeout(300)
}

async function cek(p, boyut, ad, fullPage = false) {
  await karolariBekle(p)
  await p.screenshot({ path: new URL(`${ad}-${boyut.ad}.png`, KLASOR).pathname, fullPage })
  console.log(`  ${ad}-${boyut.ad}.png`)
}

async function binayiAc(p) {
  await p.getByRole('button', { name: /ÖRNEK – Ana Bina/ }).click()
  await p.waitForTimeout(400)
}

// Örnek modda katkılar bellektedir: kişi, anonim kimlik değiştirilerek ve sayfa yenilenmeden değişir.
const satir = (p, a) => p.locator(`[aria-labelledby="detay-ortam"] [data-ozellik="${a}"]`)
async function kisi(p, n) {
  await p.evaluate((no) => localStorage.setItem('sensorymap.anonimKimlik', `00000000-0000-4000-8000-9000000000${no}`), n)
  // Sekmeye dönülmüş gibi veriyi yeni kimlikle yenilet (10 sn sınırı için saat ileri alınır).
  await p.evaluate(() => {
    const simdi = Date.now
    window.ileri = (window.ileri ?? 0) + 11000
    Date.now = () => simdi() + window.ileri
    document.dispatchEvent(new Event('visibilitychange'))
    Date.now = simdi
  })
  await p.waitForTimeout(250)
}

async function topluluk(p, boyut) {
  await p.goto(`${URL_KOK}/mekan/5`)
  await cek(p, boyut, '01-detay-bos', true)
  await p.goto(`${URL_KOK}/mekan/1?f=basamaksiz,asansor,seyrek_oturma`)
  await cek(p, boyut, '02-detay-dolu', true)

  await kisi(p, 11)
  await satir(p, 'oturma').getByRole('button', { name: /^Düzenle/ }).click()
  await satir(p, 'oturma').scrollIntoViewIfNeeded()
  await cek(p, boyut, '03-satir-secimi')
  await satir(p, 'oturma').locator('.secenek[aria-pressed="false"]').first().click()
  await p.waitForTimeout(200)
  await cek(p, boyut, '04-kaydedildi-geri-al')

  for (const n of [12, 13]) {
    await kisi(p, n)
    await satir(p, 'baskin_isik').getByRole('button', { name: /^Düzenle/ }).waitFor()
    const hayir = satir(p, 'oturma').locator('.evet-hayir').getByRole('button', { name: 'Hayır' })
    await hayir.click()
    await p.waitForTimeout(200)
    await satir(p, 'oturma').getByRole('button', { name: 'Vazgeç' }).click()
  }
  await p.waitForTimeout(200)
  await cek(p, boyut, '05-tartismali')

  for (const n of [14, 15, 16]) {
    await kisi(p, n)
    await p.locator('.su-an').getByRole('button', { name: 'Gürültülü' }).click()
    await p.waitForTimeout(150)
  }
  await p.locator('.su-an').getByRole('button', { name: 'Çok' }).click()
  await p.locator('#detay-ortam').evaluate((e) => e.scrollIntoView({ block: 'start' }))
  await p.waitForTimeout(200)
  await cek(p, boyut, '06-simdi-satiri')

  await p.locator('.ziyaret').getByRole('button', { name: 'Evet' }).first().click()
  await p.waitForTimeout(200)
  await p.locator('.etiketler').getByRole('button', { name: 'Asansör çalışmıyordu' }).click()
  await p.waitForTimeout(200)
  await p.locator('#ziyaret-baslik').evaluate((e) => e.scrollIntoView({ block: 'start' }))
  await cek(p, boyut, '07-ziyaret-ve-etiketler')

  // Doğrulanmış bir bilgiye iki kişi "yanlış" der → düşer: panelde ayrıca işaretli.
  for (const n of [17, 18]) {
    await kisi(p, n)
    await p.locator('.giris-onerilen [data-ozellik="esik_cm"] .evet-hayir').getByRole('button', { name: 'Evet' }).click()
    await p.waitForTimeout(200)
  }
  await p.getByRole('link', { name: 'Geri' }).click()
  await p.waitForTimeout(200)
  await p.getByRole('link', { name: 'Ekip girişi' }).click()
  await p.getByRole('button', { name: 'Son değişiklikler' }).click()
  await p.waitForTimeout(300)
  await cek(p, boyut, '08-panel-son-degisiklikler', true)
  await p.getByRole('button', { name: /yalnızca bunları göster/ }).first().click()
  await p.waitForTimeout(300)
  await cek(p, boyut, '09-panel-oturum')
  await p.getByRole('button', { name: 'Etiketler' }).click()
  await cek(p, boyut, '10-panel-etiketler')
}

const tarayici = await chromium.launch({ channel: 'chrome' })
for (const boyut of BOYUTLAR) {
  console.log(`${boyut.ad} (${boyut.width} px)`)
  const p = await tarayici.newPage({ viewport: { width: boyut.width, height: boyut.height } })
  p.on('pageerror', (e) => hatalar.push(`${p.url()}: ${e.message}`))
  p.on('console', (m) => m.type() === 'error' && hatalar.push(`${p.url()}: ${m.text()}`))
  p.on('response', (r) => {
    if (r.url().includes('tile.openstreetmap.org')) karoDurumlari.set(r.status(), (karoDurumlari.get(r.status()) ?? 0) + 1)
  })

  if (!GENEL) {
    await topluluk(p, boyut)
    await p.close()
    continue
  }

  await p.goto(`${URL_KOK}/`)
  await cek(p, boyut, '00-ana-sayfa')

  await p.locator('#arama-kutusu').click()
  await p.keyboard.type('kafe')
  await p.keyboard.press('ArrowDown')
  await cek(p, boyut, '00b-arama-onerileri')

  await p.goto(`${URL_KOK}/?g=harita`)
  await cek(p, boyut, '01-harita')

  await binayiAc(p)
  await cek(p, boyut, '02-harita-alt-sayfa')

  await p.locator('.alt-sayfa').getByRole('button', { name: 'Binaya yakınlaş' }).click()
  await p.waitForTimeout(600)
  await cek(p, boyut, '03-harita-detay')

  await p.goto(`${URL_KOK}/?f=basamaksiz,sessiz&g=harita`)
  await binayiAc(p)
  await p.locator('.alt-sayfa').getByRole('button', { name: 'Binaya yakınlaş' }).click()
  await p.waitForTimeout(600)
  await cek(p, boyut, '04-filtre-harita')

  await p.goto(`${URL_KOK}/?f=basamaksiz,sessiz&hepsi=1`)
  await p.locator('#sonuclar').evaluate((el) => el.scrollIntoView({ block: 'start' }))
  await cek(p, boyut, '05-filtre-liste')

  await p.goto(`${URL_KOK}/?q=kafe&f=basamaksiz,sessiz`)
  await p.locator('#sonuclar').evaluate((el) => el.scrollIntoView({ block: 'start' }))
  await cek(p, boyut, '05b-uygun-yok')

  await p.goto(`${URL_KOK}/mekan/2`)
  await cek(p, boyut, '06-mekan')

  await p.goto(`${URL_KOK}/mekan/2?f=basamaksiz,asansor,floresan_yok`)
  await cek(p, boyut, '06b-mekan-ihtiyacli')

  await p.goto(`${URL_KOK}/mekan/4?f=basamaksiz,sessiz`)
  await cek(p, boyut, '06c-mekan-bilgi-eksik')

  await p.goto(`${URL_KOK}/bina/1`)
  await cek(p, boyut, '06d-bina')

  await p.goto(`${URL_KOK}/mekan/4`)
  await p.locator('.tum-bilgiler > .katlanir-dugme').click()
  await cek(p, boyut, '07-mekan-tum-bilgiler')

  await p.goto(`${URL_KOK}/panel`)
  await cek(p, boyut, '09-panel')

  await p.goto(`${URL_KOK}/hakkinda`)
  await cek(p, boyut, '10-hakkinda')

  await p.goto(`${URL_KOK}/gizlilik`)
  await cek(p, boyut, '11-gizlilik')

  // Duyusal mod: tercih yalnızca localStorage'da; görüntüden sonra kapatılır.
  await p.goto(`${URL_KOK}/?f=basamaksiz,sessiz`)
  await p.evaluate(() => localStorage.setItem('sensorymap.duyusalMod', '1'))
  await p.goto(`${URL_KOK}/?f=basamaksiz,sessiz&g=harita`)
  await cek(p, boyut, '12-duyusal-mod')
  await p.evaluate(() => localStorage.removeItem('sensorymap.duyusalMod'))
  await p.close()
}
await tarayici.close()

console.log('Karo yanıtları (HTTP durum → adet):', Object.fromEntries(karoDurumlari))
if (hatalar.length) {
  console.log('HATALAR:\n' + hatalar.join('\n'))
  process.exit(1)
}
console.log('Konsol/sayfa hatası yok.')
