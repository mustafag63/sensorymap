// Supabase kaynağı. Durum hesabı veritabanındaki trigger'larda yapılır;
// burada yalnızca okuma/ekleme ve hata metni çevirisi var.
import { createClient } from '@supabase/supabase-js'
import { METIN } from '../../sabitler.js'
import { filtreSatirdan, filtreSatira, kriterSatirdan, kriterSatira } from '../tanimDonustur.js'

const supabase = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY)

function cevir(error) {
  const m = error?.message ?? ''
  const h = METIN.hatalar
  if (m.includes('Kendi bildiriminizi')) return new Error(h.kendiTeyit)
  if (m.includes('zaten sonuçlandı')) return new Error(h.sonuclanmis)
  if (m.includes('bulunamadı')) return new Error(h.kayitYok)
  if (m.includes('teyitler_bildirim_id_anonim_id_key')) return new Error(h.ikinciTeyit)
  if (m.includes('row-level security') || error?.code === '42501') return new Error(h.yetki)
  if (m.includes('check constraint') || m.startsWith('Geçersiz değer')) return new Error(h.gecersizDeger)
  return new Error(m || h.bilinmeyen)
}

async function sonuc(sorgu) {
  const { data, error } = await sorgu
  if (error) throw cevir(error)
  return data
}

// Anonim kimlik yalnızca yazma işlemlerinden önce açılır; salt gezinti hesap oluşturmaz.
async function anonimOturum() {
  const { data } = await supabase.auth.getSession()
  if (data.session) return data.session.user.id
  const { data: giris, error } = await supabase.auth.signInAnonymously()
  if (error) throw new Error(METIN.hatalar.kimlik)
  return giris.user.id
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

export async function verileriGetir() {
  const [binalar, girisler, mekanlar, alanlar, bekleyenBildirimler, tanimlar] = await Promise.all([
    sonuc(supabase.from('binalar').select('*').order('id')),
    sonuc(supabase.from('girisler').select('*').order('id')),
    sonuc(supabase.from('mekanlar').select('*').order('id')),
    sonuc(supabase.from('alanlar').select('*')),
    sonuc(supabase.rpc('bekleyen_bildirimler')),
    tanimlariGetir(),
  ])
  return { binalar, girisler, mekanlar, alanlar, bekleyenBildirimler, ...tanimlar }
}

export async function bildirimGonder({ nesne_turu, nesne_id, alan_adi, deger }) {
  const anonim_id = await anonimOturum()
  await sonuc(supabase.from('bildirimler').insert({ nesne_turu, nesne_id, alan_adi, deger, anonim_id }))
}

export async function teyitEt(bildirimId) {
  const anonim_id = await anonimOturum()
  await sonuc(supabase.from('teyitler').insert({ bildirim_id: bildirimId, anonim_id }))
}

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

export async function ekipGirisi(eposta, sifre) {
  const { error } = await supabase.auth.signInWithPassword({ email: eposta, password: sifre })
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
  const dogrula = await supabase.auth.signInWithPassword({ email: eposta, password: mevcutSifre })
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

export async function tanimlariSirala(tur, siralar) {
  const tablo = tur === 'kriter' ? 'kriter_tanimlari' : 'filtre_tanimlari'
  for (const { anahtar, sira } of siralar) {
    const veri = await sonuc(supabase.from(tablo).update({ sira }).eq('anahtar', anahtar).select('anahtar'))
    if (!veri?.length) throw new Error(METIN.hatalar.yetki)
  }
}

export async function degisiklikleriGetir({ tablo, sinir = 20 } = {}) {
  const satirlar = await sonuc(supabase.rpc('degisiklik_kaydi_listesi', { p_tablo: tablo ?? null, p_sinir: sinir }))
  const cevirici = (t) => (t === 'kriter_tanimlari' ? kriterSatirdan : filtreSatirdan)
  return satirlar.map((d) => ({
    ...d,
    eski: d.eski ? cevirici(d.tablo)(d.eski) : null,
    yeni: d.yeni ? cevirici(d.tablo)(d.yeni) : null,
  }))
}
