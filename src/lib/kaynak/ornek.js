// Örnek veri kaynağı: Supabase bağlanana kadar her şey bellekte tutulur.
// Kurallar supabase/migrations/*_durum_fonksiyonlari.sql ile aynıdır.
// Topluluk düzenlemesi (düzenleme, oy, etiket, geri alma): ornekTopluluk.js ↔ migration 20261219120000.
// Kriter/filtre tanımları ve koruma kuralları migration 20261204120000 ile aynıdır (tanimKorumasi.js).
import { ornekVeri } from '../../data/ornekVeri.js'
import { FILTRELER, KRITERLER } from '../../data/kriterler.js'
import { METIN } from '../../sabitler.js'
import { tanimlarOlustur } from '../tanimlar.js'
import { filtreDenetle, islemTuru, kriterDenetle, degerSayaci } from '../tanimKorumasi.js'
import { etiketSatirdan, etiketSatira, filtreSatirdan, filtreSatira, kriterSatirdan, kriterSatira } from '../tanimDonustur.js'
import { toplulukKur } from './ornekTopluluk.js'

const db = structuredClone(ornekVeri)
const sonId = Object.fromEntries(Object.entries(db).map(([t, satirlar]) => [t, Math.max(0, ...satirlar.map((s) => s.id))]))
// Tanımlar veritabanındaki gibi satır biçiminden geçirilir (aynı varsayılanlar, aynı alanlar).
db.kriterTanimlari = KRITERLER.map((k) => kriterSatirdan(kriterSatira(k)))
db.filtreTanimlari = FILTRELER.map((f) => filtreSatirdan(filtreSatira(f)))
db.degisiklikKaydi = []
sonId.degisiklikKaydi = 0
const tanim = () => tanimlarOlustur({ kriterler: db.kriterTanimlari, filtreler: db.filtreTanimlari })
const yeniId = (tablo) => ++sonId[tablo]
const simdi = () => new Date().toISOString()
const kopya = (x) => structuredClone(x)
const hata = (anahtar) => new Error(METIN.hatalar[anahtar])

const KIMLIK_ANAHTARI = 'sensorymap.anonimKimlik'
let bellekteKimlik = null

function uuid() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID()
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
  })
}

// Tarayıcıya özel anonim kimlik; depolama kapalıysa (gizli pencere vb.) yalnızca bellekte.
function anonimKimlik() {
  try {
    let id = localStorage.getItem(KIMLIK_ANAHTARI)
    if (!id) {
      id = uuid()
      localStorage.setItem(KIMLIK_ANAHTARI, id)
    }
    return id
  } catch {
    bellekteKimlik ??= uuid()
    return bellekteKimlik
  }
}

function nesneVar(nesne_turu, nesne_id) {
  const tablo = nesne_turu === 'giris' ? db.girisler : nesne_turu === 'mekan' ? db.mekanlar : null
  return !!tablo?.some((x) => x.id === nesne_id)
}

function alanBul(nesne_turu, nesne_id, alan_adi) {
  return db.alanlar.find((a) => a.nesne_turu === nesne_turu && a.nesne_id === nesne_id && a.alan_adi === alan_adi)
}

const topluluk = toplulukKur({ db, yeniId: (t) => (sonId[t] = (sonId[t] ?? 0) + 1), anonimKimlik, hata, tanim, nesneVar, alanBul })

export async function verileriGetir() {
  return {
    binalar: kopya(db.binalar),
    girisler: kopya(db.girisler),
    mekanlar: kopya(db.mekanlar),
    alanlar: kopya(db.alanlar),
    topluluk: topluluk.ozet(),
    etiketTanimlari: kopya(db.etiketTanimlari),
    kriterTanimlari: kopya(db.kriterTanimlari),
    filtreTanimlari: kopya(db.filtreTanimlari),
    tanimTablolari: true,
  }
}

export const alanDuzenle = async (x) => topluluk.alanDuzenle(x)
export const duzenlemeGeriAl = async (id) => topluluk.duzenlemeGeriAl(id)
export const oyVer = async (x) => topluluk.oyVer(x)
export const anlikOyVer = async (x) => topluluk.anlikOyVer(x)
export const etiketSec = async (x) => topluluk.etiketSec(x)

export async function hataBildir({ nesne_turu, nesne_id, aciklama }) {
  const metin = (aciklama ?? '').trim()
  if (metin.length < 1 || metin.length > 1000) throw hata('aciklamaUzunlugu')
  if (!nesneVar(nesne_turu, nesne_id)) throw hata('kayitYok')
  db.hata_bildirimleri.push({ id: yeniId('hata_bildirimleri'), nesne_turu, nesne_id, aciklama: metin, tarih: simdi(), cozuldu: false })
}

