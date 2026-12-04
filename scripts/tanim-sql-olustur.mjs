// Migration 20261204120000'deki iki otomatik bloğu src/data/kriterler.js'ten üretir:
//  1. ÖN DENETİM: mevcut alanlar/bildirimler satırlarını yeni kurallarla denetleyen değer listesi,
//  2. BAŞLANGIÇ TANIMLARI: kriter_tanimlari ve filtre_tanimlari INSERT'leri.
// Kullanım: npm run tanim-sql            → migration dosyasını günceller
//           npm run tanim-sql -- --denetle → yalnızca karşılaştırır (fark varsa çıkış kodu 1)
// src/lib/kriterler.test.js aynı karşılaştırmayı yapar.
import { readFileSync, writeFileSync } from 'node:fs'
import { tanimBloklari, bloklariYerlestir } from '../src/lib/tanimSql.js'

const DOSYA = new URL('../supabase/migrations/20261204120000_kriter_filtre_tanimlari.sql', import.meta.url)
const eski = readFileSync(DOSYA, 'utf8')
const yeni = bloklariYerlestir(eski, tanimBloklari())

if (process.argv.includes('--denetle')) {
  if (eski !== yeni) {
    console.error('Migration\'daki otomatik bloklar kriterler.js ile aynı değil. npm run tanim-sql çalıştırın.')
    process.exit(1)
  }
  console.log('Migration blokları kriterler.js ile aynı.')
} else {
  writeFileSync(DOSYA, yeni)
  console.log(eski === yeni ? 'Değişiklik yok.' : 'Migration blokları güncellendi.')
}
