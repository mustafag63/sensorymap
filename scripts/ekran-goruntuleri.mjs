// Masaüstü (1280 px) ve mobil (375 px) ekran görüntüleri.
//   npm run ekran             → docs/ekran/sonraki/ (karşılama, kayıtlı tercih, düzenleme; açık, koyu, duyusal)
//   npm run ekran -- gorsel-sonra → görsel dil: bütün ekranlar açık, koyu, duyusal; renk sayımı, gri ton
//   npm run ekran -- gorsel-x → aynı görüntüler docs/ekran/gorsel-x/ klasörüne
//   npm run ekran -- topluluk → docs/ekran/topluluk/ (topluluk düzenlemesi: detay sayfası ve panel)
//   npm run ekran -- genel    → docs/ekran/sonra/ (bütün sayfalar)
// Önce dev sunucusunu ÖRNEK VERİ modunda başlatın: VITE_SUPABASE_URL= npm run dev -- --port 5199
// Adres: SM_URL ortam değişkeni (varsayılan http://127.0.0.1:5199). Sistemdeki Chrome kullanılır.
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright-core'

const URL_KOK = process.env.SM_URL ?? 'http://127.0.0.1:5199'
const KIP = process.argv[2] ?? 'sonraki'
const GORSEL = /^gorsel-[a-z0-9-]+$/.test(KIP)
if (!GORSEL && !['genel', 'topluluk', 'sonraki'].includes(KIP)) throw new Error(`Bilinmeyen kip: ${KIP}`)
const KLASOR = new URL(`../docs/ekran/${KIP === 'genel' ? 'sonra' : KIP}/`, import.meta.url)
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

// Görünen bölgedeki renk aileleri (nötrler ve harita karoları hariç): metin, zemin ve kenar renklerinden sayılır.
const renkleriSay = (p) =>
  p.evaluate(() => {
    const aileler = {}
    const ekle = (renk, kim) => {
      const [r, g, b, a = 1] = (renk.match(/[\d.]+/g) ?? []).map(Number)
      const [enCok, enAz] = [Math.max(r, g, b), Math.min(r, g, b)]
      if (a === 0 || enCok - enAz <= 30) return
      const f = enCok - enAz
      const ton = (60 * (enCok === r ? ((g - b) / f + 6) % 6 : enCok === g ? (b - r) / f + 2 : (r - g) / f + 4)) | 0
      const ad = ton < 25 || ton > 330 ? 'kırmızı' : ton < 70 ? 'sarı' : ton < 170 ? 'yeşil' : 'mavi'
      aileler[ad] ??= kim
    }
    for (const e of document.body.querySelectorAll('*')) {
      const k = e.getBoundingClientRect()
      if (!k.width || !k.height || k.bottom <= 0 || k.top >= innerHeight || k.right <= 0 || k.left >= innerWidth) continue
      if (e.closest('.visually-hidden, .skip-link, .leaflet-attribution-flag') || !e.checkVisibility({ visibilityProperty: true })) continue
      const s = getComputedStyle(e)
      const kim = `${e.tagName.toLowerCase()}.${e.getAttribute('class') ?? ''}`
      if ([...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) || e.tagName === 'svg') ekle(s.color, kim)
      ekle(s.backgroundColor, kim)
      for (const y of ['Top', 'Right', 'Bottom', 'Left']) if (parseFloat(s[`border${y}Width`]) > 0) ekle(s[`border${y}Color`], kim)
    }
    return aileler
  })

async function renkDenetimi(p) {
  const renkler = Object.entries(await renkleriSay(p))
  const tamam = renkler.length <= 3
  console.log(`    ${tamam ? '✓' : '✗'} ${renkler.length} renk: ${renkler.map(([r, k]) => `${r} (${k})`).join(', ') || 'yalnızca nötr'}`)
  if (!tamam) hatalar.push(`${p.url()}: ekranda 3'ten çok renk`)
}

