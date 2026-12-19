// Yalnızca klavyeyle tam akış: arama → karşılama (Esc, üç adım, kısaca yaz) → özet ve Değiştir → üç bölüm → mekân sayfası → geri (seçim, konum, odak
// korunur) → harita → işaretçi → alt sayfa → mekân sayfası; Tüm bilgiler; satırda düzenle → geri al →
// "Bu bilgi doğru mu?" → Şu an nasıl? → Buraya gittin mi? → etiket → panelde Son değişiklikler → geri al.
// Sonra ekip paneli (örnek veri modu): kayıt ara → aç → değer gir → temizle →
// kaydetmeden başka kayda geçme uyarısı → Esc → kaydet; yeni kriter ve yeni filtre ekleme.
// Her adımda odaklanan öğenin görünür bir odak göstergesi olduğu da denetlenir.
// Önce dev sunucusunu başlatın (npm run dev), sonra: npm run klavye
import { chromium } from 'playwright-core'

const URL_KOK = process.env.SM_URL ?? 'http://127.0.0.1:5199'
const tarayici = await chromium.launch({ channel: 'chrome' })
const p = await tarayici.newPage({ viewport: { width: 1280, height: 800 } })
const hatalar = []
p.on('pageerror', (e) => hatalar.push(e.message))

const odak = () =>
  p.evaluate(() => {
    const el = document.activeElement
    const s = getComputedStyle(el)
    return {
      etiket: (el.getAttribute('aria-label') || el.labels?.[0]?.textContent || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 60),
      rol: el.getAttribute('role') || el.tagName.toLowerCase(),
      basili: el.getAttribute('aria-pressed'),
      gorunur: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2,
    }
  })

let adim = 0
let n = 0
async function kaydet(aciklama, beklenen) {
  const o = await odak()
  adim += 1
  const tamam = (!beklenen || beklenen.test(o.etiket)) && o.gorunur
  const yol = new URL(p.url())
  console.log(`${tamam ? '✓' : '✗'} ${adim}. ${aciklama} → [${o.rol}] "${o.etiket}"${o.basili ? ` aria-pressed=${o.basili}` : ''}${o.gorunur ? '' : ' (ODAK GÖSTERGESİ YOK)'}  ${yol.pathname}${yol.search}`)
  if (!tamam) hatalar.push(`Adım ${adim}: ${aciklama}`)
  return o
}

// Hedef öğeye gelene kadar Tab'a (geri: Shift+Tab) basar (en fazla `sinir` kez).
async function tabIle(hedef, sinir = 60, geri = false) {
  for (let i = 0; i < sinir; i++) {
    await p.keyboard.press(geri ? 'Shift+Tab' : 'Tab')
    if (hedef.test((await odak()).etiket)) return i + 1
  }
  throw new Error(`Tab ile bulunamadı: ${hedef}`)
}

// "Geri" bağlantısına Shift+Tab ile gidip Enter.
async function geriDon() {
  await tabIle(/^Geri/, 60, true)
  await p.keyboard.press('Enter')
  await p.waitForTimeout(300)
}

await p.goto(`${URL_KOK}/`)
await p.waitForLoadState('networkidle')

// Odak sırası: karşılama → arama → Liste/Harita → sonuçlar (ilk sonuç bağlantısına kadar Tab).
{
  const sira = []
  for (let i = 0; i < 80; i++) {
    await p.keyboard.press('Tab')
    const o = await odak()
    sira.push(o)
    if (o.rol === 'a' && (await p.evaluate(() => document.activeElement.classList.contains('sonuc-link')))) break
  }
  const yer = (re) => sira.findIndex((o) => re.test(o.etiket))
  const [karsilama, arama, liste, sonuc] = [yer(/^Ders çalışmak$/), yer(/^Nereye gideceksin\?$/), yer(/^Liste$/), sira.length - 1]
  const dogru = karsilama >= 0 && karsilama < arama && arama < liste && liste < sonuc
  adim += 1
  console.log(`${dogru ? '✓' : '✗'} ${adim}. Odak sırası: karşılama (${karsilama}) → arama (${arama}) → Liste (${liste}) → ilk sonuç (${sonuc})`)
  if (!dogru) hatalar.push(`Odak sırası yanlış: ${sira.map((o) => o.etiket).join(' | ')}`)
  const gorunmez = sira.filter((o) => !o.gorunur)
  if (gorunmez.length) hatalar.push(`Odak göstergesi olmayan öğeler: ${gorunmez.map((o) => o.etiket).join(', ')}`)
  await p.goto(`${URL_KOK}/`)
  await p.waitForLoadState('networkidle')
}

