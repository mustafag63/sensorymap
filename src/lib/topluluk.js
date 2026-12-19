// Topluluk düzenlemesinin saf kuralları: hangi satır düzenlenir, hangi soru sorulur, "Buraya gittin mi?"
// cevabı hangi oya dönüşür, iyimser güncelleme. Son söz veritabanınındır (migration 20261219120000);
// burada yalnızca arayüz gösterilir / gizlenir. Eşleşme (eslesme.js) bu dosyayı kullanmaz.
import { girisleriSirala } from './girisSirasi.js'

const TARTISMA_ESIGI = 2

/** Sayfadaki bir satırın kimliği: aynı bilgi sayfada iki yerde olabilir (ör. Ortam ve Tüm bilgiler). */
export const satirAnahtari = (yer, nesne_turu, nesne_id, alan) => `${yer}|${nesne_turu}|${nesne_id}|${alan}`

// Ekip ölçümü varsa yoğun saat kategorisi kullanıcıya kapalıdır: eşleşme ölçüme bakar.
const ekipOlcumuVar = (alanAdi, nesne_turu, nesne_id, dizin) =>
  alanAdi === 'gurultu_yogun' && dizin.alan(nesne_turu, nesne_id, 'gurultu_yogun_db')?.deger != null

export function duzenlenebilirMi(kriter, nesne_turu, nesne_id, dizin) {
  return !!kriter?.duzenlenebilir && !ekipOlcumuVar(kriter.anahtar, nesne_turu, nesne_id, dizin)
}

/** Düzenlenebilen satırın anahtarı; değilse null (OzellikSatiri'nin `ac` değeri). */
export function dokunmaAnahtari(dizin, { yer, nesne_turu, nesne_id, kriter }) {
  return dizin.toplulukAcik && duzenlenebilirMi(kriter, nesne_turu, nesne_id, dizin) ? satirAnahtari(yer, nesne_turu, nesne_id, kriter.anahtar) : null
}

/**
 * Değerin altındaki soru: doğrulanmamış ve düzenlenebilir değerde "Bu bilgi doğru mu?"; ekibin
 * panelden düzenlemeye kapattığı kriterde "Bu bilgi yanlış mı?". Ölçümde (dB) ve boş değerde soru yok.
 * @returns {'dogru_mu' | 'yanlis_mi' | null}
 */
export function soruTuru(kriter, alan, dizin) {
  if (alan?.deger == null || kriter.yalnizEkip || kriter.kartta === false) return null
  if (ekipOlcumuVar(kriter.anahtar, alan.nesne_turu, alan.nesne_id, dizin)) return null
  if (!kriter.duzenlenebilir) return 'yanlis_mi'
  return alan.durum === 'teyitsiz' ? 'dogru_mu' : null
}

/** İki kişi "yanlış" dedi ve değer doğrulanmış değil. */
export function tartismaliMi(alan, dizin) {
  return alan?.durum === 'teyitsiz' && dizin.oylar(alan.nesne_turu, alan.nesne_id, alan.alan_adi).hayir >= TARTISMA_ESIGI
}

/** Düzenlemeyle yerini kaybeden doğrulanmış değer; şimdikiyle aynıysa yazılmaz. */
export function oncekiDogrulanmis(alan) {
  return alan?.durum === 'teyitsiz' && alan.onceki_deger != null && alan.onceki_deger !== alan.deger ? alan.onceki_deger : null
}

/** "Şimdi: …" satırı: son 2 saatte en çok söylenen (eşitlikte en yeni) cevap. Oy yoksa null. */
export function simdiki(mekanId, tur, dizin) {
  const [ilk] = [...dizin.anlikOylar(mekanId, tur)].sort((a, b) => b.kisi - a.kisi || b.son.localeCompare(a.son))
  return ilk ? { deger: ilk.deger, kisi: ilk.kisi } : null
}

// ---------- İyimser güncelleme: sunucu cevabı gelene kadar görünen hâl (veri → yeni veri) ----------

const ayniAlan = (x, h) => x.nesne_turu === h.nesne_turu && x.nesne_id === h.nesne_id && x.alan_adi === h.alan_adi
const yer = ({ nesne_turu, nesne_id, alan_adi }) => ({ nesne_turu, nesne_id, alan_adi })
const oylariYaz = (veri, h, oy) => ({
  ...veri,
  topluluk: { ...veri.topluluk, alanlar: [...veri.topluluk.alanlar.filter((x) => !ayniAlan(x, h)), { ...yer(h), ...oy }] },
})

