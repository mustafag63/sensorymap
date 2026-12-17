// Durum etiketleri ve arayüz metinleri (SPEC §3, §7). Etiket adları hocanın
// cevabına göre değişebilir; yalnızca bu dosya güncellenir.
// Kriter, seçenek ve filtre etiketleri src/data/kriterler.js içindedir.

// Bilginin güvenilirliği (K-1). ✓ kullanılmaz; her durumun kendi ikonu var (Ikon.jsx).
// Görünen her metinde tek kök: "doğrula" ("teyit" yalnızca kod ve veritabanı adlarında kalır).
export const DURUMLAR = {
  veri_yok: { anahtar: 'veri_yok', baslik: 'Bilgi yok', etiket: 'Bilgi yok', ikon: 'cizgi' },
  teyitsiz: { anahtar: 'teyitsiz', baslik: 'Doğrulanmadı', etiket: 'Doğrulanmadı', ikon: 'kumsaati' },
  dogrulanmis: { anahtar: 'dogrulanmis', baslik: 'Doğrulandı', etiket: 'Doğrulandı', ikon: 'muhur' },
}

// İhtiyaca uygunluk (K-1). ✓ yalnızca burada ve yalnızca "Uygun" için. Şekil gri tonlamada da ayırır.
// aciklama: durumun göründüğü her yerde tek cümle (Bilgi eksik ↔ Uygun değil farkı).
export const SONUC_GRUPLARI = {
  uygun: {
    anahtar: 'uygun', baslik: 'Uygun', kisa: 'Uygun', ikon: '✓', sekil: 'daire',
    aciklama: 'Seçtiğin ihtiyaçların hepsi doğrulanmış bilgiyle karşılanıyor.',
  },
  eksik: {
    anahtar: 'eksik', baslik: 'Bilgi eksik', kisa: 'Bilgi eksik', ikon: '?', sekil: 'kesikli',
    aciklama: 'En az bir ihtiyaç için doğrulanmış bilgi yok; uygun da olabilir, olmayabilir de.',
  },
  uygun_degil: {
    anahtar: 'uygun_degil', baslik: 'Uygun değil', kisa: 'Uygun değil', ikon: '✗', sekil: 'kare',
    aciklama: 'Doğrulanmış bilgiye göre seçtiğin ihtiyaçlardan en az biri karşılanmıyor.',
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
  uygun_degil: { ikon: '✗', metin: 'Uygun değil' },
}

// Giriş konumları henüz yerinde düzeltilmedi (CONTEXT §5: tahmini). Düzeltilince false yapın;
// kartta yol tarifinin altındaki "konum yaklaşık" notu kalkar.
export const KONUMLAR_YAKLASIK = true

// GEÇİCİ: canlı veritabanında test amaçlı örnek veri var (supabase/kontrol/ornek-veri-ekle.sql).
// Örnek veri silinince (ornek-veri-sil.sql) false yapın; sitenin üstündeki uyarı kalkar.
export const ORNEK_VERI_UYARISI = true

export const METIN = {
  uygulamaAdi: 'SensoryMap',
  sayfaBasligi: 'SensoryMap – AGÜ Sümer Kampüsü Erişilebilirlik Haritası',
  icerigeGec: 'İçeriğe geç',
  menu: { harita: 'Mekânlar', hakkinda: 'Hakkında', gizlilik: 'Gizlilik', panel: 'Ekip paneli', anaMenu: 'Ana menü', menu: 'Menü' },
  ornekVeriModu: 'Örnek veri modu: gösterilen mekânlar gerçek değildir.',
  gizlilikNotu: 'İsim, e-posta ya da ses kaydı toplanmaz.',
  ornekVeriUyarisi: 'Bazı bilgiler örnek veridir.',
  ornekVeriAyrinti: 'Ayrıntı',
  ornekVeriAciklama:
    'Sitenin dolu hâlini görebilmek için bazı mekânlara test amaçlı, varsayımsal bilgiler girildi. Gerçek ölçümler girilince bu bilgiler silinecek ve bu not kalkacak. Kararını yalnızca bu bilgilere dayandırma.',
  ornekVeriBolgesi: 'Örnek veri uyarısı',
  yukleniyor: 'Yükleniyor…',
  veriHatasi: 'Veriler yüklenemedi. Sayfayı yenileyip tekrar deneyin.',
  kaydedildi: 'Kaydedildi.',
  islemHatasi: 'İşlem tamamlanamadı',

  harita: {
    bolgeEtiketi: 'Kampüs haritası',
    yakinlastir: 'Yakınlaştır',
    uzaklastir: 'Uzaklaştır',
    mekanSayisi: (n) => `${n} mekân`,
    katListesi: 'Kat kat mekânlar',
    kat: (k) => (k === 0 ? 'Giriş katı' : k > 0 ? `${k}. kat` : `Bodrum ${-k}`),
    giris: 'Giriş',
    basamaksiz: 'Basamaksız',
    onerilen: 'Önerilen',
    lejant: 'Harita işaretleri',
    lejantNot: 'İhtiyaç seçince mekân işaretleri sonuca göre değişir.',
    lejantOgeler: {
      bina: 'Bina ve içindeki mekân sayısı (yakınlaşınca mekânlar ve girişler görünür)',
      uygun: 'Uygun eşleşme: dolu',
      eksik: 'Bilgi eksik: kesikli kenar',
      uygun_degil: 'Uygun değil: soluk',
      giris: 'Giriş',
      basamaksiz: 'Doğrulanmış basamaksız giriş',
      onerilen: 'Önerilen giriş: kalın kenar',
    },
    yakinlastirIpucu: 'Mekânları ve girişleri görmek için yakınlaştırın.',
  },

  filtre: {
    gorunum: 'Görünüm',
    haritaGorunumu: 'Harita',
    listeGorunumu: 'Liste',
  },

  // Ana sayfanın üstündeki kısa tanıtım (Hakkında sayfasında da). Klinik ya da tanı ifadesi yok.
  tanitim: {
    baslik: 'SensoryMap nedir?',
    metin:
      'AGÜ Sümer Kampüsü ve yakın kafelerdeki mekânların fiziksel erişimini (basamaksız giriş, rampa, asansör) ve duyusal ortamını (gürültü, ışık, oturma yoğunluğu) gösteren bir haritadır. Tekerlekli sandalye kullananlar, hareket kısıtı olanlar ve gürültüye ya da ışığa hassas olanlar için, bir mekâna gitmeden önce oranın kendilerine uygun olup olmadığını görmeyi kolaylaştırır. Bilgiler ekip tarafından yerinde kontrol edilir ya da kullanıcılar tarafından teyit edilir; doğrulanmamış bilgi hiçbir zaman “Uygun” gösterilmez.',
    adimlar: '1. İhtiyacını seç → 2. Mekânı bul → 3. Bilgisini oku',
  },

  // Ana sayfanın üstündeki giriş bandı (src/components/GirisBandi.jsx). Uzun tanıtım Hakkında'da.
  bant: {
    baslik: 'Kampüste sana uygun mekânı bul',
    alt: 'AGÜ Sümer Kampüsü ve yakın kafelerin fiziksel erişimini ve duyusal ortamını gösteren, doğrulanmış bilgiye dayalı erişilebilirlik haritası.',
    adimlarEtiketi: 'Nasıl kullanılır',
    adimlar: [
      ['secim', 'İhtiyacını seç'],
      ['konum', 'Mekânı bul'],
      ['bilgi', 'Bilgisini oku'],
    ],
    kiminIcin: 'Kimin için?',
    kiminIcinMetin: 'Tekerlekli sandalye kullananlar, hareket kısıtı olanlar, gürültüye ya da ışığa hassas olanlar.',
    nasilCalisir: 'Nasıl çalışır?',
  },

  // Mekân arama (src/lib/arama.js): mekân, bina ve giriş adında; URL'de ?q=
  arama: {
    etiket: 'Nereye gideceksin?',
    ornek: 'Kütüphane, Starbucks, yemekhane',
    bulundu: (n) => `${n} mekân bulundu`,
    bulunamadi: 'Bu adla mekân bulunamadı',
    temizle: 'Aramayı temizle',
    bulunanlar: 'Bulunan mekânlar',
    oneriler: 'Öneriler',
    grupMekan: 'Mekânlar',
    grupBina: 'Binalar',
    oneriSayisi: (n) => `${n} öneri; gezinmek için yukarı ve aşağı ok, seçmek için Enter`,
  },

  // Ana sayfadaki ihtiyaç seçimi (filtreler). Gruplar kriterlerden türetilir (src/lib/ihtiyac.js).
  ihtiyac: {
    baslik: 'İhtiyaçlarını seç',
    giris: 'Mekânları doğrulanmış bilgilere göre sıralayalım.',
    gruplar: { fiziksel: 'Fiziksel erişim', duyusal: 'Duyusal ortam', diger: 'Diğer' },
    secili: (n) => (n === 0 ? 'Henüz ihtiyaç seçilmedi' : `${n} ihtiyaç seçili`),
    temizle: 'Seçimi temizle',
    sonuclaraGec: 'Sonuçlara geç',
    // Yedek açıklamalar: filtrenin panelde yazılmış açıklaması boşsa gösterilir.
    // Her metin filtrenin koşullarıyla örtüşmeli (ihtiyac.test.js denetler). Sayı, dB ve tanı yok.
    aciklamalar: {
      basamaksiz: 'Binanın en az bir kapısına basamak çıkmadan girilebiliyor.',
      rampa: 'Binanın en az bir girişinde rampa var ya da giriş basamaksız.',
      asansor: 'Mekân giriş katında ya da çalışan bir asansörle ulaşılabiliyor.',
      sessiz: 'En kalabalık saatte bile sessiz; kütüphane gibi.',
      orta_gurultu: 'En kalabalık saatte en fazla sohbet düzeyinde ses; sessiz yerler de dahil.',
      dogal_isik: 'Ortamı çoğunlukla gün ışığı aydınlatıyor.',
      floresan_yok: 'Tavanda açıkta, çıplak floresan tüp yok.',
      seyrek_oturma: 'Masalar arası geniş; aralardan rahatça geçilebiliyor.',
    },
  },

  liste: {
    baslik: 'Mekânlar',
    tumMekanlar: 'Tüm mekânlar',
    bos: 'Bu grupta mekân yok.',
    uygunOlmayanlariGoster: (n) => `Uygun olmayanları göster (${n})`,
    uygunOlmayanlariGizle: 'Uygun olmayanları gizle',
    sonucOzeti: (u, e, d) => `${u} uygun eşleşme, ${e} bilgi eksik, ${d} uygun değil`,
    // Oranda Türkçe ek yok: "2 / 3 ihtiyaç karşılandı"; ekran okuyucu için tam cümle.
    oran: (d, t) => `${d} / ${t} ihtiyaç karşılandı`,
    oranSesli: (d, t) => `${t} ihtiyaçtan ${d} tanesi karşılandı`,
    ihtiyaclar: 'Seçtiğin ihtiyaçlar',
    // Liste satırındaki kısa puan: "Fiziksel ✓ · Duyusal ?"; ekran okuyucu için tam cümle.
    puanKisaSesli: (fiziksel, duyusal) => `Fiziksel erişim: ${fiziksel}. Duyusal ortam: ${duyusal}.`,
    secimYokNotu: 'İhtiyaçlarını seçersen mekânları sana göre sıralarız.',
    uygunYokNotu: 'Seçtiğin ihtiyaçların hepsini doğrulanmış olarak karşılayan mekân yok. Bilgi eksik olanlar aşağıda.',
    sonucYokNotu:
      'Seçtiğin ihtiyaçları karşılayan ya da bilgisi eksik olan mekân yok: her mekânda en az bir ihtiyaç doğrulanmış olarak karşılanmıyor. Daha az ihtiyaç seçmeyi deneyebilirsin.',
  },

  // Seçili ihtiyaç başına işaret (✓ / ? / ✗). Renk tek başına anlam taşımaz: ikon + metin.
  ihtiyacIsaretleri: {
    dogrulandi: { ikon: '✓', metin: 'Doğrulandı' },
    teyitsiz: { ikon: '?', metin: 'Teyit edilmedi' },
    bilgi_yok: { ikon: '?', metin: 'Veri yok' },
    uygun_degil: { ikon: '✗', metin: 'Uygun değil' },
  },

  kart: {
    kapat: 'Kapat',
    bulunamadi: 'Mekân bulunamadı.',
    // Kartın üst özeti (src/lib/kartOzeti.js). Oranlar yalnızca gösterim; durum eslesme.js'ten.
    ozet: {
      ihtiyacOrani: (d, t) => `${d} / ${t} ihtiyacın karşılandı`,
      ihtiyacOraniSesli: (d, t) => `${t} ihtiyacından ${d} tanesi karşılandı`,
      // Puan satırı: "X/Y doğrulandı" = doğrulanmış bilgiyle karara bağlanan öğe / öğe sayısı.
      puanOrani: (d, t) => `${d}/${t} bilgi doğrulandı`,
      girisBilgiYok: 'Giriş: veri yok',
      katBilgiYok: 'Kat erişimi: veri yok',
      floresan: { yok: 'Açıkta floresan yok', var: 'Açıkta floresan var' },
      satirlar: 'Özet',
      bilgiYok: 'Veri yok',
      girisMetni: {
        basamaksiz: (ad) => `Basamaksız giriş: ${ad}`,
        rampa: (ad) => `Rampalı giriş: ${ad}`,
        uygun_degil: 'Basamaksız ya da rampalı giriş yok',
        teyitsiz: 'Basamaksız ya da rampalı giriş teyit edilmedi',
      },
      katMetni: {
        giris_kati: 'Giriş katında',
        dogrulandi: (kat) => `${kat}, çalışan asansörle`,
        uygun_degil: (kat) => `${kat}, çalışan asansör yok`,
        teyitsiz: (kat) => `${kat}, asansör bilgisi teyit edilmedi`,
      },
      gurultu: { sessiz: 'Sessiz', orta: 'Orta gürültü', gurultulu: 'Gürültülü' },
      sinirYakin: 'sınıra yakın',
      isik: (etiket) => `${etiket} ışık`,
      oturma: (etiket) => `${etiket} oturma`,
      teyitEdilmedi: 'teyit edilmedi',
      dogrulanmisYok: 'Bu mekân için henüz doğrulanmış bilgi yok.',
      bilgiEkle: 'Bilgi ekle',
      tumBilgiler: (n) => `Tüm bilgiler (${n})`,
    },
    // "Gitmeden önce" bölümü (src/components/kart/KartPratik.jsx)
    pratik: {
      baslik: 'Gitmeden önce',
      girisBaslik: 'Önerilen giriş',
      // Önerilen giriş yoksa başlık "Önerilen giriş" olmaz (SPEC §5.3).
      girisBaslikYok: 'Giriş',
      girisTur: { basamaksiz: 'basamaksız', rampa: 'rampalı' },
      kapi: (m) => `Kapı ${m}`,
      esik: (m) => `Eşik ${m}`,
      yolTarifi: 'Girişe yol tarifi',
      yolTarifiEk: 'Google Haritalar’da, yeni sekmede açılır',
      konumYaklasik: 'Giriş konumu yaklaşık olabilir; yerinde tabelaları takip edin.',
      gurultuBaslik: 'Gürültü',
      yogun: (x) => `Yoğun saatte: ${x}`,
      sakin: (x) => `Sakin saatte: ${x}`,
      dogrulamaBaslik: 'Bilgiyi kim doğruladı?',
      dogrulama: ({ ekip, kullanici }, tarih) =>
        (ekip && kullanici
          ? 'Ekip yerinde kontrol etti, kullanıcılar teyit etti'
          : ekip
            ? 'Ekip yerinde kontrol etti'
            : 'Kullanıcılar teyit etti (her bilgi en az 2 kişi)') + (tarih ? ` · son: ${tarih}` : ''),
      // Tek bir değerin kaynağı (Tüm bilgiler'deki satırlarda)
      kaynak: {
        ekip_yerinde: (t) => `Ekip yerinde kontrol etti${t ? ` · ${t}` : ''}`,
        kullanici_teyit: (t) => `2 kişi teyit etti${t ? ` · ${t}` : ''}`,
        ekip_girdi: () => 'Ekip girdi; yerinde doğrulanmadı',
        kullanici_bildirdi: () => 'Bir kişi bildirdi; teyit bekliyor',
      },
    },
    sonGuncelleme: 'Son güncelleme',
    nasilGirilir: 'Binaya nasıl girilir',
    onerilenGiris: 'Önerilen giriş',
    dogrulanmisGirisYok: 'Bu bina için doğrulanmış erişilebilir giriş bilgisi yok',
    girisYok: 'Bu bina için giriş bilgisi yok.',
    fiziksel: 'Fiziksel',
    duyusal: 'Duyusal',
    olcum: 'Ölçüm',
    // "Telefon desibelmetre değildir" kartta yalnızca bir kez geçer: ses ölçümü açıklamasında.
    gurultuNotu: 'Gürültü sayı olarak değil aralık olarak gösterilir.',
    // Yoğun saat gürültüsü için ±3 dB notları (src/data/kriterler.js gurultuNotlari).
    gurultuNot: {
      bilinmiyor: 'Sınıra yakınlık bilinmiyor: sayısal ölçüm yok.',
      sessiz_orta: 'Ölçüm Sessiz ile Orta arasındaki sınıra yakın; “Sessiz” ihtiyacında uygun sayılmaz.',
      celiski: 'Sayısal ölçüm bu aralıkla çelişiyor; filtrelerde ölçüm esas alınır.',
      olcum_teyitsiz: 'Sayısal ölçüm henüz doğrulanmadı; filtrelerde “Bilgi eksik” sayılır.',
    },
    ayrintilar: (n) => `Ayrıntılar (${n})`,
    digerGirisler: (n) => `Diğer girişler (${n})`,
    ihtiyaclarin: 'Seçtiğin ihtiyaçlar',
    sinirAz: (sinir) => `Önerilen en az ${sinir}`,
    sinirFazla: (sinir) => `Önerilen en fazla ${sinir}`,
    olcumCihazi: 'Cihaz',
    itiraz: 'Bu bilgiye itiraz var',
    itirazDetay: (deger) => `Bir kullanıcı “${deger}” bildirdi; iki teyit alırsa değer değişir.`,
    teyitEt: 'Bu bilgiyi teyit et',
    teyitSayisi: (n) => `${n}/2 teyit`,
    kendiBildirimin: 'Bu bildirimi siz yaptınız; başkalarının teyidi bekleniyor.',
    teyitEttin: 'Teyit ettiniz.',
    teyitAlindi: 'Teyidiniz kaydedildi.',
    eylemler: 'Eylemler',
    bilgiEkle: 'Bilgi ekle / düzelt',
    hataBildir: 'Hatalı bilgi bildir',
    baglantiKopyala: 'Bağlantıyı kopyala',
    baglantiKopyalandi: 'Bağlantı kopyalandı.',
    baglantiElle: 'Bağlantı kopyalanamadı; aşağıdaki adresi seçip kopyalayabilirsin.',
    // Ortam sesini ölç (src/components/kart/SesOlcumu.jsx). Sayı gösterilmez, sonuç kaydedilmez.
    ses: {
      baslik: 'Ortam sesi',
      gizlilik: 'Ses kaydedilmez ve hiçbir yere gönderilmez; yalnızca anlık ses seviyesi hesaplanır. Mikrofon 10 saniye açık kalır; tarayıcın izin isteyecek.',
      yaklasik: 'Sonuç yaklaşıktır. Telefon bir desibelmetre değildir.',
      olc: 'Ortam sesini ölç',
      baslat: 'Ölçümü başlat',
      olcuyor: 'Ölçülüyor…',
      iptal: 'İptal',
      iptalEdildi: 'Ölçüm iptal edildi; mikrofon kapatıldı.',
      basladi: 'Ölçüm başladı. 10 saniye bekle.',
      ilerlemeEtiketi: 'Ölçüm süresi',
      ilerleme: (sn) => `${sn} / 10 sn`,
      sonuc: 'Yaklaşık ortam sesi',
      kategoriler: { sessiz: 'Sessiz', orta: 'Orta', gurultulu: 'Gürültülü' },
      sinirYakin: 'Sınıra yakın: ortam Sessiz ile Orta arasında.',
      kaydedilmedi: 'Bu sonuç yalnızca sana gösterilir; kaydedilmez ve mekânın bilgisini değiştirmez.',
      https: 'Mikrofon için sitenin güvenli bağlantıyla (https) açılması gerekir.',
      desteklenmiyor: 'Bu tarayıcı mikrofonla ses ölçümünü desteklemiyor.',
      izinYok: 'Mikrofon izni verilmedi; ölçüm yapılmadı.',
      cihazYok: 'Mikrofon kullanılamadı; ölçüm yapılmadı.',
      durduruldu: 'Sayfadan ayrıldığın için ölçüm durduruldu; mikrofon kapatıldı.',
    },
  },

  bildirim: {
    baslik: 'Bilgi ekle / düzelt',
    neIcin: 'Bilgi neyle ilgili?',
    kriter: 'Kriter',
    deger: 'Değer',
    secin: 'Seçin',
    gonder: 'Gönder',
    vazgec: 'Vazgeç',
    gonderildi: 'Bildiriminiz kaydedildi. Başka iki kişi teyit edince doğrulanır.',
    zatenDogru: 'Bildiriminiz kaydedildi; bu değer zaten doğrulanmış.',
    itirazOldu: 'Bildiriminiz kaydedildi. Doğrulanmış değerden farklı olduğu için itiraz olarak gösterilecek.',
    anonimNot: 'Ad, e-posta veya sağlık bilgisi istenmez. Bildirim, bu tarayıcıya özel anonim bir kimlikle kaydedilir.',
  },

  hata: {
    baslik: 'Hatalı bilgi bildir',
    aciklama: 'Neyin hatalı olduğunu kısaca yazın',
    ipucu: 'Kişisel bilgi yazmayın. En fazla 1000 karakter.',
    gonder: 'Gönder',
    vazgec: 'Vazgeç',
    gonderildi: 'Teşekkürler, ekip inceleyecek.',
  },

  panel: {
    baslik: 'Ekip paneli',
    ornekUyari: 'Örnek veri modu: giriş gerekmiyor ve değişiklikler yalnızca bu sekmede, bellekte tutulur. Sayfa yenilenince kaybolur.',
    girisBaslik: 'Ekip girişi',
    eposta: 'E-posta',
    sifre: 'Şifre',
    girisYap: 'Giriş yap',
    cikis: 'Çıkış yap',
    girisHatasi: 'Giriş yapılamadı. Bilgileri kontrol edin.',
    ekipDegil: 'Bu hesap ekip üyesi olarak tanımlı değil.',
    sekmeler: { kayitlar: 'Bina, giriş ve mekânlar', kriterler: 'Kriterler', filtreler: 'Filtreler', hatalar: 'Hata bildirimleri', bekleyen: 'Bekleyen bildirimler' },
    yeniBina: 'Yeni bina',
    yeniGiris: 'Yeni giriş',
    yeniMekan: 'Yeni mekân',
    ad: 'Ad',
    bina: 'Bina',
    tur: 'Tür',
    kat: 'Kat (0 = giriş katı)',
    notlar: 'Notlar',
    fotoUrl: 'Fotoğraf adresi (isteğe bağlı)',
    konum: 'Konum',
    konumIpucu: 'Haritaya tıklayın, işaretçi düşsün; sürükleyerek ince ayar yapın. Klavyeyle enlem ve boylamı aşağıdan girebilirsiniz.',
    enlem: 'Enlem',
    boylam: 'Boylam',
    kriterler: 'Kriterler',
    veriYokSecenek: 'Veri yok',
    yerinde: 'Yerinde doğrulandı',
    olcumZamani: 'Ölçüm zamanı',
    olcumCihazi: 'Ölçüm cihazı',
    cihazBilinmiyor: 'Belirtilmedi',
    kaydet: 'Kaydet',
    konumGerekli: 'Konum seçin.',
    adGerekli: 'Ad girin.',
    binaGerekli: 'Bina seçin.',
    hataYok: 'Açık hata bildirimi yok.',
    cozuldu: 'Çözüldü olarak işaretle',
    cozulmusleriGoster: 'Çözülmüşleri de göster',
    cozulduEtiket: 'Çözüldü',
    bekleyenYok: 'Bekleyen bildirim yok.',
    teyit: (n) => `${n}/2 teyit`,
    bolumler: 'Panel bölümleri',
    yeniKayit: 'Yeni kayıt',
    binalar: 'Binalar',
    girisler: 'Girişler',
    mekanlar: 'Mekânlar',
    konumIsaretci: 'Seçilen konum',
    sutun: { kayit: 'Kayıt', kriter: 'Kriter', deger: 'Değer', tarih: 'Tarih', teyit: 'Teyit', aciklama: 'Açıklama', durum: 'Durum' },
    acik: 'Açık',
    kartiAc: 'Kartı aç',
    haritaBaslik: 'Kayıtları haritada seç',
    haritaIpucu:
      'Bir bina, giriş ya da mekân işaretçisine tıklayın; kayıt aşağıda düzenlenmek üzere açılır. Aynı kayıtları “Kayıtları bul” listesinden de arayıp açabilirsiniz.',
    haritaEtiketi: 'Panel haritası: tüm binalar, girişler ve mekânlar',
    tumunuGoster: 'Girişleri ve mekânları da göster',
    turEtiketi: { binalar: 'Bina', girisler: 'Giriş', mekanlar: 'Mekân' },
    konumDigerleri: 'Soluk işaretçiler diğer kayıtlardır; yer belirlerken referans olarak kullanın.',
    binaninKayitlari: 'Bu binanın girişleri ve mekânları',
    kayitYok: 'Henüz yok.',
    duzenle: 'Düzenle',
    girisEkle: '+ Bu binaya giriş ekle',
    mekanEkle: '+ Bu binaya mekân ekle',
    sil: 'Sil',
    silBaslik: 'Kaydı sil',
    silUyari: (ad) => `"${ad}" ve tüm kriter değerleri, bildirimleri ve hata kayıtları kalıcı olarak silinecek.`,
    silBinaUyari: (ad, giris, mekan) =>
      `"${ad}" binası, ${giris} girişi ve ${mekan} mekânıyla birlikte (tüm kriter değerleri, bildirimler ve hata kayıtları dahil) kalıcı olarak silinecek.`,
    silGeriAlinamaz: 'Bu işlem geri alınamaz.',
    silEvet: 'Evet, kalıcı olarak sil',
    vazgec: 'Vazgeç',
    silindi: 'Silindi.',

    // Kriter düzenleyici
    kriterGruplari: { fiziksel: 'Fiziksel kriterler', duyusal: 'Duyusal kriterler' },
    doluluk: (d) => `${d.dolu}/${d.toplam} dolu, ${d.dogrulanmis} doğrulanmış`,
    kriterDolulugu: (d) => `Kriterler: ${d.dolu}/${d.toplam} dolu, ${d.dogrulanmis} doğrulanmış`,
    grupDegisiklik: (n) => `${n} kaydedilmemiş`,
    kayitliDurum: 'Kayıtlı durum:',
    temizle: 'Temizle',
    temizleEtiket: (etiket) => `${etiket}: değeri temizle`,
    temizleIpucu: 'Temizle değeri boşaltır; kaydedince bu alan “Veri yok” olur.',
    kaydedilmedi: 'Kaydedilmedi',
    sinirUyari: (metin) => `${metin}. Değeri kontrol edin; kaydetmeyi engellemez.`,
    bagliPasif: (ust, deger) => `“${ust}” alanı “${deger}” olmadıkça bu alan doldurulamaz.`,
    bagliKayitli: 'Kayıtlı bir değeri var; gerekmiyorsa temizleyin.',
    tumunuDogrula: 'Tüm dolu alanları “yerinde doğrulandı” işaretle',
    tumunuDogrulaIpucu: 'Yalnızca formu değiştirir; yazmak için Kaydet’e basın.',
    tumunuDogrulandi: (n) => (n === 0 ? 'İşaretlenecek yeni alan yok.' : `${n} alan “yerinde doğrulandı” işaretlendi (kaydedilmedi).`),
    degisiklikSayisi: (n) => (n === 0 ? 'Kaydedilmemiş değişiklik yok' : `${n} kaydedilmemiş değişiklik`),
    kopyalaBaslik: 'Başka mekândan kriterleri kopyala',
    kopyalaKaynak: 'Kopyalanacak mekân',
    kopyala: 'Forma kopyala',
    kopyalaIpucu:
      'Dolu değerler forma gelir; Kaydet’e basmadan hiçbir şey yazılmaz. “Yerinde doğrulandı” işaretleri ve gürültü ölçümleri kopyalanmaz.',
    kopyalandi: (n, atlananlar) =>
      `${n} değer forma kopyalandı (henüz kaydedilmedi). Kopyalanmayanlar, bu mekânda ayrıca ölçülmeli: ${atlananlar}.`,
    kopyalanacakYok: 'Seçilen mekânda kopyalanacak dolu değer yok.',

    // Kayıt listesi
    listeBaslik: 'Kayıtları bul',
    ara: 'Ada göre ara',
    araIpucu: 'Kaydın ya da binasının adı; Türkçe harf gerekmez (ör. “celik”).',
    turFiltre: 'Kayıt türü',
    tumu: 'Tümü',
    bosOlanlar: 'Boş alanı olanlar',
    dogrulanmamisOlanlar: 'Doğrulanmamış değeri olanlar',
    sonucSayisi: (n) => `${n} kayıt`,
    listeEtiketi: 'Kayıt listesi',
    listeBos: 'Bu ölçütlere uyan kayıt yok.',
    binaOzeti: (g, m) => `${g} giriş, ${m} mekân`,
    eksikIsareti: { bos: 'Boş alan var', dogrulanmamis: 'Doğrulanmamış değer var' },
    acikKayit: '(açık)',
    duzenlenen: (tur, ad) => `Düzenlenen ${tur.toLocaleLowerCase('tr-TR')}: ${ad}`,

    // Kaydedilmemiş değişiklik uyarısı
    kirliBaslik: 'Kaydedilmemiş değişiklikler var',
    kirliMetin: 'Bu kayıttaki değişiklikler henüz kaydedilmedi. Devam ederseniz kaybolur.',
    kirliAt: 'Değişiklikleri at ve devam et',
    kirliKal: 'Bu kayıtta kal',

    ayrintilar: (n) => `Ayrıntılar (${n})`,

    // Kriter ve filtre yönetimi (Kriterler / Filtreler sekmeleri)
    tanim: {
      tablolarYok:
        'Veritabanında kriter ve filtre tabloları henüz yok (migration uygulanmadı). Site şimdilik varsayılan tanımlarla çalışıyor; bu liste salt okunur.',
      nesne: { giris: 'Giriş', mekan: 'Mekân' },
      nesneBaslik: { giris: 'Giriş kriterleri', mekan: 'Mekân kriterleri' },
      grup: { fiziksel: 'Fiziksel', duyusal: 'Duyusal' },
      tip: { secim: 'Seçenekli', sayi: 'Sayı', metin: 'Metin' },
      temel: 'Temel',
      sistem: 'Sistem kriteri',
      doluSayisi: (n) => `${n} kayıtta dolu`,
      filtrelerde: (adlar) => `Filtrelerde: ${adlar}`,
      filtredeYok: 'Filtrede kullanılmıyor',
      yukari: (e) => `${e}: yukarı taşı`,
      asagi: (e) => `${e}: aşağı taşı`,
      duzenle: 'Düzenle',
      duzenleEtiket: (e) => `${e}: düzenle`,
      arsivle: 'Arşivle',
      arsivleEtiket: (e) => `${e}: arşivle`,
      geriAl: 'Geri al',
      geriAlEtiket: (e) => `${e}: arşivden geri al`,
      arsiv: (n) => `Arşivdekiler (${n})`,
      arsivAciklama: 'Arşivdeki tanımlar sitede ve panelde görünmez; kayıtlı değerleri silinmez, geri alınca döner.',
      arsivlendi: (e) => `“${e}” arşivlendi.`,
      geriAlindi: (e) => `“${e}” geri alındı.`,
      kaydedildi: (e) => `“${e}” kaydedildi.`,
      siraKaydedildi: 'Sıra kaydedildi.',
      kaydet: 'Kaydet',
      vazgec: 'Vazgeç',
      yeniKriter: '+ Yeni kriter',
      yeniFiltre: '+ Yeni filtre',
      kriterDuzenle: (e) => `Kriteri düzenle: ${e}`,
      filtreDuzenle: (e) => `Filtreyi düzenle: ${e}`,
      yeniKriterBaslik: 'Yeni kriter',
      yeniFiltreBaslik: 'Yeni filtre',
      etiket: 'Görünen ad',
      etiketIpucu: 'Sitede ve panelde görünen ad. Kısa tutun.',
      anahtar: 'Anahtar (sistem adı)',
      anahtarIpucu: 'Addan otomatik üretilir; küçük harf, rakam ve alt çizgi. Kaydettikten sonra değişmez.',
      nesneSec: 'Neye ait',
      grupSec: 'Grup',
      tipSec: 'Değer tipi',
      secenekler: 'Seçenekler',
      secenekEtiket: 'Seçenek adı',
      secenekDeger: 'Değer',
      secenekEkle: '+ Seçenek ekle',
      secenekKaldir: (e) => `“${e}” seçeneğini kaldır`,
      secenekYukari: (e) => `“${e}” seçeneğini yukarı taşı`,
      secenekAsagi: (e) => `“${e}” seçeneğini aşağı taşı`,
      secenekKilitli: (neden) => `Kaldırılamaz: ${neden}`,
      birim: 'Birim (ör. cm, %, dB)',
      enAz: 'Önerilen en az',
      enFazla: 'Önerilen en fazla',
      sinirIpucu: 'Bu sınırın dışındaki değerlerde kartta uyarı çıkar; kaydetme engellenmez.',
      aciklama: 'Açıklama / karar kuralı',
      aciklamaIpucu: 'Alanın altında ipucu olarak görünür (ör. nasıl ölçülür).',
      kartta: 'Mekân kartında göster',
      temelSec: 'Temel kriter (önce gösterilir; diğerleri “Ayrıntılar” altında)',
      gelismis: 'Gelişmiş ayarlar',
      bagliAlan: 'Yalnızca şu alan seçiliyken göster',
      bagliYok: 'Her zaman göster',
      bagliDegerler: 'Gösterilecek değerler',
      olcum: 'Ölçüm zamanı ve cihazı tutulur (gürültü gibi)',
      yalnizEkip: 'Yalnızca ekip girer (kullanıcı bildirim formunda listelenmez)',
      kilitliNeden: 'Kilitli:',
      // Filtreler
      seviye: 'Filtre neyi denetler',
      seviyeAd: { giris: 'Binanın girişlerinden en az biri', mekan: 'Mekânın kendisi' },
      mod: 'Kurulum',
      basit: 'Basit',
      gelismisMod: 'Gelişmiş (VE / VEYA)',
      basitKilitli: 'Bu filtrede birden fazla koşul var; yalnızca gelişmiş modda düzenlenebilir.',
      kriter: 'Kriter',
      kabulEdilen: 'Kabul edilen değerler',
      kat: 'Kat (0 = giriş katı)',
      katDegerleri: 'Kat değerleri (virgülle, ör. 0)',
      alternatif: (n) => `Alternatif ${n}`,
      veya: 'VEYA',
      ve: 'VE',
      veKosulEkle: '+ VE koşul ekle',
      veyaEkle: '+ VEYA alternatif ekle',
      kosulKaldir: 'Koşulu kaldır',
      alternatifKaldir: (n) => `Alternatif ${n}'i kaldır`,
      kosulSec: 'Kriter seçin',
      olcumKurali: 'Gelişmiş: ölçüm kuralı',
      olcumRozet: 'Ölçüm kuralı',
      olcumKullan: 'Ölçüm doğrulanmışsa karar ölçüme göre verilsin',
      olcumAlan: 'Ölçüm alanı',
      olcumSinir: 'Sınır',
      olcumKapsayici: 'Sınır dahil (≤); işaretsizse “altında” (<)',
      olcumAciklama: 'Ölçüm doğrulanmışsa kategori yerine sayı esas alınır; ölçüm teyitsizse sonuç “Bilgi eksik” olur.',
      onizleme: 'Önizleme',
      onizlemeSayilari: (s) =>
        `Bu filtre şu an ${s.uygun} mekânda Uygun, ${s.eksik} mekânda Bilgi eksik, ${s.uygun_degil} mekânda Uygun değil.`,
      onizlemeYok: 'Önizleme için eksikleri tamamlayın:',
      cumle: { ve: 've', veya: 'VEYA', ya: 'ya da', kat: 'Kat', olcum: (e, isaret, n) => `Ölçüm doğrulanmışsa: ${e} ${isaret} ${n}` },
      // Son değişiklikler
      sonDegisiklikler: 'Son değişiklikler',
      degisiklikYok: 'Henüz değişiklik yok.',
      islem: { ekle: 'Eklendi', guncelle: 'Güncellendi', arsivle: 'Arşivlendi', geri_al: 'Geri alındı' },
      kimBilinmiyor: 'Ekip üyesi',
      ornekKim: 'Örnek mod',
      alanAdi: {
        etiket: 'ad', aciklama: 'açıklama', nesne: 'nesne', grup: 'grup', tip: 'tip', secenekler: 'seçenekler', birim: 'birim',
        uygun: 'önerilen sınır', bagli: 'bağlı alan', olcum: 'ölçüm', yalnizEkip: 'yalnızca ekip', kartta: 'kartta göster',
        temel: 'temel', sira: 'sıra', seviye: 'seviye', kosullar: 'koşullar',
      },
      bos: '—',
      evet: 'evet',
      hayir: 'hayır',
    },

    sifreDegisimi: {
      sekme: 'Şifre değiştir',
      mevcut: 'Mevcut şifre',
      yeni: 'Yeni şifre',
      yeniTekrar: 'Yeni şifre (tekrar)',
      ipucu: 'En az 8 karakter.',
      kaydet: 'Şifreyi değiştir',
      basarili: 'Şifreniz değiştirildi.',
      kisa: 'Yeni şifre en az 8 karakter olmalı.',
      eslesmiyor: 'Yeni şifreler aynı değil.',
      ayni: 'Yeni şifre mevcut şifreyle aynı olamaz.',
      mevcutYanlis: 'Mevcut şifre yanlış.',
      zayif: 'Şifre çok zayıf; daha uzun ya da farklı bir şifre deneyin.',
      ornekModu: 'Örnek veri modunda hesap yok; şifre değiştirilemez.',
    },
  },

  // Kriter ve filtre tanımlarının koruma kuralları (src/lib/tanimKorumasi.js).
  // Veritabanındaki trigger'lar (migration 20261204120000) aynı cümleleri kullanır.
  koruma: {
    etiket: 'Etiket 1 ile 120 karakter arasında olmalı.',
    anahtarBicimi: 'Anahtar küçük harf, rakam ve alt çizgiden oluşmalı, harfle başlamalı (2–50 karakter).',
    anahtarVar: (a) => `“${a}” anahtarı zaten kullanılıyor (arşivdekiler dahil). Farklı bir ad deneyin.`,
    anahtarDegismez: 'Anahtar değiştirilemez: kayıtlı değerler bu anahtarla bağlı.',
    gecersizSecim: 'Nesne, grup ya da tip geçersiz.',
    secenekYok: 'Seçenekli kriterde en az bir seçenek olmalı.',
    secenekBicimi: (d) => `“${d}” seçenek değeri küçük harf, rakam ve alt çizgiden oluşmalı.`,
    secenekEtiketi: 'Her seçeneğin 1–120 karakterlik bir etiketi olmalı.',
    secenekTekrar: (d) => `“${d}” seçenek değeri birden fazla kez geçiyor.`,
    sinirTip: 'Önerilen sınır yalnızca sayısal kriterde kullanılabilir.',
    sinirSira: 'Önerilen en az, önerilen en fazladan büyük olamaz.',
    bagliGecersiz: 'Bağlı olduğu alan aynı nesnede, aktif ve seçenekli bir kriter olmalı; istenen değerler onun seçeneklerinden olmalı.',
    sistemArsiv: (e) => `“${e}” bir sistem kriteri; arşivlenemez.`,
    sistemDegismez: (e) => `“${e}” bir sistem kriteri; nesnesi ve tipi değiştirilemez.`,
    filtredeArsiv: (e, filtreler) => `“${e}” şu aktif filtrelerde kullanılıyor: ${filtreler}. Önce bu filtreleri düzenleyin ya da arşivleyin.`,
    filtredeDegismez: (e, filtreler) => `“${e}” şu aktif filtrelerde kullanılıyor: ${filtreler}. Nesnesi ve tipi değiştirilemez.`,
    degerliDegismez: (e, n) => `“${e}” kriterinin ${n} kayıtta değeri var; nesnesi ve tipi değiştirilemez.`,
    bagliArsiv: (e, cocuklar) => `Şu kriterler “${e}” kriterine bağlı: ${cocuklar}. Önce onların bağlantısını kaldırın ya da arşivleyin.`,
    secenekFiltrede: (d, filtreler) => `“${d}” seçeneği şu filtrelerde kullanılıyor: ${filtreler}. Kaldırılamaz (etiketini değiştirebilirsiniz).`,
    secenekKayitta: (d, n) => `“${d}” seçeneği ${n} kayıtta kullanılıyor. Kaldırılamaz (etiketini değiştirebilirsiniz).`,
    secenekBagli: (d, cocuklar) => `“${d}” seçeneğine şu kriterler bağlı: ${cocuklar}. Kaldırılamaz.`,
    seviye: 'Filtre seviyesi geçersiz.',
    kosulYok: 'Filtrede en az bir koşul olmalı; boş alternatif olamaz.',
    kosulKriterSec: 'Her koşul için bir kriter seçin.',
    kosulKriterYok: (a) => `Koşuldaki “${a}” kriteri yok ya da arşivde.`,
    kosulNesne: (e, seviye) => `“${e}” bu seviyede kullanılamaz (filtre ${seviye === 'giris' ? 'giriş' : 'mekân'} seviyesinde).`,
    kosulTip: (e) => `“${e}” seçenekli bir kriter değil; koşullarda yalnızca seçenekli kriterler kullanılır.`,
    kosulDegerYok: (e) => `“${e}” koşulunda en az bir değer seçin.`,
    kosulDeger: (d, e) => `“${d}” değeri “${e}” kriterinde yok.`,
    katKosulu: 'Kat koşulu yalnızca mekân filtresinde ve -5 ile 50 arasındaki tam sayılarla kullanılır.',
    olcumGecersiz: 'Ölçüm kuralı yalnızca mekân filtresinde, aktif ve sayısal bir mekân kriteriyle, 0–999 arası bir sınırla kullanılır.',
    silinmez: 'Tanımlar silinmez; arşivleyin.',
    arsivliDeger: (e) => `“${e}” kriteri arşivde; yeni değer yazılamaz.`,
  },

  // Veri katmanının fırlattığı hatalar (iki kaynakta da aynı metin).
  hatalar: {
    yetki: 'Bu işlem için yetkiniz yok.',
    kendiTeyit: 'Kendi bildiriminizi teyit edemezsiniz.',
    ikinciTeyit: 'Bu bildirimi zaten teyit ettiniz.',
    sonuclanmis: 'Bu bildirim zaten sonuçlandı.',
    kayitYok: 'Kayıt bulunamadı.',
    gecersizDeger: 'Geçersiz değer.',
    aciklamaUzunlugu: 'Açıklama 1 ile 1000 karakter arasında olmalı.',
    kimlik: 'Anonim kimlik oluşturulamadı. Supabase’de anonymous sign-in açık mı?',
    bilinmeyen: 'Beklenmeyen bir hata oluştu.',
  },

  hakkinda: {
    baslik: 'Hakkında',
    amacBaslik: 'Proje',
    amac:
      'SensoryMap, AGÜ Sümer Kampüsü’ndeki mekânların fiziksel (rampa, asansör, basamaksız giriş) ve duyusal (gürültü, ışık, oturma yoğunluğu) özelliklerini harita üzerinde gösteren bir öğrenci projesidir (GLB 300, Grup 3). Amaç, bir mekâna gitmeden önce ortamın nasıl olduğunu görebilmektir.',
    durumBaslik: 'Bilgiler nasıl doğrulanır?',
    durumlar: {
      dogrulanmis: 'Ekip yerinde kontrol etti ya da başka iki kişi aynı bilgiyi teyit etti.',
      teyitsiz: 'Bir kişi bildirdi, henüz teyit edilmedi.',
      veri_yok: 'Bu konuda henüz bilgi yok.',
    },
    eslesmeNotu: 'Filtrelerde yalnızca doğrulanmış bilgiler “Uygun Eşleşme” sayılır; eksik ya da teyit edilmemiş bilgisi olan mekânlar ayrı bir grupta gösterilir.',
    sinirlilikBaslik: 'Sınırlılıklar',
    sinirliliklar: [
      'SensoryMap tıbbi bir araç değildir; sağlıkla ilgili bir öneri ya da değerlendirme sunmaz.',
      'Telefon desibelmetre değildir. Gürültü bilgisi yaklaşık bir aralık olarak (sessiz / orta / gürültülü) gösterilir.',
      'Gürültü ve oturma yoğunluğu günün saatine göre değişir; gösterilen değer ölçüm zamanındaki durumdur.',
      'Bilgiler ekip ve kullanıcı katkılarına dayanır; zamanla eskiyebilir. Hatalı bilgi görürseniz mekân kartından bildirebilirsiniz.',
      'Teyitler anonim bir tarayıcı kimliğiyle yapılır. Tarayıcı verisi silinince yeni kimlik oluşur; bu yüzden teyit sistemi kötüye kullanıma karşı tamamen korunaklı değildir.',
      'Eşik değerleri (kapı, rampa, eşik yüksekliği) ekip tarafından kesinleştirilecektir.',
    ],
    ekipBaslik: 'Ekip',
    ekip: [
      ['Mustafa', 'Web ve harita'],
      ['Ali Buğrahan', 'Ses modülü'],
      ['Nergis Zeynep', 'Mekân kriterleri'],
      ['Sena Nur', 'Eşikler ve gizlilik'],
      ['Furkan', 'Test ve koordinasyon'],
    ],
    haritaVerisi: 'Harita verisi © OpenStreetMap katkıcıları.',
  },
  // Gizlilik sayfası (2026-12-11). Kaynak: Sena Nur'un 4. hafta kontrol notları; metin sitenin
  // gerçekte yaptığına göre yazıldı (çelişkiler ve kararlar: docs/KARARLAR.md "Gizlilik sayfası").
  // Onam formu bu sayfada yayımlanmaz.
  gizlilik: {
    baslik: 'Gizlilik',
    ozet: 'SensoryMap, AGÜ GLB 300 dersi için hazırlanmış ticari olmayan bir öğrenci projesidir. Tıbbi bir araç değildir. Kişisel bilgilerini sormayız; verileri yalnızca GLB 300 ders projesi kapsamında kullanırız.',
    bolumler: [
      {
        baslik: 'Toplamadığımız bilgiler',
        maddeler: [
          'Adın, e-posta adresin ya da telefon numaran',
          'Yaşın',
          'Tanı ya da sağlık bilgisi',
          'Konum geçmişin',
          'Ses kaydı',
        ],
        not: 'Siteyi kullanmak için hesap açman gerekmez. Yalnızca gezinmek bizim veritabanımıza hiçbir şey kaydetmez.',
      },
      {
        baslik: 'Kaydettiğimiz bilgiler',
        metin: 'Yalnızca sen bir katkı yaptığında şu bilgiler kaydedilir:',
        maddeler: [
          'Bilgi ekle / düzelt: hangi mekân ya da giriş, hangi bilgi, verdiğin değer, tarih ve anonim kimlik.',
          'Teyit: hangi bildirimi teyit ettiğin, tarih ve anonim kimlik.',
          'Hatalı bilgi bildir: hangi mekân, yazdığın açıklama ve tarih. Bu formda anonim kimlik kullanılmaz.',
        ],
      },
      {
        baslik: 'Anonim kimlik',
        paragraflar: [
          'İlk kez bilgi eklediğinde ya da teyit ettiğinde, veritabanı hizmetimiz Supabase senin için rastgele bir anonim kimlik oluşturur ve bu kimlik tarayıcında saklanır. Adın ya da e-postanla hiçbir bağlantısı yoktur.',
          'Bu kimlik yalnızca kuralları uygulamak için kullanılır: kimse kendi bildirimini teyit edemez ve aynı bildirimi iki kez teyit edemez.',
          'Tarayıcı verilerini silersen bu kimlik de silinir; bir sonraki katkında yenisi oluşur ve eski katkılarınla bağı kalmaz.',
        ],
      },
      {
        baslik: 'Bildirim, teyit ve hatalı bilgi',
        paragraflar: [
          'Eklediğin bilgi önce “Teyit edilmedi” olarak görünür. Başka iki kişi aynı bilgiyi teyit edince “Doğrulandı” olur.',
          'Doğrulanmış bir bilgiyle çelişen bildirim, mevcut bilgiyi silmez; kartta “Bu bilgiye itiraz var” notu çıkar.',
          'Hatalı bilgi bildirimlerini yalnızca proje ekibi görür. Açıklamaya kişisel bilgi yazma.',
        ],
      },
      {
        baslik: 'Ortam sesi ölçümü',
        paragraflar: [
          'Mikrofon yalnızca “Ortam sesini ölç” düğmesine bastığında ve izin verdiğinde, 10 saniye açık kalır.',
          'Ses kaydedilmez ve hiçbir yere gönderilmez; yalnızca anlık ses seviyesi hesaplanır. Sonuç yalnızca Sessiz / Orta / Gürültülü olarak, yalnızca sana gösterilir ve kaydedilmez.',
          'Sonuç yaklaşıktır. Telefon bir desibelmetre değildir.',
        ],
      },
      {
        baslik: 'Veriler nerede tutulur',
        paragraflar: [
          'Site Vercel’de, veritabanı Supabase’de barındırılır. Veriler Türkiye dışındaki sunucularda tutulur.',
          'Bizim tablolarımızda IP adresi, tarayıcı bilgisi ya da konum yoktur. Bu hizmet sağlayıcılar, hizmeti sunmak için kendi teknik kayıtlarında IP adresi gibi bilgileri tutabilir.',
        ],
      },
      {
        baslik: 'Ne kadar süre saklanır',
        paragraflar: [
          'Bildirimler, teyitler ve hatalı bilgi bildirimleri yalnızca GLB 300 ders projesi kapsamında kullanılır ve proje bitince, en geç 31 Ocak 2027’de silinir.',
        ],
      },
      {
        baslik: 'Hakların ve silme talebi',
        paragraflar: [
          'Bu sitedeki verilerden GLB 300 Grup 3 proje ekibi sorumludur.',
          '6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında; verilerinin işlenip işlenmediğini öğrenme, bilgi isteme, düzeltilmesini ya da silinmesini isteme ve itiraz etme hakların vardır.',
          'Talebini bir mekân kartındaki “Hatalı bilgi bildir” formuyla iletebilirsin. Adını ya da iletişim bilgini yazma; hangi mekân ve hangi bilgi için, yaklaşık hangi tarihte katkı yaptığını yazman yeterli. Kimliğin anonim olduğu için katkını ancak bu bilgilerle bulabiliriz.',
        ],
      },
    ],
  },
  bulunamadi: { baslik: 'Sayfa bulunamadı', geri: 'Haritaya dön' },
}

/** Kısa tarih: "27 Kas". */
export function kisaTarih(iso) {
  if (!iso) return null
  return new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })
}

export function tarihMetni(iso) {
  if (!iso) return null
  return new Date(iso).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' })
}
