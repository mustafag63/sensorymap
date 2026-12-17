# SensoryMap: UI/UX incelemesi, Aşama 1 (2026-12-17)

**Kapsam:** Ana sayfa, ihtiyaç seçimi, sonuç listesi, harita, mekân kartı, bildirim ve teyit akışı, ses ölçümü, durum ekranları, Hakkında, Gizlilik ve panel. Önceki denetim (`docs/UX-DENETIM.md`, 2026-12-11) ve o denetimin düzeltmeleri (A/B/C commit'leri) **sonrasındaki** hâl incelendi. Önceki bulguları tekrar etmedim. Hâlâ açık olanları "(UX-DENETIM P…)" diye işaretledim.

**Yöntem**
- **Canlı site** (https://sensorymap-green.vercel.app): yalnızca okuyarak gezildi, canlı veritabanına yazılmadı. Playwright + sistem Chrome ile 375×812 ve 1280×800 px'te çalışıldı. Ek olarak 320 / 640 px reflow, **yalnız yazı %200** (`html { font-size: 200% }`, Android/iOS "yazı boyutu" ayarının etkisi), `forced-colors` + koyu tercih, yavaş 4G (150 ms, 1,6 Mbit/sn), Supabase'e erişilemiyor ve Supabase 4 sn gecikmeli senaryoları denendi.
- **Yerel örnek veri modu** (`VITE_SUPABASE_URL=` ile `vite`): yazma akışları (bildirim formu, ses ölçümü için izin reddi / ölçüm / iptal, panel) bellekte denendi.
- **Otomatik:** axe-core 4.x (WCAG 2.0/2.1/2.2 A–AA + en iyi uygulamalar), hedef boyutu taraması (< 44 px), `npm run klavye` (geçti), `npm test` (266/266), `npm run lint`, `npm run build`.
- **Ekran okuyucu mantığı:** gerçek NVDA/VoiceOver yerine erişilebilirlik ağacı, roller, adlar, canlı bölgeler ve odak sırası denetlendi. Gerçek ekran okuyucuyla deneme Aşama 3'ün sonunda yapılmalı.
- **Kanıtlar:** `docs/ux/inceleme/`. Önek `c-` canlı, `y-` yerel örnek mod demek. Ölçümlerin ham hâli `docs/ux/inceleme/olcumler.json`'da.

**Kullanıcı testi bulguları:** Repoda yok (SUS, gözlem notu, senaryo hatası bulunamadı). Gelince her bulgu aşağıdaki "Kullanıcı testiyle eşleştirme" tablosuna işlenecek. O zamana kadar önem dereceleri persona yürüyüşüne ve ölçümlere dayanıyor.

---

## 0. Özet

Sitenin mantık katmanı sağlam: teyitsiz veri hiçbir yerde ✓ görünmüyor, önerilen giriş kuralı doğru uygulanıyor, dB kartta yok, ses modülü dürüst ve mikrofon her yolda kapanıyor. axe ihlali yalnızca panelde var. Asıl sorunlar **çerçeve** ve **dil** katmanında:

1. **Uygulama kabuğu küçük ekranı yiyor.** Mobilde üst menü, örnek veri bandı ve sabit alt bilgi ekranın %20'sini kalıcı olarak kaplıyor. Yazı %200 olunca bu oran %50'ye çıkıyor ve menü ile "Kapat" düğmesi ekran dışına taşıyor.
2. **"Uygun" ve "Doğrulandı" iki farklı anlamda kullanılıyor.** Aynı mekân "Sessiz" ihtiyacında *Uygun değil*, "Duyusal ortam" puanında *Uygun* görünebiliyor. ✓ işareti hem "doğrulandı" hem "ihtiyacı karşılıyor" anlamına geliyor.
3. **"Bilgi eksik"ten katkıya giden yol kopuk.** Kart neyin eksik olduğunu söylüyor ama nerede eksik olduğunu ve nasıl tamamlanacağını söylemiyor. "Teyit et" düğmesi iki katlı bölümün içinde kalıyor.
4. **Bina sorusu ("Ana Fabrika'ya hangi kapıdan?") bina düzeyinde cevaplanmıyor.** Cevabı görmek için bir mekân seçmek gerekiyor.
5. **Görsel sistem yok.** 20 farklı yazı boyutu, token dışında yaklaşık 30 ham renk kullanılıyor. Üstte üç koyu/renkli bant üst üste duruyor ve duyusal hassasiyeti olan kullanıcıyı ilk saniyede yoruyor.

---

## 1. Persona yürüyüşleri

Personalar:
- **T:** Tekerlekli sandalye kullanan öğrenci
- **D:** Duyusal hassasiyeti olan öğrenci
- **E:** Az gören / ekran okuyucu kullanan öğrenci
- **İ:** Kampüse ilk kez gelen ya da geçici yürüme zorluğu olan biri

✓ takılmadan, ~ takılarak, ✗ yapılamadı.

| Görev | T | D | E | İ | Takıldığı yer |
|---|---|---|---|---|---|
| 1. Bugün sessiz ve basamaksız girişli çalışma yeri | ✓ | ~ | ✓ | ~ | Mobilde ihtiyaçlar katlı bir düğmenin arkasında; açmak, iki seçim yapmak ve "Sonuçlara geç" demek gerekiyor (4 dokunuş). Sonuç doğru: 2 Uygun, 13 Uygun değil. "Bugün" sorusuna cevap yok: yoğun ve sakin saat ayrımı var ama saat aralığı tanımlı değil (B-14). Liste satırı rozet, oran ve her ihtiyaç için ayrı satırla aynı bilgiyi üç kez veriyor; D için yoğun (B-12). |
| 2. Çelik A blok grup odaları (1. kat) asansörle | ~ | ✓ | ✓ | ✓ | Arama ("grup") → kart → "1. kat, çalışan asansörle ✓". Asansörün **sandalyeye uyup uymadığı** (kabin, kapı) yalnızca "Tüm bilgiler (N)" içinde (B-07). Aynı kartta "Duyusal ortam: ✓ Uygun" ile "Yoğun saatte: Sessiz (sınıra yakın)" birlikte görünüyor; "Sessiz" ihtiyacıyla aynı mekân *Uygun değil* (B-04). |
| 3. Ana Fabrika'ya hangi girişten | ~ | ✓ | ~ | ✗→~ | Arama önerisinde "Binalar > Ana Fabrika" seçilince 3 mekânlık liste çıkıyor ama giriş bilgisi yok. Bir mekân açılınca "Önerilen giriş: Mobil Cafe girişi (rampalı)" görünüyor; kapı ve eşik verisi yok. Diğer iki giriş "Tüm bilgiler → Binaya nasıl girilir → Diğer girişler" altında, iki kat açılır bölümün içinde. İ'nin sorusu bina düzeyinde ve doğrudan cevaplanmıyor (B-06). Haritada önerilen giriş kalın kenarla ayrılıyor ama ancak zoom ≥ 18'de. |
| 4. Neden "Bilgi eksik", katkı verebilir miyim? | ~ | ~ | ✗→~ | ✗ | Kart: "? Basamaksız giriş: Teyit edilmedi". Hangi girişin, kimin bildirdiği ve ne yapılabileceği yazmıyor. "Teyit et" yalnızca katlı "Tüm bilgiler"de, ilgili giriş bloğunda (bazen "Diğer girişler" altında, yani iki kat derinde). "Bilgi ekle / düzelt" formu bağlamı taşımıyor: hedef, yaklaşık 20 seçenekli "Kriter" listesi ("Asansör kabin ölçüsü (cm)", "Mekân kapısı net genişliği"…) ve değer ayrı ayrı seçiliyor (B-03, UX-DENETIM P2-9). "Bilgi eksik" ile "Uygun değil" farkı yalnızca Hakkında'da anlatılıyor (B-05). |
| 5. Ortam sesini ölç, sonra iptal | ✓ | ✓ | ✓ | ✓ | İyi. İzin istenmeden önce açıklama görünüyor; 10 sn sayaç, "İptal", "Ölçüm iptal edildi; mikrofon kapatıldı." `role="status"` ile duyuruluyor. Eksikler: izin reddinde "nasıl izin verilir" yönlendirmesi yok (B-15). Sonuç kartta kayıtlı kategoriyle karşılaştırılmıyor; ayrıca 4 eylem düğmesi alt alta durduğu için "Ortam sesini ölç" kartın en dibinde kalıyor. |
| 6. Ekip üyesi olarak panelde güncelleme (375 px) | ~ | — | ~ | — | Sekmeler üç satıra kırılıyor. Örnek veri notu iki kez çıkıyor (sayfa içinde ve sabit alt bilgide). Haritadaki kayıt etiketleri 28 px. axe: `label-content-name-mismatch` 11 düğme (serious) (B-10). Akış klavyeyle tamamlanabiliyor (`npm run klavye` 34 adım ✓). |

---

## 2. Bulgular

Önem: **Kritik** (bir persona görevi tamamlayamıyor ya da AA ihlali), **Yüksek** (görev yanlış anlaşılıyor veya ciddi zorlaşıyor), **Orta**, **Düşük**.

### B-01 · Kritik · Yazı %200'de kabuk taşıyor ve içeriğe yer kalmıyor (WCAG 1.4.4, 1.4.10)
- **Ekran:** `Duzen.jsx`, `.app-header`, `.ornek-veri-uyarisi`, `.app-footer` (tümü sabit; yalnızca `<main>` kayıyor).
- **Sorun:** 375 px'te yazı %200 olunca üst menü 112 px, örnek veri bandı 124 px, alt bilgi 172 px kaplıyor. İçerik 812 px'lik ekranın yalnızca **404 px**'inde kalıyor. Belge genişliği 509 px'e çıkıyor (yatay taşma): "Gizlilik" menü bağlantısı ve kartın "Kapat" düğmesi ekranın dışında kalıyor.
- **Persona:** E (az gören, telefon yazı boyutunu büyütmüş). Kartı kapatamıyor, menünün bir kısmını göremiyor. T ve İ de yarım ekranla çalışıyor.
- **Kanıt:** `ux/inceleme/c-yazi200-375.png`, `ux/inceleme/c-yazi200-kart-375.png`. Tarayıcı yakınlaştırmasında (640 / 320 px) taşma yok: `c-reflow-320.png`.
- **Öneri:** Alt bilgi sabit olmasın, sayfa akışının sonunda dursun (gizlilik notu kaybolmaz). Örnek veri bandı başlıkla birlikte kaysın ya da tek satıra insin. Sabit kalabilecek tek şey ince bir üst çubuk. Menü dar ekranda kırılmalı ya da "Menü" düğmesine dönmeli. Kart başlığı ile "Kapat" düğmesi alt alta dizilebilmeli.

### B-02 · Yüksek · Mobilde sabit kabuk ekranın %20'sini sürekli kaplıyor
- **Ekran:** Aynı kabuk, normal yazı boyutunda.
- **Sorun:** Menü (74 px), örnek veri bandı (39 px) ve alt bilgi (52 px) sabit, toplam 165 px (%20). Harita görünümünde harita 560. pikselde başlıyor ve ilk ekranda yalnızca yaklaşık 200 px görünüyor. Mobil kart (alttan açılan panel) 120. pikselde başlıyor.
- **Persona:** Hepsi; en çok tek elle kullanan T.
- **Kanıt:** `c-ana-375.png`, `c-harita-375.png`; `olcumler.json` → "konum ana 375".
- **Öneri:** B-01 ile aynı çözüm: kabuğu inceltip normal belge kaydırmasına geçmek. Bu, B-01'i de kapatır.

### B-03 · Yüksek · "Bilgi eksik"ten katkıya yol kopuk
- **Ekran:** `KartOzeti.jsx`, `TeyitAlani.jsx` (yalnızca `KartGovdesi` → "Tüm bilgiler" içinde), `BildirimFormu.jsx`.
- **Sorun:**
  - Özet satırı "Basamaksız giriş: Teyit edilmedi" diyor. *Hangi giriş*, *kaç teyit gerekli*, *ben ne yapabilirim* yazmıyor.
  - "Teyit et" düğmesi katlı bölümün içinde, giriş verisiyse bazen bir kat daha derinde ("Diğer girişler").
  - "Bilgi ekle / düzelt" formu her seferinde boş açılıyor: hedef (mekân ya da 2–3 giriş), kriter (yaklaşık 20 teknik etiket) ve değer ayrı ayrı seçiliyor. Bağlamdan (eksik olan ihtiyaçtan) dolu gelmiyor.
- **Persona:** D (bilişsel yük), E (iki katlı bölümde kaybolma), İ (terimler). Görev 4 İ için yapılamadı.
- **Kanıt:** `y-g4-eksik-kart-375.png`, `y-g4-bildirim-formu-375.png`.
- **Öneri:** Eksik ya da teyitsiz her ihtiyaç satırının altına durum cümlesi ve tek eylem: "Bir kişi bildirdi, bir teyit daha gerekiyor. **[Doğru, teyit et]** **[Farklı, düzelt]**" ya da "Henüz bilgi yok. **[Biliyorum, ekle]**". "Ekle / düzelt" formu hedef ve kriter seçili olarak açılsın (bu iş yalnızca arayüzde; DB fonksiyonları aynı kalır).

### B-04 · Yüksek · "Uygun" kelimesi iki farklı kurala bağlı, ✓ iki anlam taşıyor
- **Ekran:** `KartOzeti.jsx` (`PuanRozeti`), `IhtiyacOzeti.jsx`, `SonucListesi.jsx` (`PuanKisa`), `sabitler.js` → `PUAN_DURUMLARI`, `ihtiyacIsaretleri`.
- **Sorun:**
  - Puan "Duyusal ortam: ✓ Uygun", "Orta gürültü" eşiğini ve Orta oturmayı olumlu sayıyor. "Sessiz" ve "Seyrek oturma" ihtiyaçları ise daha katı. Çelik grup odaları ihtiyaç seçilmeden "Duyusal ortam ✓ Uygun", "Sessiz" seçilince "Uygun değil" (49,5 → sınıra yakın) çıkıyor.
  - İhtiyaç satırında ✓ ile "Doğrulandı" yazıyor: kullanıcı ✓'yi "ihtiyacımı karşılıyor" diye okuyor ama metin "veri doğrulandı" diyor. Teyitsiz değer için "Teyit edilmedi" kullanılıyor: aynı kavram için iki ayrı fiil (teyit / doğrula).
  - Hakkında'daki "Teyit edilmedi: Bir kişi bildirdi" tanımı eksik: ekibin "yerinde" işaretlemeden girdiği değer de teyitsiz (KARARLAR).
- **Persona:** D ("Uygun" deyip gidiyor, ortam sesli çıkıyor). Güven kaybı tüm personaları etkiliyor.
- **Kanıt:** `c-g2-grup-kart-375.png` ("Duyusal ortam ✓ Uygun" + "Sessiz (sınıra yakın)"), `c-g1-sessiz-basamaksiz-375.png`.
- **Öneri:** Terim sistemi:
  - Eşleşme: **Uygun / Bilgi eksik / Uygun değil**, yalnızca ihtiyaç bağlamında.
  - Veri durumu: **Doğrulandı / Doğrulanmadı / Bilgi yok**.
  - Puan rozetinde "Uygun" yerine betimleyici dil: "Duyusal ortam: sakin–orta (3/3 doğrulandı)", ya da puanı kaldırıp yalnızca özet satırları kullanmak.
  - İhtiyaç satırında "✓ Karşılıyor · doğrulandı", "? Bilinmiyor · doğrulanmadı", "✗ Karşılamıyor".

  Mantık değişmez; yalnızca etiketler ve hangi bileşenin hangisini gösterdiği değişir. Puan kuralını değiştirmek bir ekip kararı gerektirir: Aşama 2'de seçenek olarak sunacağım.

### B-05 · Yüksek · Durumların anlamı kullanıldığı yerde anlatılmıyor
- **Ekran:** Liste grup başlıkları, kart rozeti, `HakkindaSayfasi.jsx`.
- **Sorun:** "Bilgi eksik" ile "Uygun değil" farkı ve "doğrulanmış"ın ne demek olduğu yalnızca Hakkında'da. Liste "Uygun değil (13)" grubunu varsayılan olarak gizliyor ama nedenini söylemiyor. "Eşik" (kapı eşiği) gibi terimlerin açıklaması yok.
- **Persona:** İ, D.
- **Öneri:** Grup başlıklarının altına tek satırlık açıklama ("Doğrulanmış bilgiye göre seçtiğin ihtiyaçlardan en az biri karşılanmıyor"). Kartta durum rozetinin yanında "Bu ne demek?" açılır notu. Teknik terimler için kısa sözlük (Hakkında'da, karttan bağlantıyla).

### B-06 · Yüksek · Bina düzeyinde "hangi girişten?" cevabı yok
- **Ekran:** `AramaKutusu.jsx` (bina önerisi yalnızca `?q=` yapıyor), `SonucListesi.jsx`.
- **Sorun:** Bina seçilince liste o binanın mekânlarına daralıyor ama önerilen giriş yalnızca mekân kartında görünüyor. Aynı cevap üç mekânda üç kez tekrarlanıyor. Diğer girişler iki kat açılır bölümün içinde.
- **Persona:** İ (asıl soru bu), T.
- **Kanıt:** `c-g3-fabrika-liste-375.png`, `c-g3-fabrika-kart-375.png`, `c-g3-fabrika-tum-375.png`.
- **Öneri:** Arama bir binaya daraldığında listenin üstünde bina özeti: "Ana Fabrika · Önerilen giriş: Mobil Cafe girişi (rampalı) · Yol tarifi · Diğer girişler (2)". Kural yine `girisSirasi.js`'ten gelir; yoksa sabit metin "Bu bina için doğrulanmış erişilebilir giriş bilgisi yok" görünür.

### B-07 · Orta · Asansörün sandalyeye uygunluğu özetin dışında
- **Ekran:** `KartOzeti.jsx` kat satırı.
- **Sorun:** Özet "1. kat, çalışan asansörle" diyor. Kabin ölçüsü, asansör kapısı ve "tekerlekli sandalyeye uygun" kriteri yalnızca "Tüm bilgiler"de.
- **Persona:** T.
- **Öneri:** Kat satırının altına, giriş ölçülerinde olduğu gibi, veri varsa "Kabin 110×140 cm · kapı 90 cm" satırı. Kaynak `kartOzeti.js`'e eklenecek bir ölçü fonksiyonu. Eşleşme kuralı değişmez.

### B-08 · Orta · Görsel sistem ve tasarım token'ları yok
- **Ekran:** `src/index.css` (2611 satır).
- **Sorun:**
  - 20 ayrı yazı boyutu (0,7–2 rem; 0,7 rem = 11,2 px), token dışında yaklaşık 30 ham renk (`#d5d7db` ×18, `#8b1a1a` ×9 …).
  - Boşluk değerleri serbest (0,3 / 0,4 / 0,6 rem…).
  - Koyu tema ve `prefers-contrast` desteği yok. `forced-colors` kabul edilebilir (`c-koyu-forced-375.png`).
  - Üstte üç bant üst üste (lacivert menü, sarı uyarı, lacivert giriş bandı): sayfa "şablon" ve "uyarı" gibi duruyor.
- **Persona:** D (görsel gürültü), E (küçük yazı).
- **Öneri:** Aşama 2'de token seti: renk, yazı ölçeği (5–6 adım), boşluk ölçeği (4 px tabanlı), köşe ve gölge. Bileşenler token'a taşınacak.

### B-09 · Orta · Harita işaretçileri: adlar, boyut, çakışma
- **Ekran:** `harita/ikonlar.js`, `HaritaLejanti.jsx`.
- **Sorun:**
  - Bina işaretçisinin erişilebilir adı ayraçsız birleşiyor: "Kampüs dış alanı0 mekân", "Laboratuvar Binası1 mekân, Bilgi eksik".
  - İşaretçiler 32 px yüksekliğinde (AA'yı geçiyor, 44 px hedefinin altında) ve etiketler üst üste biniyor.
  - "Harita işaretleri" lejant düğmesi haritanın sol üstünü örtüyor.
  - "Kampüs dış alanı · 0 mekân" anlamsız görünüyor.
- **Persona:** E, T.
- **Kanıt:** `c-harita-375.png`, `c-harita-1280.png`; `olcumler.json` → "harita işaretçileri".
- **Öneri:** `aria-label` ya da gizli ayraç ("Laboratuvar Binası, 1 mekân, Bilgi eksik"). En az 44 px. Mekânsız binada sayı yerine "Girişler". Lejant haritanın üstünde değil altında, katlı.

### B-10 · Orta · Panel 375 px: axe ihlali, sekmeler, çift uyarı
- **Ekran:** `PanelSayfasi.jsx`, `KayitListesi.jsx`, `PanelHaritasi.jsx`.
- **Sorun:**
  - `label-content-name-mismatch` 11 kayıt düğmesinde (serious): görünen metin "ÖRNEK – Kütüphane", erişilebilir ad "Mekân ÖRNEK – Kütüphane" değil.
  - 5 sekme üç satıra kırılıyor.
  - Harita etiketleri 28 px.
  - Örnek mod notu iki kez çıkıyor; sabit alt bilgi ayrıca 90 px kaplıyor.
- **Persona:** Ekip (T ya da E olan bir ekip üyesi de olabilir).
- **Kanıt:** `y-g6-panel-375.png`.
- **Öneri:** Görünen metin erişilebilir adın başında olsun ("ÖRNEK – Kütüphane, mekân"). Sekmeler yatay kaydırılan tek satır ya da `<select>`. Hedefler 44 px.

### B-11 · Orta · Yükleniyor ve hata ekranları çıplak
- **Ekran:** `HaritaSayfasi.jsx` durum mesajları.
- **Sorun:**
  - Yükleniyor durumunda yalnızca "Yükleniyor…" yazıyor. İskelet yok; liste gelince sayfa kayıyor (önceki ölçüm CLS 0,198).
  - Supabase'e erişilemezse "Veriler yüklenemedi. Sayfayı yenileyip tekrar deneyin." çıkıyor ama "Tekrar dene" düğmesi ve ne kadar süreceğine dair bilgi yok.
  - Bildirim gönderiminde ağ hatası yerelde denenemedi (örnek mod); Aşama 3'te test edilecek.
- **Persona:** Hepsi; E için ani yerleşim değişimi kafa karıştırıcı.
- **Kanıt:** `c-yukleniyor-375.png`, `c-hata-supabase-375.png`.
- **Öneri:** Sabit yükseklikte satır iskeletleri (animasyonsuz). Hata kutusunda "Tekrar dene" düğmesi ve mümkünse son başarılı verinin tarihi.

### B-12 · Orta · Duyusal yoğunluk: tekrar eden göstergeler
- **Ekran:** `IhtiyacOzeti.jsx` (liste satırı), kart özeti.
- **Sorun:** Bir liste satırında rozet "✓ Uygun eşleşme", "2 / 2 ihtiyaç karşılandı" ve iki satır "✓ … Doğrulandı" var: aynı bilgi dört öğede. Kalın yeşil sol çizgi, çerçeve ve rozet zemini aynı anda kullanılıyor.
- **Persona:** D.
- **Öneri:** Liste satırında yalnızca rozet ve uymayan ya da bilinmeyen ihtiyaçlar ("Sessiz: bilinmiyor"); hepsi karşılanıyorsa tek satır. Ayrıntı kartta.

### B-13 · Düşük · Performans: tek parça paket, Leaflet hep yükleniyor
- **Sorun:** Ana JS 579 KB (gzip 174 KB) ve Supabase 223 KB. Leaflet yalnızca harita görünümünde gerekli ama her açılışta yükleniyor. Yavaş 4G'de başlık 1,5 sn, liste 2,8 sn (UX-DENETIM P3).
- **Öneri:** `Harita` ve `PanelHaritasi` için `React.lazy` ile kod bölme. Bağımlılık eklenmiyor.

### B-14 · Düşük · "Bugün / ne zaman" sorusu yarım cevaplı
- **Sorun:** Yoğun ve sakin saat gürültüsü var ama saat aralığı tanımlı değil. Ali'nin 4. ve 5. hafta raporlarında "Busy Hour / Calm Hour" pencereleri geçiyor ama saat aralığı yazılmamış.
- **Karar (2026-12-17):** "En sakin saat" önerisi çıkarıldı (veri yetersiz). Arayüz saat aralığı göstermez; yalnızca "yoğun saatte / sakin saatte" der.

### B-15 · Düşük · Mikrofon izni reddinde yönlendirme yok
- **Sorun:** "Mikrofon izni verilmedi; ölçüm yapılmadı." doğru ama izinin nereden açılacağını söylemiyor.
- **Öneri:** "Tarayıcının adres çubuğundaki kilit simgesinden mikrofon iznini açabilirsin. İstemiyorsan ölçüm yapmadan da kartı kullanabilirsin."

### B-16 · Düşük · Küçük hedefler
- **Sorun:** "SensoryMap" başlık bağlantısı 30 px, "İçeriğe geç" 40 px. "Nasıl çalışır?" ve "Gizlilik" cümle içi bağlantılar (2.5.8 istisnası) ama dokunması zor.
- **Öneri:** Kabuk yenilenirken 44 px.

### Korunması gereken iyi uygulamalar
- `eslesme.js` kuralları: teyitsiz hiçbir yerde ✓ değil, 266 test geçiyor.
- Liste her şeyi yapabiliyor. Canlı bölgeler (`sonucOzeti`, ses, teyit) çalışıyor. `npm run klavye` 34 adım geçiyor.
- Ses modülünün dili ve iptal davranışı.
- `prefers-reduced-motion` ve animasyon yokluğu.
- 320 px reflow'da taşma yok (tarayıcı yakınlaştırması).

---

## 3. Dokunulmaz kurallar: mevcut durum

| Kural | Durum | Kanıt |
|---|---|---|
| Durum yalnızca `eslesme` / `girisSirasi` / `ihtiyac` / `kartOzeti`'ten | ✓ (puan `puan.js` → `filtreSonucu()`) | kod |
| Teyitsiz ya da eksik asla ✓ değil | ✓ | `eslesme.test.js`, `ihtiyac.test.js`, `kartOzeti.test.js` |
| Önerilen giriş kuralı ve "doğrulanmış erişilebilir giriş bilgisi yok" metni | ✓ (metin yalnızca katlı bölümde; özet "Basamaksız ya da rampalı giriş teyit edilmedi" diyor) | `girisSirasi.test.js` |
| dB kartta yok | ✓ | kod; **bileşen testi yok** |
| Ses kaydedilmez, mikrofon kapanır | ✓ | `sesOlcumu.test.js`; iptal yerelde denendi |
| Liste zorunlu ve tam işlevli | ✓ | |
| WCAG 2.2 AA, 375 px | ✗ B-01 (yazı %200), panel axe B-10 | |
| Gizlilik notu ve örnek veri bandı | ✓ | |

Eksik testler: dB'nin ve teyitsiz ✓'nin **render edilmiş bileşende** görünmediğini doğrulayan bileşen testi yok (yalnızca kütüphane testleri var). Aşama 3'te eklenecek.

---

## 4. Kullanıcı testiyle eşleştirme

| Test bulgusu (SUS / gözlem / senaryo) | İlgili bulgu | Not |
|---|---|---|
| *Bekleniyor: `docs/kullanici-testi.md` henüz yok (2026-12-17); eklenince eşleştirilecek* | | |

---

## 5. İlk 10 düzeltme (öncelik sırası)

1. **B-01 + B-02:** Kabuğu inceltip normal belge kaydırmasına geçmek. Alt bilgi sayfa sonunda; menü dar ekranda kırılsın; kart başlığı ve "Kapat" düğmesi %200'de sığsın.
2. **B-04:** Terim sistemi (Uygun / Bilgi eksik / Uygun değil ↔ Doğrulandı / Doğrulanmadı / Bilgi yok). ✓ yalnızca "karşılıyor ve doğrulandı" anlamında. Puan rozeti betimleyici olsun.
3. **B-03:** Eksik ya da teyitsiz satırın yanında "Teyit et / Düzelt / Ekle". Form hedef ve kriter seçili açılsın.
4. **B-05:** Grup ve rozet açıklamaları yerinde; Hakkında'daki "teyit edilmedi" tanımı düzeltilsin; kısa sözlük.
5. **B-06:** Bina özeti (önerilen giriş, yol tarifi, diğer girişler) aramada bina seçilince.
6. **B-08:** Tasarım token'ları + temel bileşenler (düğme, rozet, kart, alan). Koyu tema ve `prefers-contrast`.
7. **B-12:** Liste satırını sadeleştirmek (yalnızca fark yaratan bilgi).
8. **B-09:** Harita işaretçi adları, 44 px, lejant yeri.
9. **B-10:** Panel axe ihlali, sekmeler, hedefler.
10. **B-11:** İskelet ve "Tekrar dene".

Sonra: B-07 (asansör ölçüleri), B-13 (kod bölme), B-15, B-16, B-14 (ekip tanımı gelince).

---

## 6. Kararlar (2026-12-17, inceleme onayından sonra)

Bu kararlar iki tasarım yönü için de geçerli; Aşama 3'te kabul ölçütüdür.

**K-1 · Terimler ve ✓ (B-04, B-05)**
- İki katman ayrı görünür:
  - (a) **Bilginin güvenilirliği:** "Doğrulandı" / "Doğrulanmadı" / "Bilgi yok". Renkler yeşil / sarı / gri kalır (SPEC §3). Bu rozet ✓ kullanmaz; kendi ikonu (mühür / kum saati / kesikli boş daire) ve metni vardır.
  - (b) **İhtiyaca uygunluk:** "Uygun" / "Bilgi eksik" / "Uygun değil". ✓ yalnızca burada ve yalnızca "Uygun" için kullanılır.
- İhtiyaç seçilmediyse kartta "Uygun" kelimesi hiç geçmez. Özet satırlarında olgu ve güvenilirlik yazar: "Ortam: Orta gürültü · Doğrulandı". Fiziksel/Duyusal **puan rozetleri arayüzden kalkar**. `puan.js` silinmez; yalnızca kartta ve listede gösterilmez.
- Görünen her metinde tek kök kullanılır: **doğrula**. "Teyit" arayüzden kalkar; kod ve DB adları (`teyitsiz`, `teyitler`, `TeyitAlani`) aynı kalır.
- "Bilgi eksik" ile "Uygun değil" farkı, durumun göründüğü her yerde tek cümleyle anlatılır (dokunulabilir açıklama ya da alt metin).
  - Bilgi eksik: "Bu ihtiyaç için doğrulanmış bilgi yok; uygun da olabilir, olmayabilir de."
  - Uygun değil: "Doğrulanmış bilgiye göre bu ihtiyaç karşılanmıyor."
- Hakkında'daki tanım düzeltilir. "Doğrulanmadı": bir kişi bildirdi ama henüz doğrulanmadı **ya da** ekip girdi ama yerinde kontrol etmedi.

**K-2 · Sabit parçalar (B-01, B-02)**
- Menü, örnek veri bandı ve alt bilgi sayfa akışının içinde durur; sabit ya da yapışkan (sticky) olmaz.
- Örnek veri bandı kısa, tek satırdır; ayrıntısı açılır. Gizlenemez.
- Kartın "Kapat" düğmesi her yazı boyutunda erişilebilir olur.
- **Kabul testi:** %200 yazı boyutu ve 320 px'te yatay taşma yok, "Kapat" ve menünün tamamı erişilebilir (Playwright ile otomatik).

**K-3 · Katkı akışı (B-03)**
- "Bilgi eksik" görülen satırın hemen yanında "Bu bilgiyi biliyorum" eylemi olur.
- Form, eksik kriteri (ve hedefi: mekân ya da ilgili giriş) önceden seçili açılır.
- "Doğrula" eylemi katlı bölümden çıkar ve kartın görünür kısmında yer alır. Kural aynıdır: düğme yalnızca aynı değerde bekleyen bir bildirim varsa çıkar ve kişi kendi bildirimini doğrulayamaz (DB fonksiyonları değişmez).

**K-4 · Bina görünümü (B-06)**
- Binaya dokununca (arama önerisi, harita işaretçisi, liste) önerilen giriş ve diğer girişler bina düzeyinde görünür; mekân kartı açmak gerekmez.
- Önerilen giriş yine `girisSirasi.js`'ten gelir. Yoksa şu metin görünür: "Bu bina için doğrulanmış erişilebilir giriş bilgisi yok".
- Yalnızca arayüz yolu eklenir (ör. `/bina/:id`); veri modeli değişmez.

**K-5 · Zaman bilgisi:** "En sakin saat" önerisi çıkarıldı. Saat aralığı tanımı yok (B-14).

**K-6 · Aşama 3'ün ilk işi:** Ekranda dB ve ✓ kurallarını doğrulayan bileşen testleri.
- Render edilmiş kartta ve listede dB sayısı yok.
- Teyitsiz ya da eksik veride ✓ yok.
- Güvenilirlik rozetinde ✓ yok.
- İhtiyaç seçilmemişken kartta "Uygun" kelimesi yok.
- Önerilen giriş kuralı ve "doğrulanmış erişilebilir giriş bilgisi yok" metni.

**K-7 · Kullanıcı testi bulguları:** `docs/kullanici-testi.md` sonra eklenecek; 4. bölüm o zaman eşleştirilir.

Bu kararlarla ilk 10 listesindeki 2. madde (terim sistemi) K-1'e göre uygulanır: puan rozeti betimleyici hâle getirilmez, kaldırılır.

---

## 7. Aşama 3 sonu: bulguların durumu (2026-12-18)

| Bulgu | Durum | Nasıl / neden |
|---|---|---|
| B-01 Kritik (yazı %200) | Kapandı | Kabuk sayfa akışında; `npm run kabul` 320 px ve yazı %200'de (375/1280) taşma yok, menü ve "Kapat" ekranda. |
| B-02 Yüksek (sabit kabuk) | Kapandı | Menü, bant, alt bilgi sabit değil; kabul testi `position` denetler. Bant tek satır. |
| B-03 Yüksek (eksikten katkıya yol) | Kapandı | "Bu bilgiyi biliyorum" (form eksik kriter seçili); "Doğrulanmayı bekleyen bilgiler" kartta görünür. |
| B-04 Yüksek (iki anlamlı "Uygun", ✓) | Kapandı | Güvenilirlik ve uygunluk ayrı katman; ✓ yalnızca Uygun. Testler: `ekranKurallari.test.jsx`. |
| B-05 Yüksek (durumların anlamı) | Kapandı | Plakanın ve grup başlığının altında tek cümle; Hakkında tanımı düzeltildi. |
| B-06 Yüksek (bina düzeyinde giriş) | Kapandı | `/bina/:id` bina paneli. |
| B-07 Orta (asansör ölçüleri) | Kapandı | Kat satırının altında. |
| B-08 Orta (token yok) | Kapandı | `src/stil/tokenlar.css`. |
| B-09 Orta (işaretçiler) | Kısmen | Ayraçlı adlar, 44 px, mekânsız binada "yalnızca girişler" yapıldı. Etiket çakışması ve lejantın yeri açık: harita ikinci planda (liste varsayılan, duyusal modda hiç yok); kümeleme bağımlılık gerektirir. |
| B-10 Orta (panel) | Kapandı | axe ihlali giderildi, sekmeler ızgara, örnek veri notu bir kez. |
| B-11 Orta (durum ekranları) | Kapandı | İskelet, "Tekrar dene". Bildirim gönderiminde ağ hatası örnek modda denenemez; mesaj `METIN.islemHatasi` ile gösteriliyor. |
| B-12 Orta (yoğunluk) | Kısmen | Puan rozetleri kalktı; liste satırında olgu satırları iki tane. Uygun satırlar hâlâ tek tek listeleniyor (hangi ihtiyacın karşılandığı açık kalsın diye). |
| B-13 Düşük (paket) | Kapandı | Ana paket 579 → 365 KB. |
| B-14 Düşük (saat) | Karar | K-5: saat gösterilmez. |
| B-15 Düşük (mikrofon izni) | Kapandı | İznin nereden açılacağı yazıyor. |
| B-16 Düşük (küçük hedefler) | Kapandı | Başlık bağlantısı, "İçeriğe geç", alt bilgi bağlantısı ≥ 44 px. |

**Dokunulmaz kurallar ve testleri:**

| Kural | Test |
|---|---|
| Durum yalnızca kütüphanelerden | Arayüz testleri sonucu `mekanEslesmesi()` ile karşılaştırır (`ekranKurallari.test.jsx`). |
| Teyitsiz/eksik asla ✓ / Uygun değil | ✓ yalnızca `data-uygunluk="uygun"` içinde (liste ve kart, 6 ihtiyaç kümesi); doğrulanmamış mekân Uygun grubunda yok. |
| Önerilen giriş kuralı ve sabit metin | Kart ve bina panelinde iki yönde. |
| dB görünmez | Liste ve kart, 6 ihtiyaç kümesi; bina paneli; ses ölçümü kayıtlı satırında rakam yok. |
| Ses kaydedilmez, mikrofon kapanır | `sesOlcumu.test.js`. |
| Liste haritasız tam işlevli | Duyusal mod testi (harita yok, liste ve bağlantılar var); harita ayrı parça. |
| WCAG 2.2 AA, 375 px, klavye | `npm run kabul` (axe-core, taşma), `npm run klavye`. |
| Gizlilik notu ve örnek veri bandı | Kabuk her sayfada; kabul testi bandın sabit olmadığını denetler; duyusal mod notu birebir test. |

Önce/sonra: `docs/ux/once-sonra/` (375 px), yeni görüntüler `docs/ekran/`.