// Arama önerileri (ARIA combobox): yaz → ↓ ↓ → Enter mekân sayfasını açar → Geri: odak kutuya döner.
{
  n = await tabIle(/^Nereye gideceksin\?$/, 20)
  await kaydet(`Arama kutusu (${n} Tab)`, /^Nereye gideceksin\?$/)
  await p.keyboard.type('kütüp')
  await p.waitForTimeout(150)
  const durum = () => p.evaluate(() => { const i = document.getElementById('arama-kutusu'); const a = i.getAttribute('aria-activedescendant'); return { acik: i.getAttribute('aria-expanded'), aktif: a ? document.getElementById(a)?.textContent : null, secili: a ? document.getElementById(a)?.getAttribute('aria-selected') : null, role: i.getAttribute('role'), sayi: document.querySelectorAll('#arama-onerileri [role=option]').length, durum: document.getElementById('arama-sonucu').textContent } })
  let d = await durum()
  adim += 1
  const acildi = d.role === 'combobox' && d.acik === 'true' && d.sayi > 0 && !d.aktif && /öneri/.test(d.durum)
  console.log(`${acildi ? '✓' : '✗'} ${adim}. "kütüp" yazınca öneriler açıldı (${d.sayi} öneri, etkin yok) → "${d.durum}"`)
  if (!acildi) hatalar.push(`Öneri listesi açılmadı: ${JSON.stringify(d)}`)
  await p.keyboard.press('ArrowDown')
  await p.keyboard.press('ArrowDown')
  await p.keyboard.press('ArrowUp')
  d = await durum()
  adim += 1
  const ilk = d.aktif && d.secili === 'true'
  console.log(`${ilk ? '✓' : '✗'} ${adim}. ↓ ↓ ↑ → etkin öneri (aria-activedescendant): "${d.aktif}"`)
  if (!ilk) hatalar.push(`aria-activedescendant yok: ${JSON.stringify(d)}`)
  const hedef = d.aktif
  await p.keyboard.press('Escape')
  d = await durum()
  adim += 1
  console.log(`${d.acik === 'false' ? '✓' : '✗'} ${adim}. Esc listeyi kapattı (aria-expanded=${d.acik})`)
  if (d.acik !== 'false') hatalar.push('Esc öneri listesini kapatmadı')
  await p.keyboard.press('ArrowDown')
  await p.keyboard.press('Enter')
  await p.waitForTimeout(300)
  const yol = new URL(p.url())
  await kaydet(`Enter ile öneri seçildi, mekân sayfası açıldı (${yol.pathname})`, new RegExp(`^${hedef.split(' · ')[0].replace(/[()]/g, '.')}`))
  if (!/^\/mekan\/\d+$/.test(yol.pathname) || yol.searchParams.get('q') !== 'kütüp') hatalar.push(`Öneri seçimi sayfayı açmadı ya da ?q= düştü: ${yol.pathname}${yol.search}`)
  await geriDon()
  await kaydet('"Geri" ile dönüldü, odak arama kutusunda', /^Nereye gideceksin\?$/)

  // Bina önerisi → bina sayfası (K-4): odak başlıkta, sayfa başlığı bina adı; Geri → odak aramada.
  await p.locator('#arama-kutusu').fill('')
  await p.keyboard.type('Ana Bina')
  await p.waitForTimeout(300)
  const binaOnerisi = await p.evaluate(() => [...document.querySelectorAll('[role="option"]')].findIndex((o) => /Ana Bina$/.test(o.textContent.trim()) && !o.textContent.includes('·')))
  for (let i = 0; i <= binaOnerisi; i++) await p.keyboard.press('ArrowDown')
  await p.keyboard.press('Enter')
  await p.waitForTimeout(300)
  const binaYol = new URL(p.url())
  await kaydet(`Bina önerisi Enter → bina sayfası (${binaYol.pathname})`, /^ÖRNEK – Ana Bina$/)
  if (!/^\/bina\/\d+$/.test(binaYol.pathname)) hatalar.push(`Bina önerisi bina sayfasını açmadı: ${binaYol.pathname}`)
  const baslik = await p.title()
  if (!baslik.startsWith('ÖRNEK – Ana Bina')) hatalar.push(`Bina sayfasında sayfa başlığı bina adı değil: ${baslik}`)
  await p.goBack()
  await p.waitForTimeout(300)
  await kaydet('Tarayıcının geri tuşu: odak arama kutusuna döndü', /^Nereye gideceksin\?$/)

  await p.goto(`${URL_KOK}/`)
  await p.waitForLoadState('networkidle')
}

