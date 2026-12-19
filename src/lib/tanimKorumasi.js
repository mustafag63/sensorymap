// Kriter ve filtre tanımlarının bozulma koruması (saf).
// Veritabanında migration 20261204120000'deki trigger'lar AYNI kuralları zorlar; burası
// örnek veri modunda aynı davranışı sağlar ve panelde kilitli alanların nedenini gösterir.
// Tüm denetimler JS biçimindeki tanımlarla çalışır (bkz. tanimDonustur.js).
import { METIN } from '../sabitler.js'
import { ARALIK_DESENI } from './aralik.js'
import { SISTEM_KRITERLERI } from './tanimlar.js'

const M = METIN.koruma

export const ANAHTAR_DESENI = /^[a-z][a-z0-9_]{1,49}$/
export const SECENEK_DESENI = /^[a-z0-9_]{1,50}$/
const NESNELER = ['giris', 'mekan']
const GRUPLAR = ['fiziksel', 'duyusal']
const TIPLER = ['secim', 'sayi', 'metin']

const HARF = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' }

/** Etiketten anahtar: "Kapı tutamağı yüksekliği" → "kapi_tutamagi_yuksekligi". */
export function anahtarUret(etiket) {
  return String(etiket ?? '')
    .toLocaleLowerCase('tr-TR')
    .replace(/[çğıöşüâîû]/g, (c) => HARF[c])
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^[^a-z]+/, '')
    .replace(/_+$/, '')
    .slice(0, 50)
    .replace(/_+$/, '')
}

const etiketGecerli = (e) => typeof e === 'string' && e.trim().length >= 1 && e.trim().length <= 120
// Ad listeleri SQL'deki gibi sira, sonra anahtar sırasıyla yazılır (mesajlar birebir aynı olsun).
const siraIle = (a, b) => (a.sira ?? 0) - (b.sira ?? 0) || (a.anahtar < b.anahtar ? -1 : a.anahtar > b.anahtar ? 1 : 0)
const adlar = (liste) => [...liste].sort(siraIle).map((x) => `“${x.etiket}”`).join(', ')

/** Filtrenin kullandığı kriter anahtarları (koşullar + ölçüm kuralı). */
export function filtreninKriterleri(filtre) {
  const s = new Set(filtre.kosullar.flat().map((k) => k.alan))
  if (filtre.olcum?.alan) s.add(filtre.olcum.alan)
  s.delete('kat')
  return [...s]
}

/** Kriteri kullanan AKTİF filtreler. */
export function kriteriKullananFiltreler(anahtar, filtreler) {
  return filtreler.filter((f) => f.aktif !== false && filtreninKriterleri(f).includes(anahtar))
}

/** Bir seçenek değerini koşullarında kullanan aktif filtreler. */
function seceneğiKullananFiltreler(anahtar, deger, filtreler) {
  return filtreler.filter(
    (f) => f.aktif !== false && f.kosullar.flat().some((k) => k.alan === anahtar && k.degerler.includes(deger)),
  )
}

/** Bu kritere bağlı aktif kriterler (bagli.alan = anahtar). */
function bagliCocuklar(anahtar, kriterler) {
  return kriterler.filter((k) => k.aktif !== false && k.bagli?.alan === anahtar)
}

/**
 * Mevcut bir kriterin panelde kilitli alanları ve nedenleri (null = kilitsiz).
 * baglam: { filtreler: tüm filtreler, degerSayisi(anahtar, deger?) → sayı }
 */
export function kriterKilitleri(kriter, { filtreler, degerSayisi }) {
  const kullanan = kriteriKullananFiltreler(kriter.anahtar, filtreler)
  const sayi = degerSayisi(kriter.anahtar)
  const sistem = SISTEM_KRITERLERI.includes(kriter.anahtar)
  const yapi = sistem
    ? M.sistemDegismez(kriter.etiket)
    : kullanan.length
      ? M.filtredeDegismez(kriter.etiket, adlar(kullanan))
      : sayi > 0
        ? M.degerliDegismez(kriter.etiket, sayi)
        : null
  return {
    anahtar: M.anahtarDegismez,
    nesne: yapi,
    tip: yapi,
    arsiv: sistem ? M.sistemArsiv(kriter.etiket) : kullanan.length ? M.filtredeArsiv(kriter.etiket, adlar(kullanan)) : null,
    kullanan,
    degerSayisi: sayi,
  }
}