export const duzenlemeYamasi = (h, deger) => (veri) => {
  const eski = veri.alanlar.find((a) => ayniAlan(a, h))
  const dogrulanmisti = eski?.durum === 'dogrulanmis'
  const simdi = new Date().toISOString()
  const yeni = {
    ...eski, ...yer(h), deger, durum: 'teyitsiz', kaynak: 'kullanici', guncelleme: simdi, olcum_zamani: null, olcum_cihazi: null,
    onceki_deger: dogrulanmisti ? eski.deger : (eski?.onceki_deger ?? null), onceki_tarih: dogrulanmisti ? eski.guncelleme : (eski?.onceki_tarih ?? null),
    surum: (eski?.surum ?? 0) + 1,
  }
  return oylariYaz({ ...veri, alanlar: [...veri.alanlar.filter((a) => a !== eski), yeni] }, h, { evet: 0, hayir: 0, benim: null, kendi: true })
}

// Yalnızca sayılar ve kendi oyum; "Doğrulandı"yı daima sunucu yazar.
export const oyYamasi = (h, evet) => (veri) => {
  const o = veri.topluluk.alanlar.find((x) => ayniAlan(x, h)) ?? { evet: 0, hayir: 0, benim: null, kendi: false }
  return oylariYaz(veri, h, {
    ...o, benim: evet,
    evet: o.evet - (o.benim === true) + evet,
    hayir: o.hayir - (o.benim === false) + !evet,
  })
}

export const anlikOyYamasi = (mekan_id, tur, deger) => (veri) => {
  const bu = (x) => x.mekan_id === mekan_id && x.tur === tur
  const liste = veri.topluluk.anlik
    .map((x) => (bu(x) && x.benim ? { ...x, benim: false, kisi: x.kisi - 1 } : x))
    .filter((x) => x.kisi > 0)
  const mevcut = liste.find((x) => bu(x) && x.deger === deger)
  const yeni = { mekan_id, tur, deger, kisi: (mevcut?.kisi ?? 0) + 1, son: new Date().toISOString(), benim: true }
  return { ...veri, topluluk: { ...veri.topluluk, anlik: [...liste.filter((x) => x !== mevcut), yeni] } }
}

export const etiketYamasi = ({ etiket, nesne_turu, nesne_id, secili }) => (veri) => {
  const bu = (x) => x.etiket === etiket && x.nesne_turu === nesne_turu && x.nesne_id === nesne_id
  const mevcut = veri.topluluk.etiketler.find(bu)
  const kisi = (mevcut?.kisi ?? 0) + (secili ? 1 : -1)
  const digerleri = veri.topluluk.etiketler.filter((x) => !bu(x))
  return {
    ...veri,
    topluluk: { ...veri.topluluk, etiketler: kisi > 0 ? [...digerleri, { etiket, nesne_turu, nesne_id, kisi, benim: secili }] : digerleri },
  }
}

// ---------- "Buraya gittin mi?" ----------

const TEMEL_SORULAR = [['giris', 'basamaksiz'], ['mekan', 'asansor_calisiyor'], ['mekan', 'acik_floresan'], ['mekan', 'oturma']]

function satir(nesne_turu, nesne_id, alan_adi, degerler, dizin) {
  const a = dizin.alan(nesne_turu, nesne_id, alan_adi)
  return {
    nesne_turu, nesne_id, alan_adi, surum: a?.surum ?? 0, deger: a?.deger ?? null,
    uyuyor: a?.deger != null && (!degerler || degerler.includes(a.deger)),
    secilebilir: duzenlenebilirMi(dizin.tanim.kriterBul(alan_adi), nesne_turu, nesne_id, dizin),
    ...dizin.oylar(nesne_turu, nesne_id, alan_adi),
  }
}