await p.keyboard.press('Tab')
await kaydet('İlk Tab: atlama bağlantısı', /İçeriğe geç/)

// Karşılama: Esc = "Şimdilik geç" → yeniden aç → üç adım (Geri dahil).
const kisaBekle = () => p.waitForTimeout(150)
const denetle = (kosul, aciklama) => {
  adim += 1
  console.log(`${kosul ? '✓' : '✗'} ${adim}. ${aciklama}`)
  if (!kosul) hatalar.push(aciklama)
}
const saklanan = () => p.evaluate(() => localStorage.getItem('sensorymap.tercih'))
n = await tabIle(/^Ders çalışmak$/)
await p.keyboard.press('Escape')
await kisaBekle()
await kaydet('Esc: karşılama geçildi, odak özet satırında', /^Tüm mekânlar$/)
denetle((await saklanan()) === null, 'Geçince hiçbir şey saklanmadı')
await tabIle(/^İhtiyaçlarını seç$/, 3)
await p.keyboard.press('Enter')
await kisaBekle()
await kaydet('Karşılama yeniden açıldı, odak başlığında', /^Nasıl bir yer arıyorsun\?$/)
await tabIle(/^Ders çalışmak$/, 5)
await p.keyboard.press('Space')
await kisaBekle()
await kaydet('Adım 2, odak adımın başlığında', /^Ulaşım için neye ihtiyacın var\?$/)
await tabIle(/^Geri$/, 12)
await p.keyboard.press('Enter')
await kisaBekle()
await kaydet('Geri: adım 1, odak başlıkta', /^Ne yapacaksın\?$/)
await tabIle(/^Ders çalışmak$/, 5)
const ders = await kaydet('Önceki seçim korundu', /^Ders çalışmak$/)
if (ders.basili !== 'true') hatalar.push('Geri dönünce seçim korunmadı')
await p.keyboard.press('Space')
await kisaBekle()
for (const [ad, dugme] of [['Basamaksız giriş', 'Devam'], ['Sessiz', 'Mekânları göster']]) {
  n = await tabIle(new RegExp(`^${ad}$`))
  await p.keyboard.press('Space')
  await p.waitForTimeout(100)
  const d = await kaydet(`Space ile ihtiyaç seçildi (${n} Tab)`, new RegExp(`^${ad}$`))
  if (d.basili !== 'true') hatalar.push(`${ad}: aria-pressed=true olmadı`)
  await tabIle(new RegExp(`^${dugme}$`), 12)
  await p.keyboard.press('Enter')
  await kisaBekle()
}
await kaydet('Karşılama bitti, odak özet satırında', /^Senin için:$/)
denetle(/Sana göre 5 mekân sıralandı, 1’i uygun\./.test(await p.locator('.sonuc-sutunu [aria-live]').textContent()), `Duyuru: "${await p.locator('.sonuc-sutunu [aria-live]').textContent()}"`)