/**
 * Kriter ekleme/güncelleme denetimi. eski: null → yeni kriter.
 * baglam: { kriterler: tüm kriterler (arşiv dahil), filtreler: tüm filtreler, degerSayisi(anahtar, deger?) }
 * @returns {string|null} hata metni ya da null
 */
export function kriterDenetle(eski, yeni, { kriterler, filtreler, degerSayisi }) {
  if (!etiketGecerli(yeni.etiket)) return M.etiket
  if (!eski) {
    if (!ANAHTAR_DESENI.test(yeni.anahtar ?? '')) return M.anahtarBicimi
    if (kriterler.some((k) => k.anahtar === yeni.anahtar)) return M.anahtarVar(yeni.anahtar)
  } else if (eski.anahtar !== yeni.anahtar) {
    return M.anahtarDegismez
  }
  if (!NESNELER.includes(yeni.nesne) || !GRUPLAR.includes(yeni.grup) || !TIPLER.includes(yeni.tip)) return M.gecersizSecim

  if (yeni.tip === 'secim') {
    const sec = yeni.secenekler ?? []
    if (sec.length === 0) return M.secenekYok
    const gorulen = new Set()
    for (const s of sec) {
      if (!SECENEK_DESENI.test(s.deger ?? '')) return M.secenekBicimi(s.deger ?? '')
      if (!etiketGecerli(s.etiket)) return M.secenekEtiketi
      if (gorulen.has(s.deger)) return M.secenekTekrar(s.deger)
      gorulen.add(s.deger)
    }
  }
  if (yeni.uygun && (yeni.uygun.enAz != null || yeni.uygun.enFazla != null)) {
    if (yeni.tip !== 'sayi') return M.sinirTip
    if (yeni.uygun.enAz != null && yeni.uygun.enFazla != null && yeni.uygun.enAz > yeni.uygun.enFazla) return M.sinirSira
  }
  const hazir = yeni.hazirSecenekler
  if (hazir) {
    const bicim = (s) => (yeni.tip === 'sayi' ? ARALIK_DESENI.test(s) : s.trim().length >= 1 && s.length <= 200)
    if (yeni.tip === 'secim' || hazir.length < 2 || hazir.length > 6 || new Set(hazir).size !== hazir.length || !hazir.every(bicim)) return M.hazirSecenekler
  }
  if (yeni.bagli && yeni.aktif !== false) {
    const ust = kriterler.find((k) => k.anahtar === yeni.bagli.alan)
    const ustSecenekleri = (ust?.secenekler ?? []).map((s) => s.deger)
    if (
      !ust ||
      ust.anahtar === yeni.anahtar ||
      ust.aktif === false ||
      ust.nesne !== yeni.nesne ||
      ust.tip !== 'secim' ||
      !yeni.bagli.degerler?.length ||
      !yeni.bagli.degerler.every((d) => ustSecenekleri.includes(d))
    ) {
      return M.bagliGecersiz
    }
  }
  if (!eski) return null

  const kilit = kriterKilitleri(eski, { filtreler, degerSayisi })
  const yapiDegisti = eski.nesne !== yeni.nesne || eski.tip !== yeni.tip
  if (eski.aktif !== false && yeni.aktif === false) {
    if (kilit.arsiv) return kilit.arsiv
    const cocuklar = bagliCocuklar(eski.anahtar, kriterler)
    if (cocuklar.length) return M.bagliArsiv(eski.etiket, adlar(cocuklar))
  }
  if (yapiDegisti && kilit.nesne) return kilit.nesne

  if (eski.tip === 'secim' && yeni.tip === 'secim') {
    const kalan = new Set((yeni.secenekler ?? []).map((s) => s.deger))
    for (const { deger } of eski.secenekler ?? []) {
      if (kalan.has(deger)) continue
      const f = seceneğiKullananFiltreler(eski.anahtar, deger, filtreler)
      if (f.length) return M.secenekFiltrede(deger, adlar(f))
      const n = degerSayisi(eski.anahtar, deger)
      if (n > 0) return M.secenekKayitta(deger, n)
      const c = bagliCocuklar(eski.anahtar, kriterler).filter((k) => k.bagli.degerler.includes(deger))
      if (c.length) return M.secenekBagli(deger, adlar(c))
    }
  }
  return null
}

/**
 * Filtre ekleme/güncelleme denetimi. Arşivlenen (aktif: false) filtrenin koşulları denetlenmez.
 * baglam: { kriterler: tüm kriterler, filtreler: tüm filtreler }
 */
