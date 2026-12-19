// "Bir şey mi fark ettin?" etiketlerinin başlangıç listesi: örnek modun kaynağı. Canlıda liste
// veritabanındadır (etiket_tanimlari) ve panelden yönetilir; migration 20261219120000 ile aynı olmalı
// (kriterler.test.js denetler). itiraz: etiket, o kriterin bu değerine "Hayır" oyu sayılır.
const e = (anahtar, etiket, nesne, itiraz = null) => ({ anahtar, etiket, nesne, itiraz })

export const ETIKETLER = [
  e('asansor_calismiyordu', 'Asansör çalışmıyordu', 'mekan', { alan: 'asansor_calisiyor', deger: 'evet' }),
  e('rampa_kapaliydi', 'Rampa kapalıydı', 'giris'),
  e('kapi_agirdi', 'Kapı ağırdı', 'giris', { alan: 'kapi_acilma', deger: 'kolay' }),
  e('giris_kapaliydi', 'Giriş kapalıydı', 'giris'),
  e('cok_kalabalikti', 'Çok kalabalıktı', 'mekan'),
  e('isik_rahatsiz_etti', 'Işık rahatsız ediciydi', 'mekan'),
  e('cok_gurultuluydu', 'Çok gürültülüydü', 'mekan'),
].map((x, i) => ({ ...x, aktif: true, sira: (i + 1) * 10 }))
