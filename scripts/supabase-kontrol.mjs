import { readFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'

const env = {}
try {
  for (const satir of readFileSync('.env', 'utf8').split('\n')) {
    const m = satir.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/)
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
} catch {
  console.log('HATA  .env dosyası yok.')
  process.exit(1)
}
const url = env.VITE_SUPABASE_URL, key = env.VITE_SUPABASE_ANON_KEY
if (!url || url.includes('xxxxxxxx') || !key || key === 'your-anon-key') {
  console.log('HATA  .env içinde gerçek URL / anon key yok.')
  process.exit(1)
}
const sb = createClient(url, key, { auth: { persistSession: false } })
let hata = 0
const yaz = (ok, ad, ek = '') => { if (!ok) hata++; console.log(`${ok ? 'OK  ' : 'HATA'}  ${ad}${ek ? '  — ' + ek : ''}`) }
console.log(`Proje: ${url}\n`)

for (const t of ['binalar', 'girisler', 'mekanlar', 'alanlar', 'bildirimler', 'teyitler', 'hata_bildirimleri']) {
  const { count, error } = await sb.from(t).select('*', { count: 'exact', head: true })
  error ? yaz(false, `tablo ${t}`, error.message) : yaz(true, `tablo ${t}`, `${count ?? '?'} satır`)
}
// Topluluk düzenlemesi (migration 20261219120000). Yalnızca okuma ve reddedilmesi gereken denemeler.
{
  const { count, error } = await sb.from('etiket_tanimlari').select('*', { count: 'exact', head: true })
  yaz(!error, 'tablo etiket_tanimlari', error ? error.message : `${count ?? '?'} satır`)
}
// Aralıklar ve mekân türü (migration 20261219180000).
{
  const { data, error } = await sb.from('kriter_tanimlari').select('anahtar, kullanici_duzenleyebilir, hazir_secenekler').in('anahtar', ['esik_cm', 'mekan_turu'])
  const tamam = !error && data.length === 2 && data.every((k) => k.kullanici_duzenleyebilir) && data.some((k) => k.hazir_secenekler?.includes('<=1.3'))
  yaz(tamam, 'hazır seçenekler ve mekan_turu kriteri', tamam ? '' : (error?.message ?? '20261219180000 uygulanmamış'))
}
for (const f of ['bekleyen_bildirimler', 'ekip_mi', 'topluluk_ozeti']) {
  const { error } = await sb.rpc(f)
  yaz(!error, `fonksiyon ${f}()`, error?.message)
}
const { data: anon, error: anonHata } = await sb.auth.signInAnonymously()
yaz(!anonHata, 'anonymous sign-in', anonHata ? anonHata.message + ' (panelden açılmalı)' : '')
if (anon?.session) {
  const { error } = await sb.from('alanlar').insert({ nesne_turu: 'bina', nesne_id: -1, alan_adi: 'kontrol', durum: 'dogrulanmis' })
  yaz(!!error, 'RLS: anonim kullanıcı alanlar tablosuna yazamıyor', error ? '' : 'YAZABİLDİ, RLS sorunlu!')
  for (const t of ['duzenlemeler', 'oylar', 'oy_gecmisi', 'anlik_oylar', 'etiket_kayitlari', 'oturum_guven', 'hata_bildirimleri']) {
    const { data, error } = await sb.from(t).select('*').limit(1)
    yaz(!!error || data.length === 0, `RLS: anonim kullanıcı ${t} okuyamıyor`, error || data.length === 0 ? '' : 'OKUYABİLDİ, RLS sorunlu!')
  }
  for (const [f, p] of [['topluluk_kaydi_listesi', { p_nesne_turu: null, p_nesne_id: null, p_oturum: null, p_sinir: 1 }], ['topluluk_geri_al', { p_tur: 'duzenleme', p_id: -1 }], ['oturumu_geri_al', { p_oturum: 'yok' }]]) {
    const { error } = await sb.rpc(f, p)
    const dogru = !!error && error.code !== 'PGRST202'
    yaz(dogru, `yetki: ${f} yalnızca ekibe`, dogru ? '' : error ? 'fonksiyon yok' : 'ÇALIŞTI, yetki sorunlu!')
  }
  await sb.auth.signOut()
}
console.log(`\n${hata === 0 ? 'Bağlantı tamam.' : hata + ' sorun var.'}`)
process.exit(hata ? 1 : 0)
