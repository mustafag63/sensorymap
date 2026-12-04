// Yalnızca klavyeyle tam akış: filtre seç → sonuç listesi → kart → teyit et → Esc.
// Sonra ekip paneli (örnek veri modu): kayıt ara → aç → değer gir → temizle →
// kaydetmeden başka kayda geçme uyarısı → Esc → kaydet.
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

await p.keyboard.press('Tab')
await kaydet('İlk Tab: atlama bağlantısı', /İçeriğe geç/)

let n = await tabIle(/Açıkta floresan yok/)
await kaydet(`Filtre chip'ine ulaşıldı (${n} Tab)`, /Açıkta floresan yok/)
await p.keyboard.press('Space')
await p.waitForTimeout(100)
const chip = await kaydet('Space ile filtre seçildi', /Açıkta floresan yok/)
if (chip.basili !== 'true') hatalar.push('Filtre aria-pressed=true olmadı')

n = await tabIle(/^Liste$/)
await p.keyboard.press('Enter')
await kaydet(`Liste görünümüne geçildi (${n} Tab + Enter)`, /^Liste$/)

n = await tabIle(/ÖRNEK – Çalışma Salonu/)
await kaydet(`Sonuç listesindeki mekân linki (${n} Tab)`, /ÖRNEK – Çalışma Salonu/)
await p.keyboard.press('Enter')
await p.waitForTimeout(200)
await kaydet('Enter ile kart açıldı, odak kart başlığında', /^ÖRNEK – Çalışma Salonu$/)

n = await tabIle(/Bu bilgiyi teyit et/)
await kaydet(`"Teyit et" düğmesi (${n} Tab)`, /Bu bilgiyi teyit et/)
const satirOnce = await p.locator('.kriter-satiri', { hasText: 'Açıkta floresan' }).locator('.rozet').textContent()
await p.keyboard.press('Enter')
await p.waitForTimeout(300)
await kaydet('Enter ile teyit edildi, odak sonuç mesajında', /Teyidiniz kaydedildi/)
const satirSonra = await p.locator('.kriter-satiri', { hasText: 'Açıkta floresan' }).locator('.rozet').textContent()
console.log(`   Açıkta floresan durumu: "${satirOnce}" → "${satirSonra}"`)
if (!/Doğrulandı/.test(satirSonra)) hatalar.push('Teyit sonrası açıkta floresan bilgisi doğrulanmadı')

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

  n = await tabIle(/^Açık olduğu saatler$/, 120)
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
  if (!/Veri yok/.test(kapiTipi)) hatalar.push('Temizlenen alan kaydedilince "Veri yok" olmadı')
  await kaydet('Kayıttan sonra odak kayıt başlığında', /Düzenlenen giriş: ÖRNEK – Kuzey kapısı/)
}

await tarayici.close()
if (hatalar.length) {
  console.log('\nHATALAR:\n' + hatalar.join('\n'))
  process.exit(1)
}
console.log('\nKlavye akışı tamam.')
