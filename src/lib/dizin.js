// Ham veriden hızlı arama yapısı kurar (saf fonksiyon; arayüz ve eşleşme motoru kullanır).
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
    alan: (nesne_turu, nesne_id, alan_adi) => alanMap.get(`${nesne_turu}:${nesne_id}:${alan_adi}`) ?? null,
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
