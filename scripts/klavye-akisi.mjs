// Yalnızca klavyeyle tam akış: ihtiyaç seç → sonuç listesi (varsayılan) → kart → Tüm bilgiler → teyit et → Esc.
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

await p.goto(`${URL_KOK}/`)
await p.waitForLoadState('networkidle')

// Odak sırası: arama → ihtiyaçlar → Liste/Harita → sonuçlar (ilk sonuç bağlantısına kadar Tab).
{
  const sira = []
  for (let i = 0; i < 80; i++) {
    await p.keyboard.press('Tab')
    const o = await odak()
    sira.push(o)
    if (o.rol === 'a' && (await p.evaluate(() => document.activeElement.classList.contains('sonuc-link')))) break
  }
  const yer = (re) => sira.findIndex((o) => re.test(o.etiket))
  const [arama, ihtiyac, liste, sonuc] = [yer(/^Nereye gideceksin\?$/), yer(/^Basamaksız giriş/), yer(/^Liste$/), sira.length - 1]
  const dogru = arama >= 0 && arama < ihtiyac && ihtiyac < liste && liste < sonuc
  adim += 1
  console.log(`${dogru ? '✓' : '✗'} ${adim}. Odak sırası: arama (${arama}) → ihtiyaçlar (${ihtiyac}) → Liste (${liste}) → ilk sonuç (${sonuc})`)
  if (!dogru) hatalar.push(`Odak sırası yanlış: ${sira.map((o) => o.etiket).join(' | ')}`)
  const gorunmez = sira.filter((o) => !o.gorunur)
  if (gorunmez.length) hatalar.push(`Odak göstergesi olmayan öğeler: ${gorunmez.map((o) => o.etiket).join(', ')}`)
  await p.goto(`${URL_KOK}/`)
  await p.waitForLoadState('networkidle')
}

// Arama önerileri (ARIA combobox): yaz → ↓ ↓ → Enter kartı açar → Esc kartı kapatır, odak kutuya döner.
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
  await kaydet(`Enter ile öneri seçildi, kart açıldı (${yol.pathname})`, new RegExp(`^${hedef.split(' · ')[0].replace(/[()]/g, '.')}`))
  if (!/^\/mekan\/\d+$/.test(yol.pathname) || yol.searchParams.get('q') !== 'kütüp') hatalar.push(`Öneri seçimi kartı açmadı ya da ?q= düştü: ${yol.pathname}${yol.search}`)
  await p.keyboard.press('Escape')
  await p.waitForTimeout(200)
  await kaydet('Esc ile kart kapandı, odak arama kutusuna döndü', /^Nereye gideceksin\?$/)

  // Bina önerisi → bina paneli (K-4): odak başlıkta, sayfa başlığı bina adı; Esc → odak aramaya döner.
  await p.locator('#arama-kutusu').fill('')
  await p.keyboard.type('Ana Bina')
  await p.waitForTimeout(300)
  const binaOnerisi = await p.evaluate(() => [...document.querySelectorAll('[role="option"]')].findIndex((o) => /Ana Bina$/.test(o.textContent.trim()) && !o.textContent.includes('·')))
  for (let i = 0; i <= binaOnerisi; i++) await p.keyboard.press('ArrowDown')
  await p.keyboard.press('Enter')
  await p.waitForTimeout(300)
  const binaYol = new URL(p.url())
  await kaydet(`Bina önerisi Enter → bina paneli (${binaYol.pathname})`, /^ÖRNEK – Ana Bina$/)
  if (!/^\/bina\/\d+$/.test(binaYol.pathname)) hatalar.push(`Bina önerisi bina panelini açmadı: ${binaYol.pathname}`)
  const baslik = await p.title()
  if (!baslik.startsWith('ÖRNEK – Ana Bina')) hatalar.push(`Bina panelinde sayfa başlığı bina adı değil: ${baslik}`)
  await p.keyboard.press('Escape')
  await p.waitForTimeout(200)
  await kaydet('Esc ile bina paneli kapandı, odak arama kutusuna döndü', /^Nereye gideceksin\?$/)

  // Tarayıcının geri tuşu paneli kapatır.
  await p.keyboard.press('ArrowDown')
  await p.keyboard.press('Enter')
  await p.waitForTimeout(300)
  await p.goBack()
  await p.waitForTimeout(300)
  if (await p.locator('.mekan-karti').count()) hatalar.push('Geri tuşu paneli kapatmadı')
  else console.log('✓ Geri tuşu paneli kapattı')

  await p.goto(`${URL_KOK}/`)
  await p.waitForLoadState('networkidle')
}

await p.keyboard.press('Tab')
await kaydet('İlk Tab: atlama bağlantısı', /İçeriğe geç/)

n = await tabIle(/Açıkta floresan yok/)
await kaydet(`İhtiyaç düğmesine ulaşıldı (${n} Tab)`, /Açıkta floresan yok/)
await p.keyboard.press('Space')
await p.waitForTimeout(100)
const chip = await kaydet('Space ile ihtiyaç seçildi', /Açıkta floresan yok/)
if (chip.basili !== 'true') hatalar.push('Filtre aria-pressed=true olmadı')

n = await tabIle(/^Liste$/)
await p.keyboard.press('Enter')
await p.waitForTimeout(100)
const liste = await kaydet(`Liste görünümü seçili (${n} Tab + Enter)`, /^Liste$/)
if (liste.basili !== 'true') hatalar.push('Liste varsayılan görünüm değil')

n = await tabIle(/ÖRNEK – Çalışma Salonu/)
await kaydet(`Sonuç listesindeki mekân linki (${n} Tab)`, /ÖRNEK – Çalışma Salonu/)
await p.keyboard.press('Enter')
await p.waitForTimeout(200)
await kaydet('Enter ile kart açıldı, odak kart başlığında', /^ÖRNEK – Çalışma Salonu, ÖRNEK – Ana Bina$/)

n = await tabIle(/Tüm bilgiler \(\d+\)/)
await p.keyboard.press('Enter')
const tum = await kaydet(`Katlı "Tüm bilgiler" Enter ile açıldı (${n} Tab)`, /Tüm bilgiler/)
if ((await p.locator('.tum-bilgiler-dugmesi').getAttribute('aria-expanded')) !== 'true') hatalar.push(`"Tüm bilgiler" açılmadı: ${tum.etiket}`)

n = await tabIle(/Bu bilgiyi doğrula/)
await kaydet(`"Doğrula" düğmesi (${n} Tab)`, /Bu bilgiyi doğrula/)
const satirOnce = await p.locator('.kriter-satiri', { hasText: 'Açıkta floresan' }).locator('.rozet').textContent()
await p.keyboard.press('Enter')
await p.waitForTimeout(300)
await kaydet('Enter ile doğrulandı, odak sonuç mesajında', /Doğrulamanız kaydedildi/)
const satirSonra = await p.locator('.kriter-satiri', { hasText: 'Açıkta floresan' }).locator('.rozet').textContent()
console.log(`   Açıkta floresan durumu: "${satirOnce}" → "${satirSonra}"`)
if (!/Doğrulandı/.test(satirSonra)) hatalar.push('Doğrulama sonrası açıkta floresan bilgisi doğrulanmadı')

await p.keyboard.press('Escape')
await p.waitForTimeout(200)
await kaydet('Esc ile kart kapandı, odak listedeki linke döndü', /ÖRNEK – Çalışma Salonu/)
if (!new URL(p.url()).searchParams.get('f')) hatalar.push('Kart kapanınca filtre URL’den düştü')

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