// Değiştir: aynı seçimler satır içinde; dokunuş hemen uygulanır.
await tabIle(/^Değiştir$/, 3)
await p.keyboard.press('Enter')
await kisaBekle()
await tabIle(/^Doğal ışık$/, 20)
await p.keyboard.press('Space')
await kisaBekle()
denetle(/dogal_isik/.test(await saklanan()), 'Değiştir: eklenen ihtiyaç hemen saklandı')
await p.keyboard.press('Space')
await kisaBekle()
const bolumler = await p.$$eval('.sonuc-grubu h2', (h) => h.map((x) => x.textContent.trim()))
console.log(`   Bölümler: ${bolumler.join(' | ')}`)
if (bolumler.length !== 3) hatalar.push('Üç sonuç bölümü yok')

n = await tabIle(/^\d+ ihtiyaç seçili/)
await kaydet(`Seçim çubuğu (${n} Tab)`, /^2 ihtiyaç seçili · 5 mekân/)
await tabIle(/^Tamam$/, 40, true)
await p.keyboard.press('Enter')
await kisaBekle()
await kaydet('Tamam: seçim kapandı', /^Değiştir$/)
denetle(!new URL(p.url()).searchParams.has('f'), 'Seçim adres çubuğuna yazılmadı')
n = await tabIle(/^Liste$/)
const liste = await kaydet(`Liste görünümü seçili (${n} Tab)`, /^Liste$/)
if (liste.basili !== 'true') hatalar.push('Liste varsayılan görünüm değil')

n = await tabIle(/^✕?Uygun değil/)
const kapali = await p.evaluate(() => document.activeElement.getAttribute('aria-expanded'))
await p.keyboard.press('Enter')
await p.waitForTimeout(150)
await kaydet(`"Uygun değil" bölümü Enter ile açıldı (${n} Tab)`, /^✕?Uygun değil/)
if (kapali !== 'false' || (await p.locator('.grup-dugmesi').getAttribute('aria-expanded')) !== 'true') hatalar.push('"Uygun değil" varsayılan kapalı değil ya da açılmadı')

n = await tabIle(/ÖRNEK – Çalışma Salonu/)
await kaydet(`Sonuç satırı (${n} Tab)`, /ÖRNEK – Çalışma Salonu/)
const konum = await p.evaluate(() => window.scrollY)
await p.keyboard.press('Enter')
await p.waitForTimeout(300)
await kaydet('Enter ile mekân sayfası açıldı, odak başlıkta', /^ÖRNEK – Çalışma Salonu$/)
if ((await p.evaluate(() => window.scrollY)) !== 0) hatalar.push('Mekân sayfası en üstten açılmadı')
await geriDon()
await kaydet('"Geri": odak aynı sonuç satırında', /ÖRNEK – Çalışma Salonu/)
const donus = await p.evaluate(() => ({ y: window.scrollY, secili: /Basamaksız giriş · Sessiz/.test(document.querySelector('.tercih-ozeti').textContent) ? 2 : 0 }))
adim += 1
const korundu = konum > 0 && Math.abs(donus.y - konum) <= 2 && donus.secili === 2
console.log(`${korundu ? '✓' : '✗'} ${adim}. İhtiyaçlar (${donus.secili}) ve kaydırma konumu korundu (${konum} → ${donus.y})`)
if (!korundu) hatalar.push(`Geri dönünce seçim ya da konum korunmadı: ${konum} → ${donus.y}`)

// Harita → işaretçi → alt sayfa → Esc → yeniden → mekân sayfası → geri (alt sayfa açık kalır)
n = await tabIle(/^Harita$/, 60, true)
await p.keyboard.press('Enter')
await p.waitForSelector('.isaret-bina')
await p.waitForTimeout(300)
n = await tabIle(/^.?ÖRNEK – Ana Bina, 3 mekân, Uygun$/, 80)
await kaydet(`Bina işaretçisi (${n} Tab)`, /Ana Bina/)
await p.keyboard.press('Enter')
await p.waitForTimeout(300)
await kaydet('Enter: alt sayfa açıldı, odak başlığında', /^ÖRNEK – Ana Bina$/)
await p.keyboard.press('Escape')
await p.waitForTimeout(300)
await kaydet('Esc: alt sayfa kapandı, odak işaretçide', /^.?ÖRNEK – Ana Bina, 3 mekân, Uygun$/)
if (await p.locator('.alt-sayfa').count()) hatalar.push('Esc alt sayfayı kapatmadı')
await p.keyboard.press('Space')
await p.waitForTimeout(300)
n = await tabIle(/Kütüphane/, 10)
await kaydet(`Alt sayfada mekân satırı (${n} Tab)`, /Kütüphane/)
await p.keyboard.press('Enter')
await p.waitForTimeout(300)
await kaydet('Mekân sayfası açıldı', /^ÖRNEK – Kütüphane$/)
await geriDon()
await p.waitForTimeout(300)
await kaydet('"Geri": harita ve alt sayfa açık, odak aynı satırda', /Kütüphane/)
if (!(await p.locator('.alt-sayfa').count())) hatalar.push('Geri dönünce alt sayfa kapandı')

