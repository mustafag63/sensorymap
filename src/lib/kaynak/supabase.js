// Supabase kaynağı. Düzenleme, oy ve durum hesabı veritabanı fonksiyonlarındadır
// (migration 20261219120000); burada yalnızca okuma, çağrı ve hata metni çevirisi var.
import { createClient } from '@supabase/supabase-js'
import { METIN } from '../../sabitler.js'
import { etiketSatirdan, etiketSatira, filtreSatirdan, filtreSatira, kriterSatirdan, kriterSatira } from '../tanimDonustur.js'
import { captchaToken } from '../turnstile.js'

const supabase = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY)

function cevir(error) {
  const m = error?.message ?? ''
  const h = METIN.hatalar
  if (m.includes('bulunamadı')) return new Error(h.kayitYok)
  if (m.includes('row-level security') || error?.code === '42501') return new Error(h.yetki)
  if (m.includes('check constraint') || m.startsWith('Geçersiz değer')) return new Error(h.gecersizDeger)
  return new Error(m || h.bilinmeyen)
}

async function sonuc(sorgu) {
  const { data, error } = await sorgu
  if (error) throw cevir(error)
  return data
}

let oturumSozu = null
// Anonim kimlik yalnızca yazma işlemlerinden önce açılır; salt gezinti hesap oluşturmaz.
async function anonimOturum() {
  const { data } = await supabase.auth.getSession()
  if (data.session) return data.session.user.id
  // Aynı anda iki katkı iki ayrı kimlik açmasın.
  oturumSozu ??= (async () => {
    const token = await captchaToken()
    const { data: giris, error } = await supabase.auth.signInAnonymously(token ? { options: { captchaToken: token } } : undefined)
    if (error) throw new Error(error.status === 429 ? METIN.hatalar.kimlikSiniri : METIN.hatalar.kimlik)
    return giris.user.id
  })()
  try {
    return await oturumSozu
  } catch (e) {
    throw e.message === 'turnstile' ? new Error(METIN.hatalar.kimlik) : e
  } finally {
    oturumSozu = null
  }
}

// Tanım tabloları yoksa (migration 20261204120000 henüz uygulanmamış) site kriterler.js
// varsayılanlarıyla eskisi gibi çalışır; panel tanım düzenlemeyi kapatır.
const tabloYok = (e) => e && (e.code === '42P01' || e.code === 'PGRST205' || /does not exist|schema cache/i.test(e.message ?? ''))

async function tanimlariGetir() {
  const [k, f] = await Promise.all([
    supabase.from('kriter_tanimlari').select('*').order('sira').order('anahtar'),
    supabase.from('filtre_tanimlari').select('*').order('sira').order('anahtar'),
  ])
  if (tabloYok(k.error) || tabloYok(f.error)) return { tanimTablolari: false }
  if (k.error) throw cevir(k.error)
  if (f.error) throw cevir(f.error)
  return { kriterTanimlari: k.data.map(kriterSatirdan), filtreTanimlari: f.data.map(filtreSatirdan), tanimTablolari: true }
}

// Topluluk fonksiyonları yoksa (migration 20261219120000 uygulanmamış) sayfa salt okunur çalışır.
async function toplulukGetir() {
  const [ozet, etiketler] = await Promise.all([
    supabase.rpc('topluluk_ozeti'),
    supabase.from('etiket_tanimlari').select('*').order('sira').order('anahtar'),
  ])
  if (ozet.error?.code === 'PGRST202' || tabloYok(ozet.error) || tabloYok(etiketler.error)) return { topluluk: null, etiketTanimlari: [] }
  if (ozet.error) throw cevir(ozet.error)
  if (etiketler.error) throw cevir(etiketler.error)
  return { topluluk: ozet.data, etiketTanimlari: etiketler.data.map(etiketSatirdan) }
}

export async function verileriGetir() {
  const [binalar, girisler, mekanlar, alanlar, topluluk, tanimlar] = await Promise.all([
    sonuc(supabase.from('binalar').select('*').order('id')),
    sonuc(supabase.from('girisler').select('*').order('id')),
    sonuc(supabase.from('mekanlar').select('*').order('id')),
    sonuc(supabase.from('alanlar').select('*')),
    toplulukGetir(),
    tanimlariGetir(),
  ])
  return { binalar, girisler, mekanlar, alanlar, ...topluluk, ...tanimlar }
}