// ---- Ekip paneli: örnek modda giriş gerekmez ----

export async function ekipOturumu() {
  return { girisYapildi: true, ekip: true, eposta: null }
}

export async function ekipGirisi() {}
export async function ekipCikisi() {}
export async function sifreDegistir() {
  throw new Error(METIN.panel.sifreDegisimi.ornekModu)
}

export async function kayitKaydet(tablo, kayit) {
  if (!['binalar', 'girisler', 'mekanlar'].includes(tablo)) throw hata('yetki')
  if (kayit.id) {
    const mevcut = db[tablo].find((x) => x.id === kayit.id)
    if (!mevcut) throw hata('kayitYok')
    Object.assign(mevcut, kayit)
    return kopya(mevcut)
  }
  const yeni = { ...kayit, id: yeniId(tablo), olusturma: simdi() }
  db[tablo].push(yeni)
  return kopya(yeni)
}

// Veritabanındaki ON DELETE CASCADE ve nesne_temizle() trigger'ının karşılığı:
// bina silinince girişleri ve mekânları, nesne silinince alanları, bildirimleri ve hata kayıtları gider.
function nesneyiTemizle(nesne_turu, nesne_id) {
  const bu = (x) => x.nesne_turu === nesne_turu && x.nesne_id === nesne_id
  const bildirimIdleri = new Set(db.bildirimler.filter(bu).map((b) => b.id))
  db.teyitler = db.teyitler.filter((t) => !bildirimIdleri.has(t.bildirim_id))
  for (const t of ['alanlar', 'bildirimler', 'hata_bildirimleri']) db[t] = db[t].filter((x) => !bu(x))
  topluluk.temizle(bu)
}

export async function kayitSil(tablo, id) {
  if (!['binalar', 'girisler', 'mekanlar'].includes(tablo)) throw hata('yetki')
  if (!db[tablo].some((x) => x.id === id)) throw hata('kayitYok')
  if (tablo === 'binalar') {
    for (const g of db.girisler.filter((x) => x.bina_id === id)) nesneyiTemizle('giris', g.id)
    for (const m of db.mekanlar.filter((x) => x.bina_id === id)) nesneyiTemizle('mekan', m.id)
    db.girisler = db.girisler.filter((x) => x.bina_id !== id)
    db.mekanlar = db.mekanlar.filter((x) => x.bina_id !== id)
  } else {
    nesneyiTemizle(tablo === 'girisler' ? 'giris' : 'mekan', id)
  }
  db[tablo] = db[tablo].filter((x) => x.id !== id)
}

export async function alanKaydet({ nesne_turu, nesne_id, alan_adi, deger, yerinde, olcum_zamani, olcum_cihazi }) {
  const bos = deger == null || deger === ''
  const t = tanim()
  const k = t.kriterBulTum(alan_adi)
  if (k && k.aktif === false) throw new Error(METIN.koruma.arsivliDeger(k.etiket))
  if (!bos && !t.gecerliDeger(nesne_turu, alan_adi, deger)) throw hata('gecersizDeger')
  topluluk.panelYaz({ nesne_turu, nesne_id, alan_adi }, {
    deger: bos ? null : deger,
    durum: bos ? 'veri_yok' : yerinde ? 'dogrulanmis' : 'teyitsiz',
    kaynak: bos ? null : 'ekip',
    olcum_zamani: bos ? null : (olcum_zamani ?? null),
    olcum_cihazi: bos ? null : (olcum_cihazi ?? null),
  })
}

export async function hataBildirimleriGetir() {
  return kopya([...db.hata_bildirimleri].sort((x, y) => y.tarih.localeCompare(x.tarih)))
}

export async function hataCozuldu(id) {
  const h = db.hata_bildirimleri.find((x) => x.id === id)
  if (!h) throw hata('kayitYok')
  h.cozuldu = true
}

// ---- Kriter ve filtre tanımları (ekip paneli). Silme yok; arşivleme aktif: false ile. ----

// Veritabanındaki degisiklik_kaydet() trigger'ının karşılığı.
function kaydet(tablo, liste, eski, yeni) {
  if (eski && JSON.stringify(eski) === JSON.stringify(yeni)) return // gerçek değişiklik yok
  const kayit = { id: yeniId('degisiklikKaydi'), tablo, anahtar: yeni.anahtar, islem: islemTuru(eski, yeni) }
  kayit.eski = eski ? kopya(eski) : null
  kayit.yeni = kopya(yeni)
  if (eski) Object.assign(eski, yeni)
  else liste.push(yeni)
  db.degisiklikKaydi.push({ ...kayit, eposta: null, tarih: simdi() })
}