// Harita klavye tuzağı değil: Tab ile altbilgiye çıkılır.
n = await tabIle(/^Ekip girişi$/, 80)
await kaydet(`Haritadan Tab ile çıkıldı (${n} Tab)`, /^Ekip girişi$/)

// Tüm bilgiler → doğrulama
await p.goto(`${URL_KOK}/?f=floresan_yok`)
await p.waitForLoadState('networkidle')
n = await tabIle(/ÖRNEK – Çalışma Salonu/)
await p.keyboard.press('Enter')
await p.waitForTimeout(300)
n = await tabIle(/Tüm bilgiler \(\d+\)/)
await p.keyboard.press('Enter')
await kaydet(`Katlı "Tüm bilgiler" Enter ile açıldı (${n} Tab)`, /Tüm bilgiler/)
if ((await p.locator('.tum-bilgiler > .katlanir-dugme').getAttribute('aria-expanded')) !== 'true') hatalar.push('"Tüm bilgiler" açılmadı')

// Yenileme, tercih silme ve kısaca yazma
await p.goto(`${URL_KOK}/`)
await p.waitForLoadState('networkidle')
denetle((await p.locator('.sihirbaz').count()) === 0 && (await p.locator('.tercih-ozeti').count()) === 1, 'Sayfa yeniden açılınca karşılama yok, özet var')
await tabIle(/^Tercihlerimi bu cihazdan sil$/, 80)
await p.keyboard.press('Enter')
await kisaBekle()
await kaydet('Tercih silindi, odak yeniden açılan karşılamada', /^Nasıl bir yer arıyorsun\?$/)
denetle((await saklanan()) === null, 'Cihazda kayıt kalmadı')
await tabIle(/^Ya da kısaca yaz$/, 10)
await p.keyboard.type('sessiz asansörlü ders çalışacak yer')
await p.keyboard.press('Enter')
await kisaBekle()
const anladigim = await p.locator('.anlasilan-mesaj').textContent()
denetle(anladigim === 'Anladığım: Asansör · Sessiz · Ders çalışmak. Doğru mu?', `Kısaca yaz → "${anladigim}"`)
await tabIle(/^Evet, mekânları göster$/, 10)
await p.keyboard.press('Enter')
await kisaBekle()
await kaydet('Onaylandı, odak özet satırında', /^Senin için:$/)
await p.goto(`${URL_KOK}/?f=floresan_yok`)
await p.waitForLoadState('networkidle')
await tabIle(/ÖRNEK – Çalışma Salonu/)
await p.keyboard.press('Enter')
await p.waitForTimeout(300)
await p.locator('.tum-bilgiler > .katlanir-dugme').press('Enter')

// ---------- Topluluk düzenlemesi ----------
console.log('\nTopluluk düzenlemesi')
const bekle = () => p.waitForTimeout(250)
const canli = () => p.locator('[data-canli]').textContent()
const dogrula = (kosul, aciklama) => {
  adim += 1
  console.log(`${kosul ? '✓' : '✗'} ${adim}. ${aciklama}`)
  if (!kosul) hatalar.push(aciklama)
}
const rozet = (a) => p.locator(`[aria-labelledby="detay-ortam"] [data-ozellik="${a}"] .rozet`).first().textContent()
await p.locator('.tum-bilgiler > .katlanir-dugme').press('Enter') // kapat
await p.locator('h1').focus()