function ihtiyacSorusu(filtre, mekan, giris, dizin) {
  const girisMi = filtre.seviye === 'giris'
  if (girisMi && !giris) return null
  const alternatifler = filtre.kosullar.filter((alt) => !alt.some((k) => k.alan === 'kat'))
  const katYeter = filtre.kosullar.some((alt) => alt.every((k) => k.alan === 'kat' && k.degerler.includes(mekan.kat)))
  // Gürültü anlıktır; o "Şu an nasıl?" ile sorulur, kayıtlı yoğun saat bilgisine oy olmaz.
  const gurultu = filtre.olcum || alternatifler.flat().some((k) => k.alan.startsWith('gurultu_'))
  if (katYeter || gurultu || alternatifler.length === 0) return null
  const nesne = girisMi ? ['giris', giris.id] : ['mekan', mekan.id]
  const satirlar = alternatifler.map((alt) => alt.map((k) => satir(...nesne, k.alan, k.degerler, dizin)))
  const saglanan = satirlar.find((alt) => alt.every((s) => s.uyuyor))
  return {
    anahtar: filtre.anahtar, etiket: filtre.etiket, girisAdi: girisMi ? giris.ad : null, deger: null,
    satirlar: saglanan ?? satirlar[0], belirsiz: !saglanan && satirlar.length > 1,
  }
}

/** Seçili ihtiyaçların soruları; ihtiyaç yoksa değeri olan temel bilgiler ("Basamaksız giriş: Var"). */
export function ziyaretSorulari(mekan, filtreler, dizin) {
  const giris = girisleriSirala(dizin.girisleri(mekan.bina_id), dizin)[0]?.giris ?? null
  const sorular =
    filtreler.length > 0
      ? filtreler.map((a) => dizin.tanim.filtreBul(a)).filter(Boolean).map((f) => ihtiyacSorusu(f, mekan, giris, dizin))
      : TEMEL_SORULAR.map(([tur, alan]) => {
          const nesne = tur === 'giris' ? giris : mekan
          const kriter = dizin.tanim.kriterBul(alan)
          if (!nesne || !kriter || (alan === 'asansor_calisiyor' && mekan.kat === 0)) return null
          const s = satir(tur, nesne.id, alan, null, dizin)
          if (s.deger == null) return null
          return { anahtar: alan, etiket: kriter.etiket, girisAdi: tur === 'giris' ? giris.ad : null, deger: s.deger, satirlar: [s], belirsiz: false }
        })
  return sorular.filter((s) => s && [true, false].some((c) => ziyaretCevabi(s, c) !== null))
}

/**
 * Cevabın karşılığı. Görünen değer ihtiyacı karşılıyorsa Evet → "Evet" oyu, Hayır → son koşula "Hayır"
 * (asansörde yalnızca "çalışıyor mu"). Karşılamıyorsa tersi. Hangi bilginin yanlış olduğu belli değilse
 * ya da değer yoksa oy verilmez, seçim açılır. Kendi girdiğim değere oy verilmez.
 * @returns {{ oylar: Array<{ satir, evet: boolean }>, sec: object|null } | null}
 */
export function ziyaretCevabi(soru, evet) {
  const { satirlar, belirsiz } = soru
  const sonuc = (oylar, sec) => {
    const kalan = oylar.filter((o) => !o.satir.kendi)
    const acilan = sec?.secilebilir ? sec : null
    return kalan.length > 0 || acilan ? { oylar: kalan, sec: acilan } : null
  }
  const son = satirlar.at(-1)
  if (satirlar.every((s) => s.uyuyor)) return evet ? sonuc(satirlar.map((s) => ({ satir: s, evet: true })), null) : sonuc([{ satir: son, evet: false }], son)
  const uymayan = satirlar.find((s) => s.deger != null && !s.uyuyor)
  const bos = satirlar.find((s) => s.deger == null)
  if (!uymayan || (evet && belirsiz)) return sonuc([], uymayan ?? bos)
  return evet ? sonuc([{ satir: uymayan, evet: false }], uymayan) : sonuc([{ satir: uymayan, evet: true }], null)
}

/** Daha önce verdiğim cevap (oyumdan geri okunur): true / false / null. */
export function ziyaretCevabim({ satirlar }) {
  if (satirlar.every((s) => s.uyuyor)) return satirlar.at(-1).benim
  const uymayan = satirlar.find((s) => s.deger != null && !s.uyuyor)
  return uymayan?.benim == null ? null : !uymayan.benim
}
