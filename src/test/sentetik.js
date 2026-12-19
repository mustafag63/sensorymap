// Ekran testleri için sentetik veri: her kural durumundan bir örnek (gerçek kampüs verisi değil).
import { ETIKETLER } from '../data/etiketler.js'
import { dizinOlustur } from '../lib/dizin.js'

const D = 'dogrulanmis'
const T = 'teyitsiz'
const alan = ([nesne_turu, nesne_id, alan_adi, deger, durum]) => ({
  nesne_turu, nesne_id, alan_adi, deger, durum, kaynak: 'ekip', guncelleme: '2026-12-03T10:00:00Z',
})

// Ayırt edilebilir dB değerleri: ekranda hiçbir biçimde (46,37 / 46.37) geçmemeli.
export const DB = { m1: '46.37', m2: '49.51', m3: '41.23' }

export const SENTETIK = {
  binalar: [
    { id: 1, ad: 'Doğrulanmamış Bina', enlem: 38.7, boylam: 35.4 },
    { id: 2, ad: 'Doğrulanmış Bina', enlem: 38.71, boylam: 35.41 },
  ],
  girisler: [
    { id: 11, bina_id: 1, ad: 'Doğrulanmamış kapı', enlem: 38.7, boylam: 35.4 },
    { id: 21, bina_id: 2, ad: 'Basamaksız kapı', enlem: 38.71, boylam: 35.41 },
    { id: 22, bina_id: 2, ad: 'Basamaklı kapı', enlem: 38.71, boylam: 35.41 },
  ],
  mekanlar: [
    { id: 1, bina_id: 1, ad: 'Sakin oda', tur: 'kutuphane', kat: 0 },
    { id: 2, bina_id: 2, ad: 'Sınır oda', tur: 'calisma_salonu', kat: 1 },
    { id: 3, bina_id: 2, ad: 'Doğrulanmamış oda', tur: 'kafe', kat: 0 },
  ],
  alanlar: [
    ['giris', 11, 'basamaksiz', 'var', T],
    ['giris', 11, 'kapi_genisligi_cm', '95', D],
    ['giris', 21, 'basamaksiz', 'var', D],
    ['giris', 21, 'kapi_genisligi_cm', '120', D],
    ['giris', 22, 'basamaksiz', 'yok', D],
    ['mekan', 1, 'gurultu_yogun', 'sessiz', D],
    ['mekan', 1, 'gurultu_yogun_db', DB.m1, D],
    ['mekan', 1, 'acik_floresan', 'yok', T],
    ['mekan', 2, 'gurultu_yogun', 'sessiz', D],
    ['mekan', 2, 'gurultu_yogun_db', DB.m2, D],
    ['mekan', 2, 'asansor_var', 'var', T],
    ['mekan', 2, 'asansor_calisiyor', 'evet', D],
    ['mekan', 2, 'asansor_tekerlekli', 'uygun_degil', D],
    ['mekan', 2, 'asansor_kapi_cm', '80', T],
    ['mekan', 3, 'gurultu_yogun', 'sessiz', T],
    ['mekan', 3, 'gurultu_yogun_db', DB.m3, T],
    ['mekan', 3, 'oturma', 'seyrek', D],
  ].map(alan),
  // Bir kişi "doğru" demiş, doğrulanmayı bekleyen değer (mekân 1, açıkta floresan: yok).
  topluluk: {
    alanlar: [{ nesne_turu: 'mekan', nesne_id: 1, alan_adi: 'acik_floresan', evet: 1, hayir: 0, benim: null, kendi: false }],
    anlik: [], etiketler: [], geri_bildirim: [],
  },
  etiketTanimlari: ETIKETLER,
}

export const dizin = () => dizinOlustur(structuredClone(SENTETIK))