n = await tabIle(/^Düzenle: Oturma yoğunluğu/, 80)
await kaydet(`"Düzenle" (${n} Tab)`, /^Düzenle: Oturma/)
await p.keyboard.press('Enter')
await bekle()
await kaydet('Enter: seçenekler açıldı, odak ilk seçenekte', /^Seyrek$/)
await p.keyboard.press('Escape')
await bekle()
await kaydet('Esc: kaydetmeden kapandı, odak "Düzenle"de', /^Düzenle: Oturma/)
await p.keyboard.press('Enter')
await bekle()
await p.keyboard.press('Space')
await bekle()
await kaydet('Space: tek dokunuşla kaydedildi, odak "Düzenle"de', /^Düzenle: Oturma/)
dogrula(/Başka iki kişi doğrulayınca kesinleşir/.test(await canli()), `Canlı bölge: "${await canli()}"`)
dogrula(/Doğrulanmadı/.test(await rozet('oturma')), 'Yeni değer hemen görünür ve "Doğrulanmadı"')
n = await tabIle(/^Geri al$/, 3)
await kaydet(`"Geri al" (${n} Tab)`, /^Geri al$/)
await p.waitForTimeout(6000)
dogrula(await p.locator('.geri-al').isVisible(), '"Geri al" odaktayken 5 saniye sonra da kaybolmadı')
await p.keyboard.press('Enter')
await bekle()
await kaydet('Geri alındı, odak "Düzenle"de', /^Düzenle: Oturma/)
dogrula(/Bilgi yok/.test(await rozet('oturma')), 'Önceki hâl geri geldi ("Bilgi yok")')

n = await tabIle(/^Düzenle: Açıkta floresan/, 20, true)
n = await tabIle(/^Evet$/, 3)
await kaydet(`"Bu bilgi doğru mu?" Evet (${n} Tab)`, /^Evet$/)
await p.keyboard.press('Enter')
await bekle()
dogrula(/Doğrulandı/.test(await rozet('acik_floresan')), 'İkinci bağımsız "Evet" ile "Doğrulandı"')
await kaydet('Soru kalkınca odak kaybolmadı', /^Düzenle: Açıkta floresan/)

n = await tabIle(/^Gürültülü$/, 30)
await p.keyboard.press('Space')
await bekle()
await kaydet(`"Şu an nasıl?" Gürültülü (${n} Tab)`, /^Gürültülü$/)
dogrula(/Şimdi: Gürültülü \(son 2 saatte 1 kişi\)/.test(await p.locator('[aria-labelledby="detay-ortam"]').textContent()), '"Şimdi: Gürültülü" satırı göründü')

n = await tabIle(/^Evet$/, 60)
const ziyarette = await p.evaluate(() => !!document.activeElement.closest('.ziyaret'))
const onceki = await kaydet(`"Buraya gittin mi?" Evet (${n} Tab)`, /^Evet$/)
dogrula(ziyarette && onceki.basili === 'true', 'Aynı bilgiye az önce verilen "Evet" burada da seçili')
await p.keyboard.press('Tab')
await p.keyboard.press('Enter')
await bekle()
dogrula(/Doğrusunu biliyorsan seç/.test(await canli()), `Cevap "Hayır"a çevrildi → "${await canli()}"`)
await kaydet('Doğru seçenek için seçim açıldı, odak ilk seçenekte', /^Var$/)
await p.keyboard.press('Escape')
await bekle()
await kaydet('Esc: seçim kapandı, odak aynı soruda', /^Evet$/)

n = await tabIle(/^Çok kalabalıktı$/, 30)
await p.keyboard.press('Space')
await bekle()
const cip = await kaydet(`Etiket seçildi (${n} Tab)`, /^Çok kalabalıktı$/)
dogrula(cip.basili === 'true' && /Çok kalabalıktı \(1\)/.test(await p.locator('.son-etiketler').last().textContent()), 'Etiket basılı, "Son 7 günde" satırında')

