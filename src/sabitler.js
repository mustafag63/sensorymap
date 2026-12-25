import { METIN } from './metin/tr.js'

// Durum etiketleri ve arayüz metinleri (SPEC §3, §7). Etiket adları hocanın
// cevabına göre değişebilir; yalnızca bu dosya güncellenir.
// Kriter, seçenek ve filtre etiketleri src/data/kriterler.js içindedir.

// Bilginin güvenilirliği (K-1). ✓ kullanılmaz; her durumun kendi ikonu var (Ikon.jsx).
// Görünen her metinde tek kök: "doğrula" ("teyit" yalnızca kod ve veritabanı adlarında kalır).
export const DURUMLAR = {
  veri_yok: { anahtar: 'veri_yok', baslik: METIN.guven.veri_yok, etiket: METIN.guven.veri_yok, ikon: 'cizgi' },
  teyitsiz: { anahtar: 'teyitsiz', baslik: METIN.guven.teyitsiz, etiket: METIN.guven.teyitsiz, ikon: 'kumsaati' },
  dogrulanmis: { anahtar: 'dogrulanmis', baslik: METIN.guven.dogrulanmis, etiket: METIN.guven.dogrulanmis, ikon: 'muhur' },
}

// İhtiyaca uygunluk (K-1). ✓ yalnızca burada ve yalnızca "Uygun" için. Şekil gri tonlamada da ayırır.
// aciklama: durumun göründüğü her yerde tek cümle (Bilgi eksik ↔ Uygun değil farkı).
const U = METIN.uygunluk
export const SONUC_GRUPLARI = {
  uygun: { anahtar: 'uygun', baslik: U.uygun.ad, kisa: U.uygun.ad, ikon: '✓', sekil: 'daire', aciklama: U.uygun.aciklama },
  eksik: { anahtar: 'eksik', baslik: U.eksik.ad, kisa: U.eksik.ad, ikon: '?', sekil: 'kesikli', aciklama: U.eksik.aciklama },
  uygun_degil: {
    anahtar: 'uygun_degil', baslik: U.uygun_degil.ad, kisa: U.uygun_degil.ad, ikon: '✕', sekil: 'kare', aciklama: U.uygun_degil.aciklama,
  },
}

// Haritada bina işaretçisinden mekân/giriş işaretçilerine geçilen zoom (SPEC §5.1).
export const DETAY_ZOOM = 18

// Kart ve listedeki iki puan (src/lib/puan.js). Olumlu = koşul sağlanır; doğrulanmış ama
// sağlanmıyorsa olumsuz; doğrulanmamışsa eksik (eslesme.js filtreSonucu() kuralıyla).
// Koşullar varsayılan filtrelerden alındı (puan.test.js denetler); tek fark oturma: Orta da olumlu.
const kosul = (alan, ...degerler) => ({ alan, degerler })
export const PUAN_GRUPLARI = {
  fiziksel: {
    etiket: 'Fiziksel erişim',
    kisa: 'Fiziksel',
    ogeler: [
      // = "Rampa var" filtresi: rampa VEYA basamaksız giriş
      { anahtar: 'giris', seviye: 'giris', kosullar: [[kosul('rampa_var', 'var')], [kosul('basamaksiz', 'var')]] },
      // = "Asansörle ulaşılabilir": giriş katı VEYA (asansör var VE çalışıyor)
      { anahtar: 'kat', seviye: 'mekan', kosullar: [[kosul('kat', 0)], [kosul('asansor_var', 'var'), kosul('asansor_calisiyor', 'evet')]] },
    ],
  },
  duyusal: {
    etiket: 'Duyusal ortam',
    kisa: 'Duyusal',
    ogeler: [
      // = "Orta gürültü": Sessiz ya da Orta olumlu, Gürültülü olumsuz; doğrulanmış dB ölçümü esas (≤ 70)
      {
        anahtar: 'gurultu', seviye: 'mekan', kosullar: [[kosul('gurultu_yogun', 'sessiz', 'orta')]],
        olcum: { alan: 'gurultu_yogun_db', enFazla: 70, kapsayici: true },
      },
      // = "Açıkta floresan yok"
      { anahtar: 'isik', seviye: 'mekan', kosullar: [[kosul('acik_floresan', 'yok')]] },
      // "Seyrek oturma" filtresinden farklı: Seyrek VE Orta olumlu, Sık olumsuz (2026-12-11 kararı)
      { anahtar: 'oturma', seviye: 'mekan', kosullar: [[kosul('oturma', 'seyrek', 'orta')]] },
    ],
  },
}

export const PUAN_DURUMLARI = {
  uygun: { ikon: '✓', metin: 'Uygun' },
  eksik: { ikon: '?', metin: 'Bilgi eksik' },
  uygun_degil: { ikon: '✕', metin: 'Uygun değil' },
}

// Giriş konumları henüz yerinde düzeltilmedi (CONTEXT §5: tahmini). Düzeltilince false yapın;
// kartta yol tarifinin altındaki "konum yaklaşık" notu kalkar.
export const KONUMLAR_YAKLASIK = true

// Canlıdaki test amaçlı örnek veri uyarısı. Örnek veri şimdilik kalıyor (20 Aralık kararı); silinince
// (docs/topluluk-canliya-gecis.md, 2. adım) false yapın.
export const ORNEK_VERI_UYARISI = true

// Arayüz metinlerinin tamamı tek dosyada: src/metin/tr.js (SPEC §7). Buradan da dışa verilir.
export { METIN }

/** Tam tarih ve saat: "17 Aralık 2026, 14:32". Kartta her değerin ve ölçümün zamanı böyle yazılır. */
export function tamTarih(iso) {
  if (!iso) return null
  const d = new Date(iso)
  return `${d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}, ${d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}`
}

export function tarihMetni(iso) {
  if (!iso) return null
  return new Date(iso).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' })
}
