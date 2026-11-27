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
for (const f of ['bekleyen_bildirimler', 'ekip_mi']) {
  const { error } = await sb.rpc(f)
  yaz(!error, `fonksiyon ${f}()`, error?.message)
}
const { data: anon, error: anonHata } = await sb.auth.signInAnonymously()
yaz(!anonHata, 'anonymous sign-in', anonHata ? anonHata.message + ' (panelden açılmalı)' : '')
if (anon?.session) {
  const { error } = await sb.from('alanlar').insert({ nesne_turu: 'bina', nesne_id: -1, alan_adi: 'kontrol', durum: 'dogrulanmis' })
  yaz(!!error, 'RLS: anonim kullanıcı alanlar tablosuna yazamıyor', error ? '' : 'YAZABİLDİ, RLS sorunlu!')
  await sb.auth.signOut()
}
console.log(`\n${hata === 0 ? 'Bağlantı tamam.' : hata + ' sorun var.'}`)
process.exit(hata ? 1 : 0)