async function sonraki(boyut) {
  for (const [mod, renkSemasi] of [['acik', 'light'], ['koyu', 'dark'], ['duyusal', 'light']]) {
    const p = await tarayici.newPage({ viewport: { width: boyut.width, height: boyut.height }, colorScheme: renkSemasi })
    p.on('pageerror', (e) => hatalar.push(`${p.url()}: ${e.message}`))
    p.on('console', (m) => m.type() === 'error' && hatalar.push(`${p.url()}: ${m.text()}`))
    if (mod === 'duyusal') await p.addInitScript(() => localStorage.setItem('sensorymap.duyusalMod', '1'))
    const al = async (ad) => {
      await cek(p, boyut, `${ad}-${mod}`)
      await renkDenetimi(p)
    }
    await p.goto(`${URL_KOK}/`)
    await p.waitForSelector('.sihirbaz')
    await al('01-karsilama-1')
    await p.fill('#kisaca-yaz', 'sessiz asansörlü ders çalışacak yer')
    await p.keyboard.press('Enter')
    await p.locator('.kisaca-yaz').evaluate((e) => e.scrollIntoView({ block: 'start' }))
    await al('02-kisaca-yaz')
    await p.locator('#amac-ders').click()
    await al('03-karsilama-2')
    await p.getByRole('button', { name: 'Devam' }).click()
    await al('04-karsilama-3')
    await p.getByRole('button', { name: 'Mekânları göster', exact: true }).click()
    await p.goto(`${URL_KOK}/`) // yenileme: karşılama yok, özet var
    await p.waitForSelector('.tercih-ozeti')
    await al('05-kayitli-tercih')
    await p.getByRole('button', { name: 'Değiştir' }).click()
    await al('06-degistir')
    await p.getByRole('button', { name: 'Tamam' }).click()
    await p.locator('.sonuc-link', { hasText: 'Kütüphane' }).click()
    await p.waitForSelector('.mekan-sayfasi h1')
    await al('07-detay')
    const esik = p.locator('[aria-labelledby="detay-giris"] [data-ozellik="esik_cm"]').first()
    await esik.locator('.kriter-sag').click()
    await esik.evaluate((e) => e.scrollIntoView({ block: 'center' }))
    await al('08-detay-secim')
    await esik.getByRole('button', { name: /^Yüksek/ }).click()
    await al('09-detay-kaydedildi')
    await p.goto(`${URL_KOK}/mekan/2`)
    await satir(p, 'acik_floresan').locator('.evet-hayir').waitFor()
    await satir(p, 'acik_floresan').evaluate((e) => e.scrollIntoView({ block: 'center' }))
    await al('10-detay-dogru-mu')
    await p.close()
  }
}

async function gorsel(boyut) {
  const EKRANLAR = [
    ['01-acilis', '/'],
    ['02-sonuclar', '/?f=basamaksiz,sessiz&hepsi=1', '#sonuclar'],
    ['03-mekan', '/mekan/2?f=basamaksiz,asansor,floresan_yok'],
    ['04-mekan-ortam', '/mekan/1?f=basamaksiz,sessiz', '#detay-ortam'],
    ['05-bina', '/bina/1'],
    ['06-harita', '/?f=basamaksiz,sessiz&g=harita', '#sonuclar'],
    ['07-hakkinda', '/hakkinda'],
    ['08-panel', '/panel'],
  ]
  for (const [mod, renkSemasi] of [['acik', 'light'], ['koyu', 'dark'], ['duyusal', 'light']]) {
    const p = await tarayici.newPage({ viewport: { width: boyut.width, height: boyut.height }, colorScheme: renkSemasi })
    p.on('pageerror', (e) => hatalar.push(`${p.url()}: ${e.message}`))
    p.on('console', (m) => m.type() === 'error' && hatalar.push(`${p.url()}: ${m.text()}`))
    if (mod === 'duyusal') await p.addInitScript(() => localStorage.setItem('sensorymap.duyusalMod', '1'))
    for (const [ad, yol, kaydir] of EKRANLAR) {
      if (mod === 'duyusal' && ad === '06-harita') continue // duyusal modda harita çizilmez
      await p.goto(URL_KOK + yol)
      await p.waitForSelector('#icerik h1')
      if (kaydir) await p.locator(kaydir).evaluate((e) => e.scrollIntoView({ block: 'start' }))
      await cek(p, boyut, `${ad}-${mod}`)
      await renkDenetimi(p)
      if (mod === 'acik' && /^0[2346]/.test(ad)) {
        await p.addStyleTag({ content: 'html { filter: grayscale(1) }' })
        await cek(p, boyut, `${ad}-gri`)
      }
    }
    await p.close()
  }
}

const tarayici = await chromium.launch({ channel: 'chrome' })
for (const boyut of BOYUTLAR) {
  console.log(`${boyut.ad} (${boyut.width} px)`)
  if (KIP === 'sonraki') {
    await sonraki(boyut)
    continue
  }
  if (GORSEL) {
    await gorsel(boyut)
    continue
  }
  const p = await tarayici.newPage({ viewport: { width: boyut.width, height: boyut.height } })
  p.on('pageerror', (e) => hatalar.push(`${p.url()}: ${e.message}`))
  p.on('console', (m) => m.type() === 'error' && hatalar.push(`${p.url()}: ${m.text()}`))
  p.on('response', (r) => {
    if (r.url().includes('tile.openstreetmap.org')) karoDurumlari.set(r.status(), (karoDurumlari.get(r.status()) ?? 0) + 1)
  })

  if (KIP === 'topluluk') {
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
