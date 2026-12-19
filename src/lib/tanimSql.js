// kriterler.js'deki başlangıç tanımlarından SQL üretir (scripts/tanim-sql-olustur.mjs ve testler kullanır).
import { FILTRELER, KRITERLER, SONRADAN_EKLENEN_KRITERLER } from '../data/kriterler.js'
import { filtreSatira, kriterSatira } from './tanimDonustur.js'

const SQL_SAYI = (v) => (v == null ? 'null' : String(v))
const SQL_METIN = (v) => (v == null ? 'null' : `'${String(v).replaceAll("'", "''")}'`)
const SQL_JSON = (v) => (v == null ? 'null' : `'${JSON.stringify(v).replaceAll("'", "''")}'::jsonb`)
const SQL_BOOL = (v) => (v ? 'true' : 'false')

const KRITER_SUTUNLARI = [
  ['anahtar', SQL_METIN], ['nesne', SQL_METIN], ['grup', SQL_METIN], ['etiket', SQL_METIN], ['aciklama', SQL_METIN],
  ['tip', SQL_METIN], ['secenekler', SQL_JSON], ['birim', SQL_METIN], ['uygun_en_az', SQL_SAYI], ['uygun_en_fazla', SQL_SAYI],
  ['bagli_alan', SQL_METIN], ['bagli_degerler', SQL_JSON], ['olcum', SQL_BOOL], ['yalniz_ekip', SQL_BOOL], ['kartta', SQL_BOOL],
  ['temel', SQL_BOOL], ['aktif', SQL_BOOL], ['sira', SQL_SAYI],
]
const FILTRE_SUTUNLARI = [
  ['anahtar', SQL_METIN], ['etiket', SQL_METIN], ['aciklama', SQL_METIN], ['seviye', SQL_METIN],
  ['kosullar', SQL_JSON], ['olcum', SQL_JSON], ['aktif', SQL_BOOL], ['sira', SQL_SAYI],
]

function ekle(tablo, sutunlar, satirlar) {
  const degerler = satirlar.map((s) => `  (${sutunlar.map(([ad, f]) => f(s[ad])).join(', ')})`).join(',\n')
  return `insert into public.${tablo} (${sutunlar.map(([ad]) => ad).join(', ')}) values\n${degerler};`
}

export function tanimBloklari({ kriterler = KRITERLER.filter((k) => !SONRADAN_EKLENEN_KRITERLER.includes(k.anahtar)), filtreler = FILTRELER } = {}) {
  const kSatirlari = kriterler.map(kriterSatira)
  const fSatirlari = filtreler.map(filtreSatira)

  // Ön denetim: (anahtar, nesne, tip, izinli seçenek değerleri, yalnız ekip)
  const onDenetim = kSatirlari
    .map((k) => {
      const izinli = k.secenekler ? `array[${k.secenekler.map((s) => SQL_METIN(s.deger)).join(', ')}]` : 'null::text[]'
      return `      (${SQL_METIN(k.anahtar)}, ${SQL_METIN(k.nesne)}, ${SQL_METIN(k.tip)}, ${izinli}, ${SQL_BOOL(k.yalniz_ekip)})`
    })
    .join(',\n')

  return {
    ON_DENETIM: onDenetim,
    BASLANGIC: `${ekle('kriter_tanimlari', KRITER_SUTUNLARI, kSatirlari)}\n\n${ekle('filtre_tanimlari', FILTRE_SUTUNLARI, fSatirlari)}`,
  }
}

/** Dosyadaki `-- >>> OTOMATİK: AD` ile `-- <<< OTOMATİK: AD` arasını bloklarla değiştirir. */
export function bloklariYerlestir(metin, bloklar) {
  let sonuc = metin
  for (const [ad, icerik] of Object.entries(bloklar)) {
    const bas = `-- >>> OTOMATİK: ${ad} (npm run tanim-sql; elle düzenlemeyin)\n`
    const son = `-- <<< OTOMATİK: ${ad}`
    const i = sonuc.indexOf(bas)
    const j = sonuc.indexOf(son)
    if (i < 0 || j < i) throw new Error(`${ad} bloğu bulunamadı`)
    sonuc = sonuc.slice(0, i + bas.length) + icerik + '\n' + sonuc.slice(j)
  }
  return sonuc
}
