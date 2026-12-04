// Migration öncesi/sonrası karşılaştırması: kayıt sayıları, alan değerleri ve 8 filtrenin
// her mekândaki sonucu birebir aynı mı? Öncesi kriterler.js tanımlarıyla, sonrası veritabanındaki
// tanımlarla (kriter_tanimlari, filtre_tanimlari) hesaplanır.
// Kullanım: npm run filtre-karsilastir -- once.json sonra.json sonra-tanim.json
// (dökümler: supabase/kontrol/veri-dokumu.sql ve tanim-dokumu.sql)
import { readFileSync } from 'node:fs'
import { dizinOlustur } from '../src/lib/dizin.js'
import { filtreSonucu } from '../src/lib/eslesme.js'
import { VARSAYILAN_TANIMLAR, tanimlarOlustur } from '../src/lib/tanimlar.js'
import { filtreSatirdan, kriterSatirdan } from '../src/lib/tanimDonustur.js'

const [onceYolu, sonraYolu, tanimYolu] = process.argv.slice(2)
if (!tanimYolu) {
  console.error('Kullanım: npm run filtre-karsilastir -- once.json sonra.json sonra-tanim.json')
  process.exit(2)
}
// SQL Editor'dan kopyalanan çıktı { veri: {...} } ya da doğrudan nesne olabilir.
const oku = (yol, kok) => {
  const j = JSON.parse(readFileSync(yol, 'utf8'))
  return (Array.isArray(j) ? j[0] : j)[kok] ?? j
}
const once = oku(onceYolu, 'veri')
const sonra = oku(sonraYolu, 'veri')
const t = oku(tanimYolu, 'tanimlar')
const sonraTanim = tanimlarOlustur({
  kriterler: t.kriter_tanimlari.map(kriterSatirdan),
  filtreler: t.filtre_tanimlari.map(filtreSatirdan),
})

const hatalar = []
const sayilar = (v) => ({
  bina: v.binalar.length, giris: v.girisler.length, mekan: v.mekanlar.length, alan: v.alanlar.length,
  bildirim: Number(v.bildirimler_sayisi), teyit: Number(v.teyitler_sayisi), hata: Number(v.hata_bildirimleri_sayisi),
})
const so = sayilar(once)
const ss = sayilar(sonra)
console.log('Kayıt sayıları  önce:', JSON.stringify(so))
console.log('                sonra:', JSON.stringify(ss))
if (JSON.stringify(so) !== JSON.stringify(ss)) hatalar.push('Kayıt sayıları farklı')

const alanImza = (a) => `${a.nesne_turu}:${a.nesne_id}:${a.alan_adi}=${a.deger}|${a.durum}|${a.kaynak}|${a.olcum_zamani}|${a.olcum_cihazi}|${a.guncelleme}`
const ai = new Set(once.alanlar.map(alanImza))
const degisen = sonra.alanlar.filter((a) => !ai.has(alanImza(a)))
if (degisen.length || once.alanlar.length !== sonra.alanlar.length) hatalar.push(`${degisen.length} alan satırı değişmiş`)
else console.log(`Alan satırları birebir aynı (${once.alanlar.length}).`)

const onceAnahtarlar = VARSAYILAN_TANIMLAR.filtreler.map((f) => f.anahtar)
const sonraAnahtarlar = sonraTanim.filtreler.map((f) => f.anahtar)
if (onceAnahtarlar.join() !== sonraAnahtarlar.join()) hatalar.push(`Filtre listesi farklı: ${onceAnahtarlar} ↔ ${sonraAnahtarlar}`)

const dOnce = dizinOlustur(once)
const dSonra = dizinOlustur(sonra)
const tablo = {}
let karsilastirma = 0
for (const anahtar of onceAnahtarlar) {
  const fo = VARSAYILAN_TANIMLAR.filtreBul(anahtar)
  const fs = sonraTanim.filtreBul(anahtar)
  const say = { saglar: 0, eksik: 0, saglamaz: 0 }
  for (const m of dOnce.mekanlar) {
    const a = filtreSonucu(fo, m, dOnce)
    const b = fs ? filtreSonucu(fs, dSonra.mekan(m.id), dSonra) : null
    karsilastirma += 1
    say[a.sonuc] += 1
    if (!b || a.sonuc !== b.sonuc || a.durum !== b.durum) hatalar.push(`${anahtar} / ${m.ad}: ${a.sonuc} → ${b?.sonuc}`)
  }
  tablo[fo.etiket] = { 'Uygun': say.saglar, 'Bilgi eksik': say.eksik, 'Uygun değil': say.saglamaz }
}
console.table(tablo)
console.log(`${karsilastirma} filtre × mekân sonucu karşılaştırıldı.`)

if (hatalar.length) {
  console.log('\nFARKLAR:\n' + hatalar.join('\n'))
  process.exit(1)
}
console.log('Tüm sonuçlar migration öncesiyle birebir aynı.')