export function filtreDenetle(eski, yeni, { kriterler, filtreler }) {
  if (!etiketGecerli(yeni.etiket)) return M.etiket
  if (!eski) {
    if (!ANAHTAR_DESENI.test(yeni.anahtar ?? '')) return M.anahtarBicimi
    if (filtreler.some((f) => f.anahtar === yeni.anahtar)) return M.anahtarVar(yeni.anahtar)
  } else if (eski.anahtar !== yeni.anahtar) {
    return M.anahtarDegismez
  }
  if (!NESNELER.includes(yeni.seviye)) return M.seviye
  if (yeni.aktif === false) return null

  if (!yeni.kosullar?.length || yeni.kosullar.some((alt) => !alt.length)) return M.kosulYok
  for (const { alan, degerler } of yeni.kosullar.flat()) {
    if (!alan) return M.kosulKriterSec
    if (alan === 'kat') {
      const tamam = yeni.seviye === 'mekan' && degerler?.length && degerler.every((d) => Number.isInteger(d) && d >= -5 && d <= 50)
      if (!tamam) return M.katKosulu
      continue
    }
    const k = kriterler.find((x) => x.anahtar === alan && x.aktif !== false)
    if (!k) return M.kosulKriterYok(alan)
    if (k.nesne !== yeni.seviye) return M.kosulNesne(k.etiket, yeni.seviye)
    if (k.tip !== 'secim') return M.kosulTip(k.etiket)
    if (!degerler?.length) return M.kosulDegerYok(k.etiket)
    const izinli = k.secenekler.map((s) => s.deger)
    const yanlis = degerler.find((d) => !izinli.includes(d))
    if (yanlis !== undefined) return M.kosulDeger(yanlis, k.etiket)
  }
  if (yeni.olcum) {
    const k = kriterler.find((x) => x.anahtar === yeni.olcum.alan && x.aktif !== false)
    const n = yeni.olcum.enFazla
    if (yeni.seviye !== 'mekan' || !k || k.nesne !== 'mekan' || k.tip !== 'sayi' || typeof n !== 'number' || !(n >= 0 && n <= 999)) {
      return M.olcumGecersiz
    }
  }
  return null
}

/** Değişiklik kaydındaki işlem türü (veritabanındaki degisiklik_kaydet() ile aynı). */
export function islemTuru(eski, yeni) {
  if (!eski) return 'ekle'
  if (eski.aktif !== false && yeni.aktif === false) return 'arsivle'
  if (eski.aktif === false && yeni.aktif !== false) return 'geri_al'
  return 'guncelle'
}

/**
 * Bir nesne (alanlar + bildirimler) listesinde bir kriterin kaç kayıtta değeri var.
 * deger verilirse yalnızca o değer sayılır.
 */
export function degerSayaci(alanlar, bildirimler = []) {
  return (anahtar, deger) => {
    const uyar = (x) => x.alan_adi === anahtar && x.deger != null && (deger === undefined || x.deger === deger)
    return alanlar.filter(uyar).length + bildirimler.filter(uyar).length
  }
}

/** Seçenek adından değer: "Gün ışığı" → "gun_isigi" (rakamla başlayabilir: "1. kat" → "1_kat"). */
export function degerUret(etiket) {
  return anahtarUret(`x ${etiket}`).replace(/^x_?/, '')
}

/**
 * Bir grubu (aynı nesne + grup ya da tüm filtreler) yukarı/aşağı taşımak için sıra değişiklikleri.
 * liste: sira'ya göre sıralı; yon: -1 yukarı, +1 aşağı. Değişmesi gerekenleri [{ anahtar, sira }] döner.
 */
export function siraDegisimi(liste, anahtar, yon) {
  const i = liste.findIndex((x) => x.anahtar === anahtar)
  const j = i + yon
  if (i < 0 || j < 0 || j >= liste.length) return []
  const a = liste[i]
  const b = liste[j]
  if (a.sira !== b.sira) return [{ anahtar: a.anahtar, sira: b.sira }, { anahtar: b.anahtar, sira: a.sira }]
  // Eşit sıralar: grubu 10'ar aralıkla yeniden numarala
  const yeni = [...liste]
  ;[yeni[i], yeni[j]] = [yeni[j], yeni[i]]
  const taban = Math.min(...liste.map((x) => x.sira))
  return yeni.map((x, n) => ({ anahtar: x.anahtar, sira: taban + n * 10 })).filter((x, n) => x.sira !== yeni[n].sira || yeni[n] !== liste[n])
}