// ---- Topluluk: yazma yalnızca veritabanı fonksiyonlarıyla; istemci durum yazamaz (RLS) ----

async function katkiCagir(ad, parametreler) {
  await anonimOturum()
  return sonuc(supabase.rpc(ad, parametreler))
}

export const alanDuzenle = ({ nesne_turu, nesne_id, alan_adi, deger, surum }) =>
  katkiCagir('alan_duzenle', { p_nesne_turu: nesne_turu, p_nesne_id: nesne_id, p_alan: alan_adi, p_deger: deger, p_surum: surum ?? 0 })

export const duzenlemeGeriAl = (id) => katkiCagir('duzenleme_geri_al', { p_id: id })

export const oyVer = ({ nesne_turu, nesne_id, alan_adi, surum, evet, kaynak = 'dogru_mu', mekan_id = null }) =>
  katkiCagir('oy_ver', { p_nesne_turu: nesne_turu, p_nesne_id: nesne_id, p_alan: alan_adi, p_surum: surum, p_evet: evet, p_kaynak: kaynak, p_mekan_id: mekan_id })

export const anlikOyVer = ({ mekan_id, tur, deger, kaynak = 'elle' }) =>
  katkiCagir('anlik_oy_ver', { p_mekan_id: mekan_id, p_tur: tur, p_deger: deger, p_kaynak: kaynak })

export const etiketSec = ({ etiket, nesne_turu, nesne_id, mekan_id, secili }) =>
  katkiCagir('etiket_sec', { p_etiket: etiket, p_nesne_turu: nesne_turu, p_nesne_id: nesne_id, p_mekan_id: mekan_id, p_secili: secili })

export async function hataBildir({ nesne_turu, nesne_id, aciklama }) {
  await sonuc(supabase.from('hata_bildirimleri').insert({ nesne_turu, nesne_id, aciklama: aciklama.trim() }))
}

// ---- Ekip paneli ----

export async function ekipOturumu() {
  const { data } = await supabase.auth.getSession()
  const kullanici = data.session?.user
  if (!kullanici || kullanici.is_anonymous) return { girisYapildi: false, ekip: false, eposta: null }
  const ekip = await sonuc(supabase.rpc('ekip_mi'))
  return { girisYapildi: true, ekip: !!ekip, eposta: kullanici.email }
}

async function sifreyleGir(email, password) {
  const token = await captchaToken()
  return supabase.auth.signInWithPassword({ email, password, ...(token && { options: { captchaToken: token } }) })
}

export async function ekipGirisi(eposta, sifre) {
  const { error } = await sifreyleGir(eposta, sifre)
  if (error) throw new Error(METIN.panel.girisHatasi)
}

export async function ekipCikisi() {
  await supabase.auth.signOut()
}

// Önce mevcut şifre doğrulanır (açık kalmış bir oturumda başkası şifreyi değiştiremesin).
export async function sifreDegistir(mevcutSifre, yeniSifre) {
  const m = METIN.panel.sifreDegisimi
  const { data } = await supabase.auth.getSession()
  const eposta = data.session?.user?.email
  if (!eposta) throw new Error(METIN.hatalar.yetki)
  const dogrula = await sifreyleGir(eposta, mevcutSifre)
  if (dogrula.error) throw new Error(m.mevcutYanlis)
  const { error } = await supabase.auth.updateUser({ password: yeniSifre })
  if (!error) return
  if (error.code === 'same_password') throw new Error(m.ayni)
  if (error.code === 'weak_password') throw new Error(m.zayif)
  throw new Error(error.message || METIN.hatalar.bilinmeyen)
}

export async function kayitKaydet(tablo, kayit) {
  const { id, ...alanlar } = kayit
  const sorgu = id
    ? supabase.from(tablo).update(alanlar).eq('id', id)
    : supabase.from(tablo).insert(alanlar)
  return sonuc(sorgu.select().single())
}

// Bina silinince girişleri ve mekânları ON DELETE CASCADE ile, kriter değerleri,
// bildirimler ve hata kayıtları nesne_temizle() trigger'ıyla silinir.
export async function kayitSil(tablo, id) {
  const silinen = await sonuc(supabase.from(tablo).delete().eq('id', id).select('id'))
  if (!silinen?.length) throw new Error(METIN.hatalar.yetki)
}

