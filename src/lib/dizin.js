// Ham veriden hızlı arama yapısı kurar (saf fonksiyon; arayüz ve eşleşme motoru kullanır).
import { MEKAN_TURLERI } from '../data/kriterler.js'
import { VARSAYILAN_TANIMLAR, tanimlarOlustur } from './tanimlar.js'

function grupla(liste, anahtar) {
  const m = new Map()
  for (const x of liste) {
    if (!m.has(x[anahtar])) m.set(x[anahtar], [])
    m.get(x[anahtar]).push(x)
  }
  return m
}

/**
 * kriterTanimlari / filtreTanimlari (JS biçiminde) verilmezse kriterler.js varsayılanları kullanılır.
 * topluluk: topluluk_ozeti() sonucu; null → katkı özellikleri kapalı (migration uygulanmamış).
 * tanimTablolari: false → veritabanında tanım tabloları yok (migration uygulanmamış); panel düzenlemeyi kapatır.
 */
export function dizinOlustur({
  binalar = [], girisler = [], mekanlar = [], alanlar = [], topluluk = null, etiketTanimlari = [],
  kriterTanimlari, filtreTanimlari, tanimTablolari = true,
}) {
  const tanim = kriterTanimlari ? tanimlarOlustur({ kriterler: kriterTanimlari, filtreler: filtreTanimlari ?? [] }) : VARSAYILAN_TANIMLAR
  const alanMap = new Map(alanlar.map((a) => [`${a.nesne_turu}:${a.nesne_id}:${a.alan_adi}`, a]))
  const binaMap = new Map(binalar.map((b) => [b.id, b]))
  const mekanMap = new Map(mekanlar.map((m) => [m.id, m]))
  const girisMap = new Map(girisler.map((g) => [g.id, g]))
  const binaGirisleri = grupla(girisler, 'bina_id')
  const binaMekanlari = grupla(mekanlar, 'bina_id')

  // Tür satırı olmayan mekânda mekanlar.tur geçerlidir (ekip girdi, doğrulanmış).
  const turAlani = (id) => {
    const m = mekanMap.get(id)
    return m?.tur ? { nesne_turu: 'mekan', nesne_id: id, alan_adi: 'mekan_turu', deger: m.tur, durum: 'dogrulanmis', kaynak: 'ekip', guncelleme: m.olusturma ?? null, surum: 0 } : null
  }
  const alan = (nesne_turu, nesne_id, alan_adi) => {
    const satir = alanMap.get(`${nesne_turu}:${nesne_id}:${alan_adi}`) ?? null
    if (alan_adi !== 'mekan_turu' || satir?.deger != null) return satir
    const t = turAlani(nesne_id)
    return t && { ...t, surum: satir?.surum ?? 0 }
  }
  const mekanTuru = (mekan) => alan('mekan', mekan.id, 'mekan_turu')?.deger ?? mekan.tur
  // Tanım tablosu eskiyse (mekan_turu yoksa) varsayılan adlar kullanılır.
  const mekanTuruEtiketi = (mekan) => {
    const tur = mekanTuru(mekan)
    return (tanim.kriterBulTum('mekan_turu')?.secenekler ?? MEKAN_TURLERI).find((t) => t.deger === tur)?.etiket ?? tur
  }
  const oyMap = new Map((topluluk?.alanlar ?? []).map((x) => [`${x.nesne_turu}:${x.nesne_id}:${x.alan_adi}`, x]))

  return {
    tanim,
    tanimTablolari,
    alanlar,
    binalar,
    girisler,
    mekanlar,
    toplulukAcik: topluluk != null,
    etiketTanimlari,
    giris: (id) => girisMap.get(id) ?? null,
    bina: (id) => binaMap.get(id) ?? null,
    mekan: (id) => mekanMap.get(id) ?? null,
    /** Satır yoksa null döner; çağıran bunu "veri_yok" sayar. */
    alan,
    mekanTuru,
    mekanTuruEtiketi,
    girisleri: (binaId) => binaGirisleri.get(binaId) ?? [],
    mekanlari: (binaId) => binaMekanlari.get(binaId) ?? [],
    /** Görünen değere verilen oylar. benim: kendi oyum (true / false / null); kendi: değeri ben girdim. */
    oylar: (nesne_turu, nesne_id, alan_adi) => oyMap.get(`${nesne_turu}:${nesne_id}:${alan_adi}`) ?? { evet: 0, hayir: 0, benim: null, kendi: false },
    anlikOylar: (mekanId, tur) => (topluluk?.anlik ?? []).filter((x) => x.mekan_id === mekanId && x.tur === tur),
    etiketSayilari: (nesne_turu, nesne_id) => (topluluk?.etiketler ?? []).filter((x) => x.nesne_turu === nesne_turu && x.nesne_id === nesne_id),
    geriBildirimSayisi: (mekanId) => topluluk?.geri_bildirim?.find((x) => x.mekan_id === mekanId)?.kisi ?? 0,
  }
}

export const durumu = (alan) => alan?.durum ?? 'veri_yok'

/**
 * Ekip ölçümü (gurultu_yogun_db) hâlâ geçerli mi? En yeni bilgi geçerlidir: kullanıcı ölçümden sonra
 * gürültü kategorisini değiştirdiyse (ya da "Şu an nasıl?" cevabı verdiyse) kategori esas alınır.
 */
export function olcumGecerli(kategori, olcum) {
  if (olcum?.deger == null) return false
  if (kategori?.deger == null) return true
  const zaman = (a) => Date.parse(a.olcum_zamani ?? a.guncelleme ?? 0) || 0
  return zaman(olcum) >= zaman(kategori)
}