// Panel (aynı oturumdaki kayıtlar): sayfa yenilenmeden gidilir, çünkü örnek veri bellektedir.
n = await tabIle(/^Ekip girişi$/, 40)
await p.keyboard.press('Enter')
await p.waitForTimeout(400)
n = await tabIle(/^Son değişiklikler$/, 30)
await p.keyboard.press('Enter')
await p.waitForTimeout(300)
await kaydet(`Panelde "Son değişiklikler" (${n} Tab)`, /^Son değişiklikler$/)
n = await tabIle(/^Geri al: Çok kalabalıktı$/, 30)
await kaydet(`Kayıtta "Geri al" (${n} Tab)`, /^Geri al: Çok kalabalıktı$/)
await p.keyboard.press('Enter')
await p.waitForTimeout(300)
dogrula(/Geri alındı/.test(await p.locator('.topluluk-kaydi .basari-mesaji').textContent()), 'Panelden geri alındı')

// ---------- Ekip paneli ----------
console.log('\nEkip paneli')
await p.goto(`${URL_KOK}/panel`)
await p.waitForLoadState('networkidle')
if (!(await p.getByText('Örnek veri modu: giriş gerekmiyor').isVisible())) {
  hatalar.push('Panel örnek veri modunda değil; canlı veriye yazmamak için akış durduruldu')
} else {
  n = await tabIle(/^Ada göre ara$/, 80)
  await kaydet(`Arama kutusu (${n} Tab)`, /^Ada göre ara$/)
  await p.keyboard.type('kuzey')
  n = await tabIle(/Kuzey kapısı/, 20)
  await kaydet(`Listede "Kuzey kapısı" (${n} Tab)`, /Kuzey kapısı/)
  await p.keyboard.press('Enter')
  await p.waitForTimeout(300)
  await kaydet('Enter ile kayıt açıldı, odak düzenlenen kayıt başlığında', /Düzenlenen giriş: ÖRNEK – Kuzey kapısı/)

  n = await tabIle(/^Ayrıntılar \(\d+\)$/, 120)
  await p.keyboard.press('Enter')
  await kaydet(`Katlanmış "Ayrıntılar" Enter ile açıldı (${n} Tab)`, /^Ayrıntılar/)
  n = await tabIle(/^Açık olduğu saatler$/, 40)
  await p.keyboard.type('Her gün 07:30–23:00')
  await kaydet(`Açık saatler alanına yazıldı (${n} Tab)`, /^Açık olduğu saatler$/)
  const satir = p.locator('.kriter-duzenleyici', { hasText: 'Açık olduğu saatler' })
  if (!/Kaydedilmedi/.test(await satir.textContent())) hatalar.push(`Değişen satırda "Kaydedilmedi" yok: ${await satir.textContent()}`)

  n = await tabIle(/Kapı tipi: değeri temizle/, 40, true)
  await kaydet(`"Temizle" (Kapı tipi) düğmesi (${n} Shift+Tab)`, /Kapı tipi: değeri temizle/)
  await p.keyboard.press('Enter')
  if ((await p.getByLabel('Kapı tipi', { exact: true }).inputValue()) !== '') hatalar.push('Temizle değeri boşaltmadı')

  n = await tabIle(/^Ada göre ara$/, 200, true)
  await p.keyboard.press('ControlOrMeta+A')
  await p.keyboard.type('güney')
  await kaydet(`Arama kutusuna dönüldü, "güney" arandı (${n} Shift+Tab)`, /^Ada göre ara$/)
  n = await tabIle(/Güney kapısı/, 20)
  await kaydet(`Listede başka kayıt (${n} Tab)`, /Güney kapısı/)
  await p.keyboard.press('Enter')
  await p.waitForTimeout(200)
  await kaydet('Kaydedilmemiş değişiklik uyarısı açıldı, odak "Bu kayıtta kal"da', /Bu kayıtta kal/)
  await p.keyboard.press('Escape')
  await p.waitForTimeout(200)
  await kaydet('Esc ile uyarı kapandı, odak listeye döndü', /Güney kapısı/)
  if (!/Kuzey kapısı/.test(await p.locator('.duzenlenen-baslik').textContent())) hatalar.push('Esc sonrası açık kayıt değişti')

  n = await tabIle(/^Kaydet$/, 300)
  await kaydet(`Yapışkan çubuktaki Kaydet (${n} Tab)`, /^Kaydet$/)
  await p.keyboard.press('Enter')
  await p.waitForTimeout(400)
  const mesaj = await p.locator('.duzenlenen-baslik + .basari-mesaji').textContent()
  const kapiTipi = await p.locator('.kriter-duzenleyici', { hasText: 'Kapı tipi' }).locator('.rozet').textContent()
  console.log(`   Kayıt mesajı: "${mesaj}", Kapı tipi rozeti: "${kapiTipi}"`)
  if (mesaj !== 'Kaydedildi.') hatalar.push('Kaydet sonrası "Kaydedildi." yok')
  if (!/Bilgi yok/.test(kapiTipi)) hatalar.push('Temizlenen alan kaydedilince "Bilgi yok" olmadı')
  await kaydet('Kayıttan sonra odak kayıt başlığında', /Düzenlenen giriş: ÖRNEK – Kuzey kapısı/)

  // ---------- Kriterler ve Filtreler sekmeleri ----------
  n = await tabIle(/^Kriterler$/, 400, true)
  await p.keyboard.press('Enter')
  await kaydet(`"Kriterler" sekmesi (${n} Shift+Tab + Enter)`, /^Kriterler$/)
  n = await tabIle(/^\+ Yeni kriter$/, 10)
  await p.keyboard.press('Enter')
  await p.waitForTimeout(200)
  await kaydet('Yeni kriter formu açıldı, odak form başlığında', /^Yeni kriter$/)
  n = await tabIle(/^Görünen ad$/, 5)
  await p.keyboard.type('Kapı kolu')
  const anahtar = await p.getByLabel('Anahtar (sistem adı)').inputValue()
  console.log(`   Otomatik anahtar: "${anahtar}"`)
  if (anahtar !== 'kapi_kolu') hatalar.push('Etiketten anahtar üretilmedi')
  n = await tabIle(/^Kaydet$/, 60)
  await p.keyboard.press('Enter')
  await p.waitForTimeout(300)
  await kaydet(`Kriter kaydedildi (${n} Tab + Enter), odak listede`, /Giriş kriterleri/)
  if (!/kaydedildi/.test(await p.locator('.tanim-yonetimi > .basari-mesaji').textContent())) hatalar.push('Kriter kaydedildi mesajı yok')

  n = await tabIle(/^Filtreler$/, 40, true)
  await p.keyboard.press('Enter')
  n = await tabIle(/^\+ Yeni filtre$/, 10)
  await p.keyboard.press('Enter')
  await p.waitForTimeout(200)
  await kaydet('Yeni filtre formu açıldı', /^Yeni filtre$/)
  n = await tabIle(/^Görünen ad$/, 5)
  await p.keyboard.type('Müzik yok')
  n = await tabIle(/^Kriter$/, 20)
  await p.keyboard.type('Arka')
  await kaydet(`Koşul kriteri klavyeyle seçildi (${n} Tab)`, /^Kriter$/)
  n = await tabIle(/^Yok$/, 5)
  await p.keyboard.press('Space')
  const onizleme = (await p.locator('.filtre-onizleme').textContent()).replace(/\s+/g, ' ')
  console.log(`   Önizleme: ${onizleme}`)
  if (!/mekânda Uygun/.test(onizleme)) hatalar.push('Filtre önizlemesi sayıları göstermiyor')
  n = await tabIle(/^Kaydet$/, 30)
  await p.keyboard.press('Enter')
  await p.waitForTimeout(300)
  const filtreMesaji = await p.locator('.tanim-yonetimi > .basari-mesaji').textContent()
  console.log(`   ${filtreMesaji}`)
  if (!/Müzik yok/.test(filtreMesaji)) hatalar.push('Filtre kaydedilmedi')
}

await tarayici.close()
if (hatalar.length) {
  console.log('\nHATALAR:\n' + hatalar.join('\n'))
  process.exit(1)
}
console.log('\nKlavye akışı tamam.')