function baglam() {
  return { kriterler: db.kriterTanimlari, filtreler: db.filtreTanimlari, degerSayisi: degerSayaci(db.alanlar, db.bildirimler) }
}

/** Kriter ekler ({ yeni: true }) ya da günceller. Supabase'de INSERT / UPDATE ayrımıyla aynı. */
export async function kriterKaydet(kriter, { yeni: ekle = false } = {}) {
  const yeni = kriterSatirdan(kriterSatira(kriter))
  const mevcut = db.kriterTanimlari.find((k) => k.anahtar === yeni.anahtar) ?? null
  if (!ekle && !mevcut) throw hata('kayitYok')
  const eski = ekle ? null : mevcut
  const sorun = kriterDenetle(eski, yeni, baglam())
  if (sorun) throw new Error(sorun)
  kaydet('kriter_tanimlari', db.kriterTanimlari, eski, yeni)
  return kopya(yeni)
}

/** Filtre ekler ({ yeni: true }) ya da günceller. */
export async function filtreKaydet(filtre, { yeni: ekle = false } = {}) {
  const yeni = filtreSatirdan(filtreSatira(filtre))
  const mevcut = db.filtreTanimlari.find((f) => f.anahtar === yeni.anahtar) ?? null
  if (!ekle && !mevcut) throw hata('kayitYok')
  const eski = ekle ? null : mevcut
  const sorun = filtreDenetle(eski, yeni, baglam())
  if (sorun) throw new Error(sorun)
  kaydet('filtre_tanimlari', db.filtreTanimlari, eski, yeni)
  return kopya(yeni)
}

/** Sıra değişikliği: [{ anahtar, sira }]. tur: 'kriter' | 'filtre'. */
export async function tanimlariSirala(tur, siralar) {
  const liste = tur === 'kriter' ? db.kriterTanimlari : db.filtreTanimlari
  for (const { anahtar, sira } of siralar) {
    const x = liste.find((y) => y.anahtar === anahtar)
    if (!x) throw hata('kayitYok')
    await (tur === 'kriter' ? kriterKaydet : filtreKaydet)({ ...x, sira })
  }
}

/** Etiket ekler ({ yeni: true }) ya da günceller; silme yok (etiket_tanim_kontrol ile aynı kurallar). */
export async function etiketKaydet(etiket, { yeni: ekle = false } = {}) {
  const yeni = etiketSatirdan(etiketSatira(etiket))
  const E = METIN.panel.etiketler.hata
  const mevcut = db.etiketTanimlari.find((e) => e.anahtar === yeni.anahtar) ?? null
  if (ekle && mevcut) throw new Error(METIN.koruma.anahtarVar(yeni.anahtar))
  if (!ekle && !mevcut) throw hata('kayitYok')
  if (mevcut && mevcut.nesne !== yeni.nesne) throw new Error(E.degismez)
  if (yeni.etiket.length < 1 || yeni.etiket.length > 60) throw new Error(E.uzunluk)
  const k = yeni.itiraz && tanim().kriterBul(yeni.itiraz.alan)
  if (yeni.itiraz && yeni.aktif && !(k?.nesne === yeni.nesne && k.secenekler?.some((s) => s.deger === yeni.itiraz.deger))) throw new Error(E.itiraz)
  kaydet('etiket_tanimlari', db.etiketTanimlari, mevcut, yeni)
  return kopya(yeni)
}

// ---- Topluluk kaydı (paneldeki "Son değişiklikler") ----
export const toplulukKaydi = async (x) => kopya(topluluk.kayitListesi(x))
export const toplulukGeriAl = async (tur, id) => topluluk.geriAl(tur, id)
export const oturumuGeriAl = async (kod) => topluluk.oturumuGeriAl(kod)

/** Son değişiklikler (yeniden eskiye). tablo: 'kriter_tanimlari' | 'filtre_tanimlari' | 'etiket_tanimlari' | undefined (hepsi). */
export async function degisiklikleriGetir({ tablo, sinir = 20 } = {}) {
  return kopya(
    db.degisiklikKaydi
      .filter((d) => !tablo || d.tablo === tablo)
      .sort((a, b) => b.id - a.id)
      .slice(0, sinir),
  )
}