export async function alanKaydet({ nesne_turu, nesne_id, alan_adi, deger, yerinde, olcum_zamani, olcum_cihazi }) {
  const bos = deger == null || deger === ''
  await sonuc(
    supabase.from('alanlar').upsert(
      {
        nesne_turu,
        nesne_id,
        alan_adi,
        deger: bos ? null : deger,
        durum: bos ? 'veri_yok' : yerinde ? 'dogrulanmis' : 'teyitsiz',
        kaynak: bos ? null : 'ekip',
        olcum_zamani: bos ? null : (olcum_zamani ?? null),
        olcum_cihazi: bos ? null : (olcum_cihazi ?? null),
        guncelleme: new Date().toISOString(),
      },
      { onConflict: 'nesne_turu,nesne_id,alan_adi' },
    ),
  )
}

export async function hataBildirimleriGetir() {
  return sonuc(supabase.from('hata_bildirimleri').select('*').order('tarih', { ascending: false }))
}

export async function hataCozuldu(id) {
  await sonuc(supabase.from('hata_bildirimleri').update({ cozuldu: true }).eq('id', id))
}

// ---- Kriter ve filtre tanımları. Koruma kuralları veritabanındaki trigger'larda
// (migration 20261204120000); hata mesajları Türkçe gelir ve olduğu gibi gösterilir.
// Silme yok: arşivleme aktif = false ile.

async function tanimYaz(tablo, satir, ekle) {
  const sorgu = ekle
    ? supabase.from(tablo).insert(satir)
    : supabase.from(tablo).update(satir).eq('anahtar', satir.anahtar)
  const veri = await sonuc(sorgu.select())
  if (!veri?.length) throw new Error(METIN.hatalar.yetki) // RLS: ekip değilse 0 satır
  return veri[0]
}

export async function kriterKaydet(kriter, { yeni = false } = {}) {
  return kriterSatirdan(await tanimYaz('kriter_tanimlari', kriterSatira(kriter), yeni))
}

export async function filtreKaydet(filtre, { yeni = false } = {}) {
  return filtreSatirdan(await tanimYaz('filtre_tanimlari', filtreSatira(filtre), yeni))
}

export async function etiketKaydet(etiket, { yeni = false } = {}) {
  return etiketSatirdan(await tanimYaz('etiket_tanimlari', etiketSatira(etiket), yeni))
}

export async function tanimlariSirala(tur, siralar) {
  const tablo = tur === 'kriter' ? 'kriter_tanimlari' : 'filtre_tanimlari'
  for (const { anahtar, sira } of siralar) {
    const veri = await sonuc(supabase.from(tablo).update({ sira }).eq('anahtar', anahtar).select('anahtar'))
    if (!veri?.length) throw new Error(METIN.hatalar.yetki)
  }
}

export async function degisiklikleriGetir({ tablo, sinir = 20 } = {}) {
  const satirlar = await sonuc(supabase.rpc('degisiklik_kaydi_listesi', { p_tablo: tablo ?? null, p_sinir: sinir }))
  const cevirici = (t) => ({ kriter_tanimlari: kriterSatirdan, filtre_tanimlari: filtreSatirdan, etiket_tanimlari: etiketSatirdan })[t]
  return satirlar.map((d) => ({
    ...d,
    eski: d.eski ? cevirici(d.tablo)(d.eski) : null,
    yeni: d.yeni ? cevirici(d.tablo)(d.yeni) : null,
  }))
}

// ---- Topluluk kaydı (paneldeki "Son değişiklikler") ----

export const toplulukKaydi = ({ nesne_turu = null, nesne_id = null, oturum = null, sinir = 100 } = {}) =>
  sonuc(supabase.rpc('topluluk_kaydi_listesi', { p_nesne_turu: nesne_turu, p_nesne_id: nesne_id, p_oturum: oturum, p_sinir: sinir }))

export const toplulukGeriAl = (tur, id) => sonuc(supabase.rpc('topluluk_geri_al', { p_tur: tur, p_id: id }))

export const oturumuGeriAl = (kod) => sonuc(supabase.rpc('oturumu_geri_al', { p_oturum: kod }))
