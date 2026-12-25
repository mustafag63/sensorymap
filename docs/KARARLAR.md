# Kararlar

SPEC.md'de yazmayan konularda verilen kararlar (en basit çözüm).

- `kat`, `alanlar`'da bir kriter değil `mekanlar.kat` sütunudur; ekip girdiği için eşleşmede doğrulanmış sayılır.
- Çok biçimli `nesne_id` için yabancı anahtar yok; nesne varlığı bildirim trigger'ında denetlenir, silmede trigger temizler.
- Anonim oturumlar da `authenticated` rolünde olduğu için ekip yetkisi `ekip_uyeleri` tablosu ve `ekip_mi()` ile ayrılır.
- Bekleyen bildirimler herkese `bekleyen_bildirimler()` RPC'siyle, `anonim_id` gizlenerek gösterilir (kartta "Teyit et" ve itiraz notu için gerekli).
- Teyitsiz bir alana yeni bildirim gelirse alan son bildirimin değerini gösterir; eski bildirim yine 2 teyit alırsa doğrulanır.
- Doğrulanmış değerle aynı değeri bildiren bildirim hemen `dogrulandi` olur; teyit beklemez.
- Ekipten "Yerinde doğrulandı" işaretsiz girilen değer `teyitsiz` olur; bunun bir bildirimi olmadığı için kullanıcılar ancak aynı değeri bildirerek teyit sürecini başlatabilir.
- `bildirimler.durum` iki değerlidir: `bekliyor`, `dogrulandi`.
- Sayısal kriterler `alanlar.deger` içinde metin olarak tutulur: en fazla 3 basamak ve 2 ondalık, nokta ile (ör. `1.3`); kartta Türkçe biçimde ("1,3 cm", "%9,5") gösterilir.
- `foto_url` yalnızca `https://` ile başlayabilir.
- `supabase/seed.sql` elle yazılmaz; `npm run seed` ile `src/data/ornekVeri.js`'ten üretilir ve trigger'ları seed süresince kapatır.
- Supabase'de anonim kimlik yalnızca ilk yazma işleminde (bildirim/teyit) açılır; salt gezinti hesap oluşturmaz.
- Hata bildirimi oturum açmadan da gönderilebilir (anonim kimlik gerekmez).
- Yönlendirme için `react-router` (BrowserRouter) kullanılır; Vercel'de doğrudan link açılabilsin diye `vercel.json` tüm yolları `index.html`'e yönlendirir.
- Haritada "Basamaksız" ikonu yalnızca `basamaksiz = var` **doğrulanmış** girişlerde gösterilir; teyitsiz değer popup'ta rozetle görünür.
- Bina işaretçisinin filtre vurgusu, binadaki mekânların en iyi sonucudur (biri uygunsa bina "uygun" görünür).
- Giriş işaretçisine tıklanınca girişin kriterlerini rozetleriyle gösteren bir popup açılır (SPEC'te giriş tıklaması tanımlı değil).
- Bina popup'ına "Yakınlaştır" düğmesi eklendi: tek adımda zoom 18'e geçip mekânları gösterir.
- Örnek koordinatlar işaretçiler zoom 18'de çakışmasın diye 40–100 m aralıklarla yayıldı.
- Kart, veri olmayan kriterleri de "– Veri yok" rozetiyle listeler; neyin eksik olduğu görünür olsun diye.
- ~~"Önerilen giriş" puanı~~ → Nergis'in listesiyle değişti, aşağıya bakın.
- Kart, yan panel/bottom sheet olarak harita üzerinde açılır ve modal değildir (odak kapanı yok); Esc ve "Kapat" haritaya döner, odak kartı açan öğeye geri verilir.
- Mobil kırılım noktası 700 px'tir.
- "Harita / Liste" geçişi ikisinden birini gösterir (yan yana değil); seçim URL'de `g=liste`, "Uygun olmayanları da göster" `hepsi=1` olarak saklanır. Filtreler `?f=` içinde virgülle, kodlanmadan yazılır.
- "Uygun değil" mekânlar listede varsayılan gizli, haritada ise soluk (gri, ince kenar) gösterilir; metin kontrastı yine AA'yı sağlar.
- Teyitsiz ama filtreye UYMAYAN değer (ör. teyitsiz "gürültülü") de "Bilgi eksik" sayılır; yalnızca doğrulanmış değer "Uygun değil" yapar.
- Giriş filtrelerinde bina girişi hiç yoksa sonuç "Bilgi eksik"tir; tüm girişler doğrulanmış şekilde sağlamıyorsa "Uygun değil".
- Liste görünümüne geçince harita kaldırılır; haritaya dönünce zoom varsayılana döner.
- `src/lib/kriterler.test.js`, kriterler.js'deki seçeneklerin migration'daki `gecerli_kriter()` ile aynı olduğunu denetler.
- Bildirim formu kartın içinde açılır; hedef olarak mekânın kendisi veya binanın girişlerinden biri seçilir. Kriter ve seçenekler kriterler.js'den gelir.
- "Hatalı bilgi bildir" serbest metindir ve kartın mekânına bağlanır (`nesne_turu = 'mekan'`).
- "Teyit et" düğmesi, teyitsiz değerle aynı değere sahip bekleyen bir bildirim varsa çıkar; ekipten gelen teyitsiz değerde düğme yoktur.
- Kullanıcı kendi bildiriminde düğme yerine "Bu bildirimi siz yaptınız" notunu, daha önce teyit ettiği bildirimde "Teyit ettiniz" notunu görür.
- Teyit ya da bildirim sonrası sonuç metni satırda/canlı bölgede gösterilir ve odak oraya taşınır (değer doğrulanınca düğme kalkar, odak kaybolmasın diye).
- Bildirim sonrası mesaj, gönderim anındaki alan durumuna göre seçilir (yeni / zaten doğrulanmış / itiraz).
- Panelde silme yok (SPEC yalnızca ekle/düzenle diyor); silme gerekirse Supabase tablo editöründen yapılır, bağlı kayıtları trigger temizler.
- Panel bölümleri (kayıtlar / hatalar / bekleyen) `aria-pressed` düğmelerle seçilir; ok tuşlu sekme (tablist) davranışı yerine basit düğme grubu.
- Konum seçicide sürüklemeye alternatif olarak enlem/boylam sayı alanları var (WCAG 2.5.7); koordinatlar 6 ondalığa yuvarlanır.
- Panelde yalnızca değiştirilen kriterler kaydedilir; değer boşaltılırsa alan `veri_yok` olur. "Yerinde doğrulandı" değer seçilmeden işaretlenemez.
- Ölçüm zamanı tarayıcının yerel saatiyle girilir ve ISO (UTC) olarak saklanır.
- Supabase'de giriş yapan hesap `ekip_uyeleri`'nde değilse panel "ekip üyesi değil" uyarısı ve çıkış düğmesi gösterir.
- ~~"Ortam sesini ölç" düğmesi `aria-disabled` ile devre dışı~~ → 2026-12-11'de Ali'nin modülü entegre edildi (aşağıda "Sade arayüz").
- Kart masaüstünde filtre çubuğunun altında, yalnızca harita/liste alanında açılır; mobilde alttan açılan panel alt bilgiyi örter.
- Kart kapanınca açan öğe artık yoksa (ör. teyitten sonra mekân başka sonuç grubuna geçti) odak aynı mekânın linkine döner.
- Filtre/görünüm düğmeleri URL'yi çağrı anındaki `window.location`'dan okur; hızlı ardışık tıklamalarda seçim kaybolmaz.
- Ekran görüntüleri ve klavye testi `playwright-core` + sistemdeki Chrome ile alınır; ayrı tarayıcı indirilmez.
- Her sayfa kendi `<title>`'ını ayarlar (açık kartta mekân adı).

## Nergis Zeynep'in kesin kriter listesi (2026-11-06)

Güncelleme listenin özetine ve eşleştirme kararlarına dayanarak yapıldı. `docs/kriterler-nergis.md` sonradan eklendi; kriterler.js ile karşılaştırmada çıkan farklar ekibin kararını bekliyor (henüz koda yansıtılmadı).

**Değişen kriterler**
- Giriş: `giris_turu` → ana / yan / erisilebilir_alternatif (acil_cikis kalktı).
- Kapı: tek alan bölündü → `kapi_tipi` (otomatik / elle) + `kapi_acilma` (kolay / agir) + `esik_cm` (sayı, ≤ 1,3 uygun). Döner kapı seçeneği kalktı.
- Rampa: tek `rampa` alanı → `rampa_var` (var / yok / gerek_yok) + `rampa_durumu` (uygun / cok_dik / onu_kapali) + `rampa_genislik_cm` (≥ 100 uygun) + `rampa_egim_yuzde`.
- Asansör: tek `asansor` alanı → `asansor_var` + `asansor_calisiyor` + `asansor_tekerlekli` + `asansor_kabin` (metin, ör. "110x140") + `asansor_kapi_cm`.
- Işık: tek `isik` alanı → `gun_isigi` + `yapay_isik` (led / floresan / diger) + `acik_floresan` + `dogal_aydinlik_alan`. "Loş" seçeneği kalktı.
- Müzik: yok / dusuk / yuksek → var / yok.
- Oturma: `mobilya_duzeni` (acik / sik_dizilmis) ve `alternatif_oturma` (var / yok) eklendi; filtreye girmez, kartta bilgi olarak gösterilir.
- Gürültü: `alanlar.olcum_cihazi` sütunu eklendi.

**Filtreler**
- "Rampa var": (rampa_var = var VE rampa_durumu = uygun) VEYA basamaksiz = var olan doğrulanmış giriş.
- "Asansörle ulaşılabilir": kat = 0 VEYA (asansor_var = var VE asansor_calisiyor = evet VE asansor_tekerlekli = uygun).
- "Doğal ışık" artık `gun_isigi = var`a bakar; `dogal_aydinlik_alan` filtreye girmez.
- Yeni filtre: "Açıkta floresan yok" (`acik_floresan = yok`).
- Filtre koşulları artık "alternatifler (VEYA) içinde koşullar (VE)" yapısında. VE grubunda doğrulanmış tek bir "hayır" (ör. rampa önü kapalı, asansör çalışmıyor) o alternatifi kesin olarak düşürür; doğrulanmamış bir koşul varsa sonuç "Bilgi eksik"tir.

**Uygulama kararları**
- Migration'lar henüz hiçbir veritabanına uygulanmadığı için yeni migration yazılmadı, mevcut dosyalar yerinde güncellendi. Supabase'e uygulandıktan sonraki değişiklikler yeni migration dosyalarıyla yapılacak.
- Önerilen giriş sırası: doğrulanmış basamaksız → doğrulanmış (rampa_var = var ve rampa_durumu = uygun) → diğerleri; grup içinde kayıt sırası korunur. En üstteki giriş yalnızca doğrulanmış basamaksız ya da doğrulanmış uygun rampalıysa "Önerilen giriş" olarak işaretlenir; yoksa etiket verilmez ve girişlerin üstünde "Bu bina için doğrulanmış erişilebilir giriş bilgisi yok" yazar (2026-11-06, Mustafa'nın kararı).
- Bağlı alanlar: rampa ayrıntıları `rampa_var = var`, asansör ayrıntıları `asansor_var = var` değilse kartta ve giriş popup'ında gizlenir. Üst alan bilinmiyorsa ya da bağlı alanın kendi verisi varsa gösterilir.
- Sınır dışı sayılar kartta uyarıyla gösterilir: eşik > 1,3 cm, kapı / asansör kapısı / mekân kapısı < 90 cm, rampa genişliği < 100 cm.
- `olcum_cihazi` seçenekleri `ses_modulu` (telefon) ve `spl_metre` olarak varsayıldı (SPEC'teki "ses modülü veya SPL metre" ifadesinden); Nergis'in listesinde seçenekler belirtilmemişti. Kullanıcı bildirimlerinde boş kalır, ekip panelden girer.
- Nergis'in listesinde karar kuralı belirtilmeyen alanlar için SPEC §2'de "Belirlenecek" yazıldı (kapi_tipi, kapi_acilma, gun_isigi, acik_floresan, dogal_aydinlik_alan, mobilya_duzeni, alternatif_oturma). Eski SPEC'teki kurallar karşılığı olan alanlara taşındı (eşik, rampa eğimi, TS EN 81-70 asansör ölçüleri).
- Örnek veri: Güney kapısının rampası var ama önü kapalı; Çalışma Salonu'nun asansörü çalışıyor ama tekerlekli sandalyeye uygun değil, açıkta floresan bilgisi teyitsiz (bekleyen bildirimi ve 1 teyidi var). Kafe'de gün ışığına itiraz var.
- Klavye testi artık "Açıkta floresan yok" filtresi → Çalışma Salonu → açıkta floresan bilgisini teyit et akışını dener.

**Açık sorular (Nergis'e soruldu, yanıt bekleniyor)**
- **Açık soru:** Rampa girişe mi bağlı, mekâna mı? Şimdilik girişin özelliği olarak tutuluyor.
- **Açık soru:** "Clear interior door width" (`ic_kapi_cm`) binanın giriş kapısını mı, mekânın kendi kapısını mı kastediyor? Şimdilik mekânın kapısı; giriş kapısı ayrıca `kapi_genisligi_cm`.
- **Açık soru:** `gun_isigi` ile `dogal_aydinlik_alan` arasındaki fark ne? Şimdilik: `gun_isigi` = mekânda gün ışığı var; `dogal_aydinlik_alan` = gün ışığı alan ayrı bir bölüm var. İkisi de tutuluyor, filtre yalnızca `gun_isigi`na bakıyor.
- Ayrıca sorulacak: Görev listesindeki Google Forms formu bu listeye dönüşecek mi, ne zaman hazır olur?

## Ekibin kriter kararları (2026-11-27)

Ekip kararları koda ve yeni migration'a (`supabase/migrations/20261127120000_kriter_kararlari.sql`) geçirildi. Eski migration'lar değiştirilmedi. Migration uzak veritabanına henüz **uygulanmadı** (onay sonrası `db push`).

**Kararlar**
1. **Rampa:** yalnızca var / yok (`gerek_yok` kalktı). `rampa_durumu` kaldırıldı. "Rampa var" = doğrulanmış `rampa_var = var` VEYA `basamaksiz = var` olan bir giriş. Rampa genişliği ve eğimi isteğe bağlı bilgi alanıdır, filtreye girmez.
2. **Önerilen giriş:** doğrulanmış basamaksız giriş; yoksa doğrulanmış rampalı giriş. İkisi de yoksa "Bu bina için doğrulanmış erişilebilir giriş bilgisi yok".
3. **Eşik:** ≤ 1,3 cm (Nergis), değişmedi.
4. **Asansör:** "Asansörle ulaşılabilir" = kat 0 VEYA (`asansor_var = var` VE `asansor_calisiyor = evet`). `asansor_tekerlekli` filtreden çıktı, kartta bilgi olarak kalır.
5. **Işık:** `gun_isigi`, `yapay_isik`, `dogal_aydinlik_alan` yerine `baskin_isik` (dogal = Ağırlıklı doğal / led / floresan / los = Loş). `acik_floresan` (var / yok) **aynen kaldı**. "Doğal ışık" = `baskin_isik = dogal`; "Açıkta floresan yok" = `acik_floresan = yok` (değişmedi). Bu karar Nergis'in `gun_isigi` / `dogal_aydinlik_alan` açık sorusunu da kapatır.
6. **Oturma:** seyrek / orta / sik aynı. Karar kuralı (TS 9111): Sık = masalar arası geçiş < 90 cm ya da sandalyeler birbirine değiyor; Orta ≥ 90 cm; Seyrek ≥ 150 cm.
7. **Gürültü ±3 dB:** yeni sayısal alan `gurultu_yogun_db` (dB, yoğun saat).
   - "Sessiz": doğrulanmış ölçüm < 47 dB ise sağlar. 47–53 "sınıra yakın" sayılır ve sağlamaz (sonuç "Uygun değil").
   - "Orta gürültü": doğrulanmış ölçüm ≤ 70 dB ise sağlar. 67–73 bandı için karar olmadığından uygulanmaz.
   - Kategori ile sayı çelişirse **sayı** esas alınır.
   - Ölçüm teyitsizse sonuç "Bilgi eksik"tir (kategori doğrulanmış "sessiz" olsa bile; ölçüm sınıra yakın çıkabilir).
   - Ölçüm yoksa kategoriye göre karar verilir; kartta "Sınıra yakınlık bilinmiyor" notu çıkar.
   - dB sayısı kartta gösterilmez (SPEC §7); kartta yalnızca not ("sınıra yakın", "çelişiyor", "doğrulanmadı") çıkar. Sayı panelde görünür.
   - Sayısal ölçümü yalnızca ekip girer; kullanıcı bildirim formunda listelenmez ve `bildirimler_yalniz_ekip_alani_check` kısıtı veritabanında da reddeder.
8. **Ölçüm cihazı:** `ipad_niosh` = "iPad + NIOSH SLM (kalibrasyon referansı)" eklendi; `alanlar_olcum_cihazi_check` kısıtı yeni migration'da yeniden tanımlandı.

**Uygulama ayrıntıları**
- Migration, kaldırılan alan ve değerlere ait `alanlar` ve `bildirimler` satırlarını siler (teyitler cascade ile). Uzak veritabanı şu an boş; eski verili bir veritabanında da yerel Postgres 15'te denendi.
- Filtrelerde sayısal ölçüm `FILTRELER[].olcum` ile tanımlanır (`src/data/kriterler.js`); karar `src/lib/eslesme.js` içinde `olcumluSonuc()` ile verilir. Sınırlar `GURULTU_SINIRLARI` sabitindedir (50 / 70 / ±3).
- Kategori teyitsiz ama ölçüm doğrulanmışsa ölçüm karar verir (sayı esas kuralı). Kategori hiç yokken doğrulanmış ölçüm de yeterlidir.
- Örnek veri: Kütüphane 42 dB (Sessiz'de uygun), Çalışma Salonu "sessiz" + 49 dB (sınıra yakın → Sessiz'de uygun değil, Orta gürültüde uygun), Yemekhane ölçümsüz "gürültülü" (bilinmiyor notu). Çalışma Salonu'nun asansörü artık "çalışmıyor" (tekerlekli uygunluğu filtreden çıktığı için "uygun değil" örneği bu şekilde korundu). Kuzey kapısının rampası `yok`.
- `src/lib/kriterler.test.js` artık her SQL fonksiyonunun ve kısıtın **son** tanımını karşılaştırır.

## Ekip kararları (2026-12-04)

1. **Kriter ve filtre yönetimi:** Kriterler ve filtreler kodda sabit değil; ekip panelden yönetir (ekle / düzenle / arşivle). Koruma: filtrede kullanılan kriter arşivlenemez; 6 sistem kriteri (`basamaksiz`, `rampa_var`, `asansor_var`, `asansor_calisiyor`, `gurultu_yogun`, `gurultu_yogun_db`) kilitli; silme yok; değişiklik kaydı e-postayla (yalnızca ekip görür). Migration: `20261204120000_kriter_filtre_tanimlari.sql`.
2. **Roller:** Ekipte rol ayrımı yok; 5 hesap eşit yetkili.
3. **Test haftasında tanımlar:** Dondurulmuyor. Filtre değişirse senaryoların beklenen sonuçları güncellenir; değişiklik kaydından takip edilir.
4. ~~**Kartta boş kriterler:** Temel kriterler veri yoksa da "Veri yok" olarak görünür; temel olmayan boş kriterler gösterilmez.~~ → **2026-12-11 kararıyla değişti:** boş kriterler yalnızca kartın katlanmış "Tüm bilgiler (N)" bölümünde görünür (orada temel olanlar "Veri yok" ile). Kartın açık kısmında eksik bilgi, özet satırlarında "Bilgi yok" ve "Doğrulanmış bilgi: d / t" ile dürüstçe gösterilir. Ayrıntı: "Sade kart (2026-12-11)".
5. **Gürültü dili:** Yaklaşık dB, "telefon desibelmetre değildir"; IEC / dB(A) iddiası yok; ±3 dB yalnızca 47–53.
6. **Yedek:** Silme geri alınamaz ve ücretsiz planda otomatik yedek yok → her migration'dan ve testlerden önce elle yedek alınır.

## Sade arayüz (2026-12-11, `ui-sade` dalı)

- Ana akış "ihtiyacını seç → sana uygun mekânlar". Filtreler "ihtiyaç" olarak iki grupta büyük aç/kapa düğmeleri (`aria-pressed`) halinde gösterilir: **Fiziksel erişim**, **Duyusal ortam** (karışık kriterli filtre "Diğer").
- Grup ve ikon tanım tablolarına eklenmedi; filtrenin koşullarında geçen kriterlerin `grup` alanından türetilir (`kat` fiziksel). İkon: koşullardaki ilk ikonlu kriter, yoksa grubun ikonu (`src/lib/ihtiyac.js`).
- Düğme açıklaması: panelde yazılan `filtre_tanimlari.aciklama`; boşsa `sabitler.js`'teki yedek metin. Yedek metinlerde sayı, dB ve tanı ifadesi yok; `ihtiyac.test.js` her yedeğin yazıldığı filtre koşullarını denetler. "Rampa var" açıklaması rampa VEYA basamaksız girişi anlatır (27 Kasım kararı 1).
- Sonuç listesi sıralı: Uygun Eşleşme → Bilgi eksik → Uygun değil (varsayılan katlı). Grup içinde önce doğrulanan ihtiyaç sayısı, sonra ad.
- Oran ("2 / 3 ihtiyaç doğrulandı"; ekran okuyucu "3 ihtiyaçtan 2 tanesi doğrulandı") yalnızca gösterimdir: her seçili filtre bir ihtiyaçtır ve `eslesme.js`'in filtre sonucu sayılır. VEYA alternatifleri ve bina girişleri orada zaten en iyi alternatife göre birleşir; kısmi alternatife puan verilmez. Durum yine `eslesme.js`'ten gelir; teyitsiz/eksik hiçbir zaman ✓ değildir.
- Boş durumlar: ihtiyaç seçilmemişse tüm mekânlar ada göre (oransız); Uygun Eşleşme yoksa not + Bilgi eksik grubu; hiç sonuç yoksa (hepsi Uygun değil) açıklama + "Seçimi temizle".
- Görünüm: her ekranda varsayılan **Liste**; harita `?g=harita` (önceki `g=liste` kararının yerine). Harita zoom kuralları aynı; yakınlaştırma/karo animasyonları kapalı. Menüde "Harita" → "Mekânlar".
- Mobilde ihtiyaç listesinin altında "Sonuçlara geç" bağlantısı (odak sonuç bölgesine taşınır).
- ~~Kart: ad, "bina · kat · tür", seçili ihtiyaçlara göre özet, "Binaya nasıl girilir", temel kriterler, "Ayrıntılar (N)", eylemler.~~ → "Sade kart (2026-12-11)".
- "Ortam sesini ölç" (`src/components/kart/SesOlcumu.jsx`, kökteki `ali-buton.jsx`'ten uyarlandı): izin istenmeden önce "Ses kaydedilmez ve hiçbir yere gönderilmez" notu görünür; 10 sn; sonuç yalnızca kategori (Sessiz / Orta / Gürültülü), 47–53 için "Sınıra yakın" notu, 70,0 = Orta; "yaklaşık" ve "Telefon bir desibelmetre değildir". Sonuç hiçbir yere yazılmaz. Mikrofon akışı bitince, iptalde, hata/izin reddinde, sekme gizlenince, sayfadan çıkınca ve kart kapanınca kapatılır; sonuç ve hatalar `role="status"` ile duyurulur. Kategori `src/lib/sesOlcumu.js` → `gurultuOlcumu()` (kural tek yerde). Ali'nin sürümündeki 67–73 "sınıra yakın" bandı ve sonucu dışarı veren geri çağırma kaldırıldı.

## Gizlilik sayfası (2026-12-11)

Kaynak `H4_Sena_Privacy_Ethics_Control_Notes.docx` (repo kökü, git'te izlenmiyor) bir denetim listesidir; 3. hafta politika metninin kendisi değildir. Metin sitenin gerçekte yaptığına göre yazıldı; çelişkiler Mustafa'ya soruldu:
- **Bölge:** ad verilmeden "Türkiye dışındaki sunucular (Supabase, Vercel)". Bölge repoda yapılandırılmamış; Tokyo/Frankfurt kararı açık.
- **İletişim / sorumlu:** "GLB 300 Grup 3 proje ekibi", e-posta yok; talepler karttaki "Hatalı bilgi bildir" formuyla (kişisel bilgi yazmadan).
- **Silme:** bildirimler, teyitler ve hatalı bilgi bildirimleri en geç **31 Ocak 2027**'de silinir (otomatik değil; ekip elle siler).
- **Anonim kimlik:** belgedeki "localStorage'da rastgele ID" yerine gerçek mekanizma: Supabase anonim oturumu, ilk bildirim/teyitte oluşur, tarayıcıda saklanır, tarayıcı verisi silinince yenisi oluşur. Sena'ya belgeyi güncellemesi iletilecek.
- **Mikrofon notu:** iki ifade birleşti: "Ses kaydedilmez ve hiçbir yere gönderilmez; yalnızca anlık ses seviyesi hesaplanır."
- **Toplanan alanlar:** belgedekilere ek olarak bildirim ve teyitte `anonim_id`, bildirim hedefi giriş de olabilir; yazıldı. IP/tarayıcı/konum bizim tablolarımızda yok, ama sağlayıcıların teknik kayıtlarında olabileceği yazıldı ("hiç tutulmaz" denmedi).
- Belgedeki "Quiet (<50 dB(A) range)" önerisi takım kuralıyla (sayı ve dB(A) yok) çeliştiği için kullanılmadı. Her sayfada kısa gizlilik notu (belge madde 1) bu işin kapsamında değil.

## Sade kart (2026-12-11)

Kart açılınca yalnızca şunlar görünür (`src/components/kart/KartOzeti.jsx`, hesaplar `src/lib/kartOzeti.js`):
1. **Ad · bina** başlıkta tek satır.
2. **Durum:** ihtiyaç seçiliyse büyük sonuç rozeti (`eslesme.js`) ve "2 / 3 ihtiyacın doğrulandı" (ekran okuyucu: "3 ihtiyacından 2 tanesi doğrulandı"). İhtiyaç seçili değilse rozet yok, "Doğrulanmış bilgi: d / t": t = kartta gösterilen temel kriterler (mekânınkiler + önerilen ya da sıradaki ilk girişinkiler; dB sayısı hariç), d = bunlardan doğrulanmış olanlar. Yalnızca sayım; yeni puan formülü yok.
3. **Üç özet satırı** (ikon + kısa sonuç + ✓ / ? / ✗; veri yoksa yalnızca "Bilgi yok"):
   - **Giriş:** `girisSirasi.js`'in önerilen girişi (doğrulanmış basamaksız, yoksa doğrulanmış rampalı) → ✓. Önerilen yoksa aynı iki kilitli kriterle `filtreSonucu()`: doğrulanmış "yok" → ✗, teyitsiz → ?.
   - **Kat erişimi:** kat 0 → "Giriş katında" ✓ (kat ekip verisi). Değilse `asansor_var = var` VE `asansor_calisiyor = evet` ile `filtreSonucu()`.
   - **Ortam:** yoğun saat gürültüsü; varsa baskın ışık ve oturma kısa ek. Doğrulanmış dB ölçümü kategoriyle çelişirse ölçümün aralığı (sayı gösterilmez), 47–53 için "sınıra yakın". Ölçüm teyitsizse ✓ değil. Herhangi bir parça teyitsizse satır ?. Bu satırda ✗ yok (ihtiyaç değerlendirmesi değil).
4. Mekân ve binasının girişleri için **hiç doğrulanmış değer yoksa** (kat sayılmaz) üç satır yerine "Bu mekân için henüz doğrulanmış bilgi yok." ve "Bilgi ekle" (bildirim formunu açar).
5. **"Tüm bilgiler (N)"** katlı: eski giriş / fiziksel / duyusal listesi olduğu gibi (içinde "Diğer girişler" ve "Ayrıntılar" yine katlı). N = mekân ve bina girişleri için kayıtlı, kartta gösterilen değer sayısı.
6. **Eylemler:** "Bilgi ekle / düzelt", "Hatalı bilgi bildir", "Ortam sesini ölç". Ses açıklaması yalnızca bu düğmeye basınca görünür; mikrofon ancak "Ölçümü başlat" ile açılır (açıklama izin isteğinden önce görünür). "Telefon bir desibelmetre değildir" kartta yalnızca ses açıklamasında geçer; gürültü notu "Gürültü sayı olarak değil aralık olarak gösterilir." oldu.
- Teyitsiz bilgi hiçbir satırda ✓ sayılmaz (`kartOzeti.test.js`).

## Geçici örnek veri (2026-12-11)

- Ekip tasarımı dolu haliyle görsün diye canlı veritabanına **88 varsayımsal alan değeri** girildi (`supabase/kontrol/ornek-veri-ekle.sql`): 14 pilot mekân ve 9 giriş. Antrenman salonu ve Fitness Center girişi bilerek boş. "Basamaksız giriş + Asansörle ulaşılabilir + Orta gürültü" seçiminde 5 Uygun, 6 Bilgi eksik (teyitsiz ve veri yok karışık), 4 Uygun değil. 49,5 dB "sınıra yakın" örneği: Çelik grup çalışma odaları.
- **İşaret:** `alanlar`'da not alanı yok ve `kaynak` yalnızca `ekip`/`kullanici` alıyor. Bu yüzden her örnek satırın `guncelleme` değeri aynı damga: `2026-12-11 11:11:11.201211+00` (ORNEK_VERI_2026-12-11).
- Yalnızca boş alanlara yazıldı (`on conflict do nothing`); 31 gerçek değer birebir aynı kaldı. Yazma panelin yoluyla yapıldı: `authenticated` rolü + ekip üyesi kimliği → RLS ve `alan_kontrol` trigger'ı devrede; hiçbiri kapatılmadı.
- **Silme:** `supabase/kontrol/ornek-veri-sil.sql` yalnızca bu damgalı satırları siler. Ekip bir örnek değeri panelden değiştirirse damga değişir ve o satır silinmez. Yerel PG 15'te canlının kopyasıyla denendi: ekleme 88, tekrar ekleme durur, ekip olmayan kimlik reddedilir, silme sonrası veri birebir öncekiyle aynı. Öncesinde yedek alındı (`~/sensorymap-yedek/yedek-2026-12-11-ornek-oncesi.*`).
- Sitenin üstünde "Bazı bilgiler test amaçlı örnek veridir." uyarısı: `src/sabitler.js` → `ORNEK_VERI_UYARISI`. Veri silinince `false` yapılacak.
- Kart, ortam satırı: ihtiyaç seçili değilken ✓ yerine "Doğrulandı" yazısı (✓ "ihtiyacı karşılıyor" gibi okunmasın).

## Puanlı kart ve liste (2026-12-11)

- Kartın üstünde iki puan: **Fiziksel erişim** (giriş: basamaksız ya da rampa; kat erişimi: giriş katı ya da çalışan asansör) ve **Duyusal ortam** (gürültü, ışık, oturma). Her biri Uygun ✓ / Bilgi eksik ? / Uygun değil ✗ ve "X/Y doğrulandı". Altında kısa ayrıntı (önerilen giriş, kat, ortam).
- Kural (`src/lib/puan.js`, tanımlar `src/sabitler.js` → `PUAN_GRUPLARI`): her öğe `eslesme.js`'in `filtreSonucu()`'yla değerlendirilir. Doğrulanmış olumsuz varsa Uygun değil; yoksa teyitsiz ya da eksik varsa Bilgi eksik; hepsi doğrulanmış ve olumluysa Uygun. "X/Y doğrulandı": doğrulanmış bilgiyle karara bağlanan öğe sayısı (olumlu ya da olumsuz) / öğe sayısı.
- Öğeler varsayılan filtrelerle aynı (`puan.test.js` denetler): giriş = "Rampa var", kat = "Asansörle ulaşılabilir", gürültü = "Orta gürültü" (dB ≤ 70 kuralı dahil; Sessiz ve Orta olumlu, Gürültülü olumsuz), ışık = "Açıkta floresan yok". **Fark:** oturmada Seyrek **ve Orta** olumlu ("Seyrek oturma" filtresi yalnızca Seyrek). Baskın ışık türü puana girmez, ayrıntı metninde görünür.
- Puanlar ihtiyaçtan bağımsızdır: "Sessiz" seçiliyken sınıra yakın (47–53) bir mekân ihtiyaçta Uygun değil, Duyusal ortamda Uygun olabilir (Orta gürültü eşiği).
- İhtiyaç seçiliyse puanların üstünde durum rozeti ve "2 / 3 ihtiyacın doğrulandı" (durum `eslesme.js`). "Doğrulanmış bilgi: X / N" satırı kaldırıldı.
- "Tüm bilgiler (N)": N, katlı bölümde çizilen kriter satırı sayısıdır; liste ve sayı aynı fonksiyondan gelir (`tumBilgiler()`).
- Liste satırında kısa puan: "Fiziksel ✓ · Duyusal ?" (ekran okuyucu: "Fiziksel erişim: Uygun. Duyusal ortam: Bilgi eksik.").
- Etiketler sadeleşti (canlıda panelin yoluyla, değişiklik kaydında): "Eşik yüksekliği" → **"Kapı eşiği"**, "Kapı net genişliği" → **"Kapı genişliği"**; değerler aynı. `src/data/kriterler.js` uygulanmış migration'ın başlangıç bloklarının kaynağı olduğu için değişmedi; yerel örnek modda eski etiketler görünür.

## Kart/liste ayrımı, tanıtım ve arama (2026-12-11)

- **İhtiyaç seçiliyse** kartta ve listede yalnızca ihtiyaç satırları görünür (rozet, kartta "2 / 3 ihtiyacın karşılandı", listede "2 / 3 ihtiyaç karşılandı", ihtiyaç başına ✓ / ? / ✗; durum `eslesme.js`). **Seçili değilse** yalnızca iki puan: kartta Fiziksel erişim / Duyusal ortam satırları ("2/3 bilgi doğrulandı"), listede "Fiziksel ✓ · Duyusal ?". İhtiyaç oranında "doğrulandı" yerine "karşılandı": puanlardaki "bilgi doğrulandı" ile karışmasın.
- **Tanıtım** ("SensoryMap nedir?") ana sayfanın en üstünde; "Kapat" tercihi `localStorage` (`sensorymap.tanitimKapali`, try/catch: depolama kapalıysa yalnızca o açılışta kapanır); kapanınca odak arama kutusuna. Aynı metin Hakkında sayfasında.
- **Arama** ("Nereye gideceksin?", `src/lib/arama.js`): mekân, bina ve giriş adında; Türkçe harf, aksan ve büyük/küçük harf farkı yok sayılır; sorgunun her kelimesi geçmeli. Yalnızca listeyi daraltır; durum ve sıra `eslesme.js` / `ihtiyac.js`. URL'de `?q=`; haritada yalnızca bulunan mekânlar, onların binaları ve girişleri gösterilir ve sonuçlar çerçevelenir. Kart açıkken harita o mekâna (en az zoom 18) yakınlaşır. Sonuç sayısı `role="status"` ile duyurulur; sonuç yoksa "Bu adla mekân bulunamadı" ve "Aramayı temizle".
- `?ornek=1` eklenmedi; puan tanımlarındaki farklar (oturmada Orta, ışıkta yalnız açıkta floresan) olduğu gibi.

## Giriş bandı (2026-12-11)

- Ana sayfanın üstünde tam genişlikte lacivert bant (gölge ve animasyon yok): sayfanın h1'i "Kampüste sana uygun mekânı bul", tek cümlelik alt başlık, en az 56 px yüksekliğinde büyüteç ikonlu arama kutusu ("Nereye gideceksin?"), üç adım (İhtiyacını seç · Mekânı bul · Bilgisini oku) ve "Kimin için?" satırı + Hakkında'ya "Nasıl çalışır?" bağlantısı.
- Bant her zaman görünür ve kısadır: mobilde ekranın yarısını geçmez (375×812'de 284 px; 360×640'ta 292 px). Uzun tanıtım ve "Kapat"/localStorage kaldırıldı; uzun metin yalnızca Hakkında'da.
- Bandın altında gövde en fazla 1200 px ve ortalı: solda "İhtiyaçlarını seç", sağda Liste/Harita ve sonuçlar. Eski sol sütun başlığı ve oradaki arama kutusu kaldırıldı. Arama, ihtiyaç seçimi ve URL (`?q=`, `?f=`, `?g=`, `?hepsi=`) aynı.
- Odak sırası: arama → "Nasıl çalışır?" → ihtiyaçlar → Liste/Harita → sonuçlar (`npm run klavye` denetler).
- "İhtiyaçlarını seçersen…" notunun kesilmesi: masaüstünde kart açıkken kart listenin sağ 400 px'ini örtüyordu. ≥ 1200 px'te listeye kart kadar sağ boşluk verilir; 701–1199 px'te kart sağ sütunu tamamen kaplar (yarım örtme yok).

## Arama önerileri (2026-12-11)

- Arama kutusu ARIA 1.2 combobox (liste otomatik tamamlama): yazarken öneri listesi açılır; ↑/↓ gezinir, Enter seçer, Esc listeyi kapatır (açık kartı kapatmaz); odak kutuda kalır, etkin öneri `aria-activedescendant` ve `aria-selected` ile bildirilir; öneri sayısı arama sonucu satırında (`role="status"`). Fare ve dokunma: öneriye tıklamak seçer. Yeni bağımlılık yok.
- Öneriler (`oneriler()`, `src/lib/arama.js`) en fazla 8, iki grup: **Mekânlar** (ad · bina; adı ya da türü eşleşen) ve **Binalar** (adı ya da bir girişinin adı eşleşen; giriş eşleşmesinde giriş adı gösterilir). Önce mekânlara 5, binalara 3 yer; biri azsa kalan diğerine. Sıra: ad sorguyla başlıyorsa önce, sonra adda/türde geçen, sonra yalnız girişte geçen; eşitlikte Türkçe ad.
- Normalizasyon aramayla aynı (`sadelestir`). Ek olarak "cafe" ve "kafe" aynı kelime sayılır (The House Cafe, Mobil Cafe girişi "kafe" aramasında çıksın). Mevcut arama da artık mekân türünde arar.
- Mekân seçilince kart açılır (`?q=` korunur); haritadaysa harita o mekâna yakınlaşır. Bina seçilince `?q=` binanın adı olur ve sorgu bir bina adıyla birebir aynıysa liste ve harita yalnızca o binanın mekânlarını gösterir. **2026-12-18'de değişti:** bina önerisi artık bina panelini açar; bkz. "UI/UX yenileme → Arama: bina önerisi".

## UI/UX yenileme (2026-12-17/18, Aşama 3)

Kaynak: `docs/UX-INCELEME.md` (bulgular B-01…B-16, kararlar K-1…K-7) ve `docs/UX-TASARIM-YONLERI.md` (seçilen yön: karma). Durum mantığı değişmedi; `eslesme.js`, `girisSirasi.js`, `ihtiyac.js`, `kartOzeti.js` kuralları aynı. Veri modeli, SQL, RLS ve veritabanı fonksiyonlarına dokunulmadı.

- **Görsel sistem:** tek kaynak `src/stil/tokenlar.css`. Taban yazı 18 px, ölçek 14/15/18/22/28/36; gövde metni kontrastı 16,2:1, tüm metin çiftleri ≥ 6,9:1. Tek vurgu rengi (lacivert), gölge yok, yumuşak zemin. Dokunma hedefleri 48/56 px. Koyu tema ve `prefers-contrast: more` token düzeyinde.
- **İki ayrı katman (K-1):** güvenilirlik "Doğrulandı / Doğrulanmadı / Bilgi yok" (dolgusuz etiket, kendi ikonu, ✓ yok); uygunluk "Uygun / Bilgi eksik / Uygun değil" (plaka; ✓ yalnızca Uygun'da). Plakalar gri tonlamada da şekille ayrılır: dolu daire, kesikli daire, kare. İhtiyaç seçilmemişken "Uygun" sözcüğü hiçbir yerde yok; satırlar olgu + güvenilirlik ("Ortam: Orta gürültü · Doğrulandı · ekip yerinde, 2 Kas"). Tanımdaki seçenek etiketi "Uygun" içeren değer (asansör sandalyeye) kartta "Sığıyor / Sığmıyor" yazılır (`src/lib/gorunenDeger.js`). Görünen her metinde kök "doğrula"; "teyit" yalnızca kod ve veritabanı adlarında. Bilgi eksik ↔ Uygun değil farkı plakanın göründüğü her yerde tek cümle.
- **Puanlar** ("Fiziksel / Duyusal" rozetleri) arayüzden kalktı; `puan.js` kodda kalır.
- **Kabuk (K-2):** menü, örnek veri bandı ve alt bilgi sayfa akışında (sabit/yapışkan değil). Bant tek satır `<details>`, kapatılamaz. Kart masaüstünde üçüncü sütun, mobilde tam ekran; "Kapat" kendi satırında ve panelin içinde yapışkan.
- **Katkı (K-3):** her "Bilgi eksik" ihtiyacın yanında "Bu bilgiyi biliyorum" (form eksik kriter seçili açılır; listede `?bildir=<filtre>`). Bir kişinin bildirdiği değerler "Doğrulanmayı bekleyen bilgiler" bölümünde, katlı bölüme inmeden "Bu bilgiyi doğrula" ve "Farklı, düzelt" ile.
- **Bina paneli (K-4):** `/bina/:id`, mekân kartıyla aynı kabuk (`PanelKabugu`): doğrudan bağlantı, sayfa başlığı, odak yönetimi, Esc / Kapat / geri tuşu. Aynı adres deseni `/mekan/:id` için zaten geçerliydi; iki panel birbirine geçerken geçmişte yer değiştirir (`binaGecisi`, `kartGecisi`). Giriş noktaları: aramada bina önerisi (eskiden listeyi süzüyordu), haritadaki bina penceresi, kartta bina adı.
- **Duyusal mod:** az renk, hareket yok, harita çizilmez (yalnızca liste). Tercih yalnızca `localStorage` (`sensorymap.duyusalMod`, try/catch); gizlilik sayfasında birebir not. `prefers-reduced-motion` moddan bağımsız.
- **Küçük fikirler:** güvenilirlik etiketinin yanında kim/ne zaman; gürültüde ölçüm tarihi; ses ölçümü kartta kayıtlı kategoriyle yan yana. Hiçbirinde dB yok. Asansör kabin/kapı ölçüleri kat satırında (B-07). "En sakin saat" önerisi çıkarıldı (K-5).
- **Performans (B-13):** harita ve ekip paneli `React.lazy`; ana paket 579 KB → 365 KB (gzip 174 → 116). Liste Leaflet indirmeden çalışır.
- **Metinler:** arayüz metinleri `src/metin/tr.js` (`sabitler.js` yeniden dışa verir).
- **Yeni geliştirme bağımlılıkları (0 TL):** `jsdom` (bileşen testleri gerçek DOM'a çizilsin: dB, ✓ ve önerilen giriş kuralları ekranda denetlenir); `axe-core` (erişilebilirlik denetimi). axe, `vitest-axe` ile jsdom'da değil Playwright ile gerçek Chrome'da çalışır (`npm run kabul`), çünkü jsdom yerleşim ve renk hesaplamaz: kontrast, hedef boyutu ve taşma ancak gerçek tarayıcıda ölçülür. Çalışma zamanına yeni bağımlılık eklenmedi.
- **Kabul testleri:** `npm run kabul` 320 px ve yazı %200'de (375/1280) taşma olmadığını, menünün ve "Kapat"ın ekranda olduğunu, kabuğun sabit olmadığını denetler; axe-core ile 375/1280 px'te 9 sayfada critical/serious ihlal olmamalı. `npm run klavye` bina önerisi → panel → Esc ve geri tuşu adımlarını da içerir.

### Arama: bina önerisi (2026-12-18)

- **Önce:** öneri listesinden bina seçilince `?q=` binanın adı olurdu; liste ve harita yalnızca o binanın mekânlarını gösterirdi. Kullanıcı girişleri görmezdi.
- **Şimdi:** bina önerisi bina panelini açar (`/bina/:id`): önerilen giriş (ya da sabit "doğrulanmış erişilebilir giriş bilgisi yok" metni), diğer girişler ve binadaki mekânlar; mekâna tıklayınca kart. `?q=` ve `?f=` olduğu gibi kalır; Esc, "Kapat" ya da geri tuşu paneli kapatır, odak arama kutusuna döner (`npm run klavye` denetler).
- **Değişmeyenler:** mekân önerisi kartı açar; Enter'la öneri seçmeden aramak listeyi daraltır; sorgu bir bina adıyla birebir aynıysa (ör. elle "Büyük Ambar" yazılırsa) liste yine yalnızca o binanın mekânlarını gösterir (`arama.js`, `arama.test.js` değişmedi). Öneri sırası, gruplar, Türkçe normalizasyon, "cafe/kafe" aynı.
- **15 sorgu senaryosu:** senaryo listesi repoda yok (`CONTEXT.md`: Furkan'ın teslimleri arasındaydı, teslim edilmedi). Bu yüzden senaryo bazında eşleştirme yapılamadı. Etkilenebilecek senaryo türü yalnızca bir tane: **"öneriden bina seçip o binanın mekânlarını bul"**. Beklenen sonuç "liste yalnızca o binanın mekânları" yerine "bina paneli açılır, mekânlar panelin içinde listelenir" olmalı. Bina adını yazıp öneri seçmeden arayan, mekân önerisi seçen, ihtiyaç süzen ve "giriş adıyla bina bulma" ("Mobil Cafe" → Ana Fabrika önerisi) senaryoları aynı sonucu verir; sonuncusunda öneri seçilirse yine panel açılır. Senaryo listesi gelince satır satır işaretlenecek.

## Arayüz yeniden tasarımı (2026-12)

Dal `ui-yeniden`, 2026-12-19. Amaç: sade, tek işe odaklı arayüz. Denetim, dosya planı ve kontrast: `docs/ui-denetim.md`; görüntüler `docs/ekran/once/` ve `docs/ekran/sonra/`. Durum mantığı, veri modeli, SQL, RLS, gizlilik metni ve panelin işlevi değişmedi. Örnek veride 255 ihtiyaç birleşiminin hepsinde bölümler, üyeler ve sıra eski arayüzle birebir aynı.

- **Rotalar:** `/` (Bul; harita `?g=harita`), `/mekan/:id` ve `/bina/:id` artık kendi sayfaları (panel değil), `/hakkinda`, `/gizlilik`, `/panel`. Eski adresler ve `?f= ?q= ?g= ?hepsi= ?bildir=` çalışır. Yeni: `?b=<bina>` ve `?m=<mekân>` haritada seçili olanı tutar; geri dönünce alt sayfa açık kalır.
- **Geri:** ihtiyaçlar, kaydırma konumu ve odak (açılan satır) korunur (`KaydirmaYonetimi.jsx`, yalnızca bellekte). Esc artık sayfadan çıkarmaz; yalnızca alt sayfayı, öneri listesini ve harita penceresini kapatır.
- **Kabuk:** giriş bandı, tanıtım ve "Menü" düğmesi kalktı. Üst çubukta Hakkında ve "Duyusal mod"; panel bağlantısı altbilgide "Ekip girişi". Kabuk yine sayfa akışında (K-2).
- **İhtiyaç seçimi:** seçili = dolu renk + dolu kutu; ✓ kullanılmaz, çünkü ✓ yalnızca "Uygun" demek (K-1). Açıklamalar "Bu seçenekler ne demek?" içinde.
- **Seçim çubuğu:** "2 ihtiyaç seçili · 5 mekân" ve "Temizle". Yapışkan olan tek öğe; yüksekliği 32rem'den az ekranda ve büyük yazıda akışta kalır.
- **Sonuçlar:** üç bölüm; "Uygun değil" kapalı başlar. Satır tek bağlantı, içinde düğme yok; yalnızca karşılanmayan ya da eksik ihtiyaçlar yazılır (B-12). Uygun yoksa "Bir ihtiyacı kaldır" çipleri.
- **Mekân sayfası sırası:** sonuç, Giriş, Kat erişimi (B-07), Ortam, Tüm bilgiler (katlı), Bilgi ekle ya da düzelt, Konum. "Bu bilgiyi biliyorum" listeden buraya taşındı; bekleyen doğrulamalar katlı değil (K-3). Küçük harita Leaflet indirmeden çizilir (OSM karoları).
- **Harita:** bina penceresi yerine alt sayfa (mobilde ekranın, genişte haritanın altında), listeyle aynı satır bileşeni. ≥ 1024 px'te solda liste; satıra gelince işaretçi vurgulanır. Zoom kuralı ve B-09 aynı. Duyusal modda harita çizilmez.
- **Sözlük korundu:** "Doğrulandı / Doğrulanmadı / Bilgi yok". "Teyit" yasağının yazılı gerekçesi sade dil ve tek kök (UX-INCELEME B-04 → K-1), bu yüzden geri alınmadı. "Uygun": "Seçtiğin her ihtiyaç doğrulanmış bilgiyle karşılanıyor." Oran: "2 / 3 ihtiyaç karşılanıyor". Metinler "sen" diliyle, `src/metin/tr.js`.
- **Token dosyası:** `src/stil/tokenlar.css` tek kaynak (petrol `#0B5C6B`, taban 18 px, gölge yok). Stiller `src/stil/*.css`; `index.css` yalnızca içe aktarır. Kontrast `npm run kontrast` ile denetlenir.
- **Önceki kararlardan değişenler:** kart paneli (K-2, üçüncü sütun), bina paneli kabuğu (K-4) ve giriş bandı (2026-12-11) yerini sayfalara bıraktı.
- **Kabul betiği:** axe ölçümü sayfanın sonuna kaydırılarak yapılır; yapışkan çubuk o sırada altındaki bağlantıyı örterse "hedef boyutu" bulgusu kaydırma konumuna göre değişiyordu.
- **Kodda kalanlar:** `puan.js` (önceki karar) ve yalnızca testlerin kullandığı bazı yardımcılar (`kartOzeti.js`, `kartGecisi.js`) mantık testleri değişmesin diye silinmedi.

## Topluluk düzenlemesi (2026-12-19)

Dal `topluluk`, henüz `main`'de değil. Plan: `docs/topluluk-plan.md`; canlıya geçiş: `docs/topluluk-canliya-gecis.md`; görüntüler: `docs/ekran/topluluk/`.

**Ne aynı kaldı, ne değişti**
- **Aynı:** bir değer, onu giren dışında **2 bağımsız kişi** (ya da ekibin yerinde kontrolü) doğrulayınca "Doğrulandı" olur. Doğrulanmamış bilgi hiçbir ihtiyacı "Uygun" yapmaz; `eslesme.js` ve `girisSirasi.js` değişmedi.
- **Değişti:** doğrulanmış değerden farklı bir bilgi artık beklemez, hemen görünür ve alan "Doğrulanmadı" olur. Önceki değer altında küçük satırda kalır. Bunun bedeli: tek kişi, doğrulanmış bir bilgiyi geçici olarak "Bilgi eksik"e düşürebilir. Karşılığı: hız sınırı, "Son değişiklikler" ve tek tıkla geri alma.
- **Ekip onay kuyruğu zaten yoktu.** "Bekleyen bildirimler" sekmesi yalnızca listeydi; yerini "Son değişiklikler" aldı.

**Kurallar**
- ~~Düzenlenebilen 17 kriter seçeneklidir; sayılar, saatler ve giriş türü kapalı.~~ Aynı gün değişti: dB dışında her kriter açık (aşağıda "Herkes düzenler").
- Ekip dB ölçümü olan mekânda yoğun saat gürültüsü düzenlenemez ve oylanamaz; ölçüm doğrulanmamış olsa da. "Şu an nasıl?" açık kalır.
- 2 "Hayır" → "Doğrulanmadı" + "Tartışmalı"; panelde ayrıca işaretlenir. Oylar değerin sürümüne bağlıdır: değer değişince eski oylar sayılmaz. İtiraz edenlerden biri vazgeçerse doğrulama geri gelir.
- "Şu an nasıl?" iki saat görünür, kayıtlı bilgiyi ve eşleşmeyi değiştirmez. "Buraya gittin mi?" gürültüyü sormaz; gürültü anlıktır.
- Hangi bilginin yanlış olduğu belli değilse (ihtiyaç birden çok yolla karşılanabiliyorsa) oy verilmez, seçim açılır.
- Hız sınırı: 10 dakikada 10 düzenleme, 30 oy. Katkıları geri alınan oturumda 3 ve 10.
- Serbest metin yalnızca sayfanın en altındaki "Hatalı bilgi bildir"de; yalnızca ekip okur.
- "Bilgi ekle / düzelt" formu kalktı; "Bu bilgiyi biliyorum" ilgili satırın seçimini açar.

**Testler canlıdan ayrıldı:** geliştirme sırasında yeni bir test dosyası yanlışlıkla `.env`'deki canlı Supabase'e bağlandı. Canlıda bir anonim oturum açıldı; `alan_duzenle` canlıda olmadığı için veri yazılmadı. Artık testler `.env` okumaz ve ağ isteği yapamaz (`vite.config.js`, `src/test/agYok.js`).

### Gizlilik: Sena'nın onayına sunulacak

Gizlilik sayfasının metni değişti (`src/metin/tr.js` → `gizlilik`). Onay istenen maddeler:
1. **Yeni kaydedilenler:** düzenleme (eski ve yeni değer), evet/hayır cevapları (değiştirilirse eskisi de), hazır etiketler, "Şu an nasıl?" cevabı; hepsi tarih ve anonim kimlikle.
2. **"Şu an nasıl?" cevabındaki kimlik 24 saat sonra silinir;** cevap kimliksiz kalır.
3. **Diğer kayıtlarda kimlik proje sonuna kadar kalır** (en geç 31 Ocak 2027, elle: `supabase/kontrol/topluluk-sil.sql`). Gerekçe: kendi bilgisini doğrulamayı engellemek ve zararlı katkıları toplu geri almak.
4. **Ekip kimliği değil, 8 karakterlik kısa kodu görür.** Aynı koda ait katkılar yan yana görülebilir.
5. **Gizli puan:** anonim kimlik başına, yalnızca hız sınırını belirleyen bir sayı. Sayfada yazıyor; kişiye gösterilmiyor.
6. **Ses ölçümü:** "Oyuma ekle" denirse yalnızca kategori ve saat kaydedilir.
7. **Turnstile** şimdilik kapalı. Açılırsa Cloudflare teknik bilgi (IP, tarayıcı) işleyebilir; sayfaya bölüm kendiliğinden eklenir.

## Görsel dil (2026-12-19)

Dal `gorsel-dil` (`topluluk`'tan açıldı). Yalnızca görünüm ve sadelik değişti; durum mantığı, veri, RLS ve rotalar aynı. Görüntüler: `docs/ekran/gorsel-once/`, `docs/ekran/gorsel-sonra/`.

- **Gerekçe:** siteyi tekerlekli sandalye kullananlar, hareket kısıtı olanlar, az görenler ve gürültüye, ışığa, görsel kalabalığa hassas olanlar kullanacak. Tek ölçüt: sakin, okunaklı, tahmin edilebilir.
- **Eski palet neden bırakıldı:** petrol ana renk başlıkta, bağlantılarda, ikonlarda, düğmelerde ve işaretçilerde aynı anda duruyor, parlak durum renkleriyle yarışıyordu; önceki görüntülerde birçok ekranda 4 renk vardı. Soğuk gri-beyaz zemin parlaktı.
- **Palet:** tek kaynak `src/styles/tokens.css` (eski `src/stil/tokenlar.css`). Sıcak kırık beyaz zemin, antrasit metin, sakin koyu mavi ana renk, aynı soluklukta dört durum rengi. Durum zemini yalnızca rozette; kart, şerit ve başlık renksiz. Menü, altbilgi, ikincil düğmeler ve Liste / Harita düğmesi nötr. Bir ekranda en fazla 3 renk: `npm run ekran` sayar.
- **`--kontrol-kenar`:** verilen `#8A8F96` zeminde 2,99:1 kaldığı için `#888D94` (3,07:1).
- **Font:** Atkinson Hyperlegible (Braille Institute, SIL OFL), `@fontsource` ile kendi sunucumuzdan; Google'a istek yok. 4 boy (15 / 18 / 22 / 28), 2 ağırlık (400 / 700); kalın yalnızca mekân adı ve başlıklarda. Harita etiketleri de 15 px.
- **Şekiller:** Uygun ✓ daire, Bilgi eksik ? kesikli daire, Uygun değil ✕ kare, Bilgi yok —. Doğrulandı ve Doğrulanmadı mühür ve kum saatini korur: ✓ bilginin durumu için hâlâ kullanılmaz (K-1). Güvenilirlik rozeti kenarsız, uygunluk rozeti kenarlıdır. Gri tonlu görüntüler: `*-gri-*.png`.
- **Önceki karardan değişen:** seçili ihtiyaç düğmesinde artık ✓ var (önce "dolu kutu, ✓ yok" idi). İkonun yerine geçer, düğme oynamaz.
- **Duyusal mod:** renk kalmaz, boşluklar bir adım büyür, geçiş ve harita yok.
- **Koyu tema:** harita karoları ayrıca biraz karartılır (parlama).
- **Kalkanlar:** üst çubuktaki slogan, "Önce ihtiyacını seç…" satırı (başlığı tekrarlıyordu), emoji ikonlar, gölgeler, Vite'ın mor `favicon`'u (yerine sade konum işareti).
- **Denetim:** `npm run kontrast` açık, koyu, duyusal ve yüksek kontrast modlarında metin ≥ 4,5, kontrol kenarı ≥ 3 ister. `npm run build` öncesinde çalışır; sorun varsa uyarır, derlemeyi durdurmaz.

## Herkes düzenler: aralıklar ve mekân türü (2026-12-19, Bölüm A)

Dal `topluluk`. Migration `20261219180000_aralik_ve_tur.sql`, geri alması `supabase/geri-al/`.

- **Her kriter kullanıcıya açık;** tek istisna `gurultu_yogun_db`. Eski "sayısal alanlar kapalı" kararı kalktı.
- **Sayı yazılmaz, aralık seçilir.** Sınır, kriterin önerilen sınırıyla aynıdır; panelde sınır değişirse seçenekler de yeniden üretilir:

| Bilgi | Seçenekler |
|---|---|
| Eşik | Eşik yok · Alçak (1,3 cm'ye kadar) · Yüksek (1,3 cm'den fazla) |
| Kapı, iç kapı, asansör kapısı genişliği | Geniş (90 cm ve üzeri) · Dar (90 cm'den az) |
| Rampa genişliği | Geniş (100 cm ve üzeri) · Dar (100 cm'den az) |
| Rampa eğimi | Hafif (en fazla %8) · Dik (%8 üzeri) |
| Açık saatler | Yalnızca hafta içi · Hafta içi ve hafta sonu · Her zaman (24 saat) |
| Asansör kabini | 110 × 140 cm ya da daha büyük · 110 × 140 cm'den küçük |

  Rampa eğimindeki %8 kriterin açıklamasındaki kuraldan alındı. Açık saatler ve kabin yanıtları öneridir; ekip panelden değiştirebilir.
- **Saklama:** aralık `alanlar.deger` içinde `<=1.3`, `>1.3`, `>=90`, `<90` olarak durur. Ekibin kesin sayısı seçilen aralığın içindeyse değişmez ("zaten böyle").
- **Eşleşme:** `eslesme.js` değişmedi. `eslesmeDizini()` (`src/lib/aralik.js`) doğrulanmış aralığı aynı kurala sokar; filtre sınırı aralığın içinden geçiyorsa sonuç "Bilgi eksik"tir. Doğrulanmamış aralık hiçbir zaman "Uygun" yapmaz.
- **Mekân türü** artık kriter (`mekan_turu`): panelden yönetilir, kullanıcı değiştirebilir. Satırı yoksa `mekanlar.tur` geçerlidir. Yeni türler: spor, koridor.
- **Açık kalan gerilim:** ekip dB ölçümü olan mekânda yoğun saat gürültüsü (kategori) yine kullanıcıya kapalı. Önceki onaylı karar böyle ve ölçüm kategoriden önce geliyor; kullanıcı "Şu an nasıl?"ı kullanır. `kat` kriter değil ekip verisidir, o da kapalı.

## Görsel dil: kalan farklar (2026-12-19, Bölüm B)

Palet, yazı ve bileşenler yukarıdaki "Görsel dil" bölümünde yapıldı. Eklenenler: Hakkında'da "Kimin için?" ve "Nasıl kullanılır?"; seçim düğmelerinde Evet / Hayır eşit ağırlıkta, açık ve koyu temada. Liste / Harita düğmesinin seçili hâli bilerek nötr: yanında üç durum rengi varken ana renk dördüncü olurdu.

## Karşılama ve kişisel sıralama (2026-12-19, Bölüm C)

- **Karşılama** (`Sihirbaz.jsx`): seçim yoksa listenin üstünde üç adım. Amaca dokunmak doğrudan ilerletir. Adım 2–3'ün seçenekleri filtre tanımlarından gelir, bu yüzden "Orta gürültü" de listede. "Şimdilik geç" yalnızca o sekme için; bir sonraki girişte yeniden sorulur.
- **Kısaca yaz** (`metindenIhtiyac.js`): sabit sözcük tablosu, yalnızca tarayıcıda. Kutuda yazım denetimi kapalı, çünkü bazı tarayıcılar metni dışarı gönderir. Emin olunmayan sözcükler ("kalabalık", "aydınlık") bilerek eşlenmedi.
- **Seçim adres çubuğuna yazılmaz.** Önceden `?f=` her seçimde adrese giriyordu; adres her yenilemede barındırma sunucusuna gittiği için "bize gelmez" sözü doğru olmazdı. `?f=` bağlantıları çalışır ve önceliklidir, saklı seçimi değiştirmez ("Kendi seçimime dön"). Paylaşmak için Değiştir'in altında "Bu seçimi bağlantı olarak kopyala".
- **Sıralama** (`kisiselSira.js`): tür → doğrulanmış karşılanan → eksik bilgi → "Şimdi: Sessiz" → ad. Bölümler değişmez. Doğrulanmamış tür değişikliği sayılmaz, önceki tür geçerli kalır. Amaç → tür: ders = kütüphane ve çalışma alanı, yemek = yemekhane ve kafe (kafelerde de yemek var; kullanıcı düzeltmesi), kahve = yalnızca kafe, spor = spor alanı.
- **Neden satırı** oran satırının yerini aldı (yalnızca listede). Bölümü belirleyen neden önce yazılır.
- **Yalnızca amaç seçiliyse** "Uygun" bölümü yoktur: "Ders çalışmak için" ve "Diğer mekânlar".
- **Seçim çubuğu** artık yalnızca "Değiştir" açıkken görünür; özet satırıyla aynı şeyi söylüyordu.

### Gizlilik: Sena'nın onayına sunulacak

Gizlilik sayfasına yeni bölüm, "İhtiyaç seçimlerin":
1. "İhtiyaç seçimlerin yalnız kendi cihazında saklanır, bize gelmez; istediğin an silebilirsin."
2. Kısaca yazılan cümle yalnızca tarayıcıda işlenir; gönderilmez, saklanmaz.
3. Bağlantı paylaşılırsa ihtiyaçlar bağlantının içinde yazar ve adres barındırma hizmetine de gider.

## Doğrulama kalktı (2026-12-25)

Mustafa'nın kararı: hiçbir bilgide doğrulama yok. Migration `20261225120000_dogrulamasiz.sql`, geri alması `supabase/geri-al/`.

- Değeri olan her satır kesindir (`alan_kesin` trigger'ı). Kullanıcının değişikliği onay beklemez, hemen herkese görünür ve eşleşmeye yansır. Mevcut "teyitsiz" satırlar kesinleşir; arayüz veriyi yüklerken de aynısını yapar (`src/lib/veri.js` `kesinlestir`), migration uygulanmadan önce de doğrulamasız görünür.
- Eşleşme motorunun "teyitsiz asla Uygun değildir" kuralı yerinde kaldı (güvenlik ağı); ona teyitsiz değer ulaşmaz.
- Ziyaretçi sayfalarında "Doğrulandı / Doğrulanmadı" etiketi, "Bu bilgi doğru mu? / yanlış mı?", "Buraya gittin mi?", "Doğrulanmayı bekleyen diğer bilgiler" ve "Önceki doğrulanmış bilgi" kalktı. Yalnızca "Bilgi yok" etiketi kalır. Panel durumları görmeye devam eder.
- "Şu an nasıl?" cevabı kayıtlı bilgiyi de değiştirir: gürültü → yoğun saat gürültüsü; kalabalık → oturma yoğunluğu (az → seyrek, orta → orta, çok → sık). Ses ölçümündeki "Oyuma ekle" de aynı yoldan gider; mikrofon sonucu yine yalnızca düğmeye basınca gönderilir.
- Ekip ölçümü (dB) olan mekânda da gürültü kategorisi değiştirilebilir; en yeni bilgi geçerlidir (`olcumGecerli`, `src/lib/dizin.js`).
- Kartta her tarih tam yazılır: "17 Aralık 2026, 14:32". Ses ölçümü sonucu başlangıç–bitiş saatini ve süresini gösterir.
- Bilinen risk: yanlış bilgi, düzeltilene kadar erişilebilirlik ihtiyacı olan kişiyi yanıltabilir. Ekip "Son değişiklikler"den geri alabilir.
- Açık iş: `supabase/tests/senaryolar.sql` hâlâ eski doğrulama kurallarını sınıyor; güncellenmeli. Paneldeki "yerinde doğrulandı" işareti artık sonucu değiştirmiyor.
