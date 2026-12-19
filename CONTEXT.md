# SensoryMap — Proje Bağlamı

> Son güncelleme: 19 Aralık 2026. Yeni bir oturuma (Claude Code, sohbet) veya ekip üyesine projeyi hızlıca anlatmak için.
> Ayrıntılar: `docs/SPEC.md` (şartname), `docs/KARARLAR.md` (karar günlüğü; son bölümler "Sade arayüz", "Gizlilik sayfası", "Sade kart" — 2026-12-11), `docs/kriterler-nergis.md` (başlangıç kriter listesi), `docs/schema.md`.

## 1. Proje
- **Ad:** SensoryMap – A Physical and Sensory Accessibility Map for Campus Spaces
- **Ders:** GLB 300, Grup 3 (GLB300-S9, 2026–2027 Güz), AGÜ
- **Ne:** AGÜ Sümer Kampüsü ve yakın kafelerin **fiziksel** (rampa, asansör, basamaksız giriş, kapılar) ve **duyusal** (gürültü, ışık, oturma yoğunluğu) erişilebilirliğini gösteren web haritası.
- **Pilot hedefleri:** 12–15 mekân, 40–50 kullanıcı yorumu, 12–15 test katılımcısı, SUS ≥ 68, eksik veri "Uygun" görünmemeli (11 Aralık: ayrı 8/8 eksik veri testi yerine **otomatik testler kanıt** olarak kullanılacak, bkz. §8), 15 filtre senaryosu, 12 mekânda fiziksel bilgi doğru, ses göstergesi 3 cihazda referansla karşılaştırılmış.
- **Bütçe:** 0 TL.
- **Haftalık raporda SDG:** SDG 10, **Hedef 10.2** (resmî gösterge 10.2.1 gelir yoksulluğu → proje düzeyi ölçütler kullanılıyor).
- **Repo:** https://github.com/mustafag63/sensorymap (public) · **Canlı site:** https://sensorymap-green.vercel.app

## 2. Ekip ve roller
| Kişi | Bölüm | Rol |
| --- | --- | --- |
| Mustafa Göçmen | Bilgisayar Müh. | Sitenin tamamı: harita, kart, filtre motoru, etiketler, bildirim/teyit, panel, entegrasyon, filtre ve eksik veri testleri |
| Nergis Zeynep Çınar | Mimarlık | Kriterler, Saha İnceleme Formu, yerinde inceleme, veri girişi, fiziksel erişim doğrulama testi |
| Ali Buğrahan Dalgalı | Elektrik-Elektronik Müh. | Tarayıcı ses modülü, cihaz karşılaştırması, mekân ses ölçümleri |
| Sena Nur Tuz | Biyomühendislik | Literatür, eşik gerekçeleri (ışık, oturma, gürültü), gizlilik metni, onam formu, etik |
| ~~Furkan Polat~~ | Endüstri Müh. | **Gruptan ayrıldı (Aralık 2026).** Daha önce: mekân listesi, ilk Likert formu. Üstlendiği test protokolü, SUS formları, 15 sorgu senaryosu, katılımcılar ve rapor birleştirme yeniden dağıtılmalı (henüz karar yok). |

Panelde rol ayrımı yok: ekip hesapları eşit yetkili (2026-12-04 kararı). Furkan ayrıldı; `ekip_uyeleri`'ndeki 5 hesaptan onunkinin kaldırılıp kaldırılmayacağı karar bekliyor.

## 3. Takvim (2 Kasım – 13 Aralık)
| Hafta | Tarih | Ana hedef |
| --- | --- | --- |
| 1 | 2–8 Kas | Kurulum, kriterler, mekân listesi, literatür ✅ |
| 2 | 9–15 Kas | Veritabanı + kart, ses prototipi, ilk mekân incelemeleri, anketler ✅ |
| 3 | 16–22 Kas | Filtre + etiket, ses karşılaştırma ölçümü, gizlilik metni ✅ (ölçümler 25 Kas'a kaydı) |
| 4 | 23–29 Kas | Supabase bağlantısı, kriter kararları, saha ölçümleri ✅; Vercel yayını ve pilot verisi 4 Aralık'a kaydı ✅ |
| 5 | 30 Kas–6 Ara | Kriter/filtre yönetimi canlıya ✅ (11 Ara), kalan veri girişi ⏳, kullanıcı testleri, filtre ve eksik veri testleri |
| 6 | 7–13 Ara | Sade arayüz + ses modülü + gizlilik sayfası canlıda ✅ (11 Ara); kullanıcı testleri hafta sonu; analiz, rapor bölümleri, sunum, demo provası |

**Mustafa'ya gelecek teslimler:** ~~Furkan → 15 sorgu senaryosu + SUS/anlama form linkleri~~ (Furkan ayrıldı; kimin hazırlayacağı belirlenmeli) · Ali → ölçüm eşleştirmesi + cihaz karşılaştırma tablosu · Nergis → konum düzeltmeleri + kalan formlar.

**Haftalık rapor:** Her Cuma grup kampüste (BA015 veya başka yer) birlikte çalışır, fotoğraf çekilir; ders sonrası Canvas'a kısa rapor (grup/proje/hafta, kim ne yaptı, kanıt, zorluk/karar, değerlendirme + sonraki adım, SDG 10.2, kaynaklar, AI beyanı). Peer evaluation ayrı; puanlar rapora yazılmaz. **4. hafta raporu** (`Group3_Week4_Progress_Report.docx`) hazırlandı; yalnızca Mustafa, Ali ve Nergis bölümleri var. Ali'nin değerleri takım kurallarıyla yazıldı (yaklaşık dB, ±3 yalnızca 47–53, 70,0 dB = Orta → yoğun saatte 3 Sessiz / 5 Orta / 5 Gürültülü).

## 4. Önceki haftaların çıktıları (özet)
- **Nergis — kriter raporu (1. hf):** giriş (tür, basamaksız, eşik, kapı genişliği/tipi/açılma, açık saatler), rampa, asansör, gürültü, ışık, oturma. Her giriş ayrı değerlendirilir; en erişilebilir doğrulanmış giriş = önerilen giriş. Bugünkü hâli §7'de.
- **Sena — ışık ve oturma tanımları (1. hf):** ekip kararıyla `baskin_isik` + `acik_floresan` ve 90/150 cm (TS 9111) olarak birleşti (§7).
- **Furkan — ilk pilot listesi + ön-test Likert formu (1. hf):** liste 4. haftada 9/14/15 olarak kesinleşti (§5).
- **Ali — ses yöntemi:** SPL metre bulunamadı → **iPad + NIOSH Sound Level Meter uygulaması kalibrasyon referansı** (ekip kararı). 25 Kasım'da 3 mekânda, **3 Aralık'ta 13 yerde yoğun / 10 yerde sakin saat** ölçümü (§6).
- **Saha İnceleme Formu (4. hf):** Bölüm A giriş, Bölüm B mekân; alanlar panelle birebir. Saha ölçümleri **23–27 Kasım** (formdaki ileri tarihler yanlış; raporlarda gerçek tarihler).
- **Sena — gizlilik + onam (4–5. hf):** güncellenmiş notlar `H4_Sena_Privacy_Ethics_Control_Notes.docx` (repo kökünde, **git'te izlenmiyor**); siteye henüz konmadı (§9).

## 5. Pilot listesi (kesin) — 9 bina, 14 giriş, 15 mekân
Bina → giriş → mekân modeliyle birebir. Kat: 0 = giriş katı (sitede "Asansörle ulaşılabilir" sonucunu doğrudan etkiler). **4 Aralık'ta canlı veritabanına yüklendi** (`supabase/pilot.sql`); konumlar tahmini (ızgara), panelden düzeltilecek. 11 Aralık'ta canlıda 31 alan değeri var.

| Bina | Girişler | Mekânlar (kat) |
| --- | --- | --- |
| **Kampüs dış alanı** | Erkilet güvenlik girişi · Sümer güvenlik girişi | — |
| **Laboratuvar Binası** | Ana giriş | Lab koridorları / asansör holü (0) |
| **Fitness Center** | Ana giriş | Antrenman salonu (0) |
| **Cumhurbaşkanlığı Müzesi ve Kütüphanesi** | Ana giriş | Okuma kütüphanesi (0) |
| **The House Cafe** | Ana giriş (müze tarafı) | İç salon (0) · Teras (0) |
| **Çelik** (A blok = kütüphane, B blok) | Ana giriş | Kütüphane – okuma salonu, A blok (0) · Kütüphane – grup çalışma odaları, A blok (**1**) · Ortak çalışma koridoru, B blok (0) |
| **Starbucks** | Ana giriş | İç alan (0) |
| **Ana Fabrika** | Orta giriş · Mobil Cafe girişi · Yemekhane girişi (QR turnike) | Koridorlar A–F (0) · Öğrenci çalışma alanı (0) · Yemekhane (0) |
| **Büyük Ambar** | Doğu girişi · Güneybatı girişi · Yemekhane girişi (çorba istasyonu) | Öğrenci çalışma alanı (**1**) · Gençlik Fabrikası (0) · Yemekhane (0) |

## 6. Elde olan saha verisi
**Canlıda (4 Aralık, `pilot.sql`, 28 alan, hepsi doğrulanmış):** Çelik ana giriş (Bölüm A tam) + Çelik okuma salonu (Bölüm B tam) + 4 gürültü değeri: Çelik okuma 46,1 · Çelik B koridor 67,9 · Ana Fabrika koridorlar 68,2 · Müze okuma 44,2 dB (25 Kasım ölçümleri; Müze tarihi teyit edilecek).

**Panele girilmedi:**
- **Ali, 3 Aralık** (rapor: `ali-rapor.docx`): 13 yerde yoğun, 10 yerde sakin saat. Girilmeden önce çözülecekler:
  1. Bazı ölçüm yerleri mekân değil giriş/bina (Sümer ana giriş, Lab girişi, Ambar binası) → pilot mekânlarına eşleştirilmeli.
  2. 3. hafta değerleri farklı raporlanmış (Çelik okuma 46,1 → 41,7; Çelik B 67,9 → 65,1; Fabrika 68,2 → 63,6) → saklanacak özet değere karar verilmeli; "AGÜ Library" ile "Çelik A" ayrımı netleşmeli.
  3. 3 yerin sakin saat değeri tahmin (−4,5 dB) → doğrulanmış girilmeyecek.
  4. Raporda IEC 61672-1, dB(A) ve 67–73 bandı geçiyor → takım kararıyla çelişiyor, düzeltilmeli.
  5. Cihaz karşılaştırma tablosu yok.
- **Nergis:** Laboratuvar Binası incelendi (not + fotoğraf); panele girilmedi.
- Diğer giriş/mekânların ölçüm değerleri ekipten toplanacak.

## 7. Mimari ve kriter kararları
- **Bina → Giriş → Mekân.** Basamaksız giriş, rampa, eşik, kapı **girişin**; asansör, kat, gürültü, ışık, oturma **mekânın** özelliği. Haritada zoom <18 bina işaretçisi + "N mekân" rozeti; ≥18 mekân ve giriş ikonları.
- **Durumlar:** `veri_yok` (gri) / `teyitsiz` (sarı) / `dogrulanmis` (yeşil) — renk + ikon + metin.
- **Doğrulama:** ekip yerinde kontrolü veya 2 bağımsız kişi; kişi kendi bilgisini doğrulayamaz; durumu yalnızca DB fonksiyonları değiştirir.
- **Topluluk düzenlemesi (19 Aralık, `topluluk` dalında, henüz `main`'de ve canlı veritabanında değil):** kullanıcı mekân sayfasında ekibin dB ölçümü dışındaki her bilgiyi tek dokunuşla değiştirir (sayılarda hazır aralık seçer); değişiklik hemen görünür, "Doğrulanmadı" başlar. 2 bağımsız Evet → Doğrulandı (kural aynı); 2 Hayır → Doğrulanmadı + "Tartışmalı". Değişen: doğrulanmış değerle çelişen bilgi artık beklemeden görünür (ekip onay kuyruğu zaten yoktu). Ayrıca "Şu an nasıl?", "Buraya gittin mi?", hazır etiketler, panelde "Son değişiklikler" ve geri alma. Ayrıntı: KARARLAR.md.
- **Eşleşme:** alternatifler (VEYA) içinde koşullar (VE); yalnız doğrulanmış değerler sağlar → **Uygun Eşleşme / Bilgi eksik / Uygun değil**. Teyitsiz/eksik asla "Uygun" değil.
- **Kriter kararları (27 Kasım):** rampa var/yok; eşik ≤ 1,3 cm; asansör = var + çalışıyor; ışık = `baskin_isik` + `acik_floresan`; oturma Sık < 90 · Orta ≥ 90 · Seyrek ≥ 150 cm (TS 9111); gürültü Sessiz < 50 · Orta 50–70 · Gürültülü > 70 dB. **±3 dB yalnızca 47–53** ("sınıra yakın" → Sessiz'de Uygun değil); 67–73 bandı yok (kartta notu da kaldırıldı). Doğrulanmış `gurultu_yogun_db` kategorinin önüne geçer; teyitsizse "Bilgi eksik". dB **yalnızca ekip** girer, **kartta gösterilmez**.
- **Gürültü dili:** yaklaşık dB, "telefon desibelmetre değildir"; IEC / dB(A) / L_Aeq iddiası yok (kodda temizlendi). Ölçüm cihazı: `ses_modulu`, `spl_metre`, `ipad_niosh`.
- **Kriter ve filtre yönetimi (4 Aralık, yerelde; §8):** tanımlar veritabanında (`kriter_tanimlari`, `filtre_tanimlari`), ekip panelden ekler/düzenler/sıralar/arşivler. Silme yok. **6 sistem kriteri** kilitli (`basamaksiz`, `rampa_var`, `asansor_var`, `asansor_calisiyor`, `gurultu_yogun`, `gurultu_yogun_db`); aktif filtrede kullanılan kriter arşivlenemez; kullanılan seçenek değeri kaldırılamaz; her değişiklik `degisiklik_kaydi`'na (e-posta yalnızca ekibe). Test haftasında tanımlar dondurulmuyor; filtre değişirse senaryoların beklenenleri güncellenir.
- **Kartta boş kriterler (11 Aralık'ta değişti):** boş kriterler yalnızca kartın katlı "Tüm bilgiler (N)" bölümünde görünür (orada temel olanlar "Veri yok"). Temel = filtrelerin kullandıkları + giriş türü, kapı genişliği, eşik.
- **Arayüz (11 Aralık):** ana akış "ihtiyacını seç → sana uygun mekânlar": iki grupta büyük ihtiyaç düğmeleri (grup/ikon kriterlerden türetilir), varsayılan **Liste** (harita `?g=harita`), sıralı sonuçlar (Uygun → Bilgi eksik → Uygun değil) ve "2 / 3 ihtiyaç doğrulandı". **Sade kart:** ad · bina, durum rozeti + tek cümle, üç özet satırı (giriş, kat erişimi, ortam), katlı "Tüm bilgiler", eylemler. Durumlar yine `eslesme.js` / `girisSirasi.js`'ten; teyitsiz asla ✓ değil. Ayrıntı: KARARLAR.md.
- **Arayüz yenilemesi (17–18 Aralık, PR #1, `main`'de):** güvenilirlik (Doğrulandı / Doğrulanmadı / Bilgi yok) ile uygunluk (Uygun / Bilgi eksik / Uygun değil) ayrıldı, ✓ yalnız "Uygun"da; görünen metinde "teyit" yerine "doğrula"; token dosyası, koyu tema, duyusal mod, `/bina/:id`, "Bu bilgiyi biliyorum", harita ve panel ayrı paket.
- **Arayüz yeniden tasarımı (19 Aralık, `ui-yeniden` dalında, henüz `main`'de değil):** tek sütun Bul ekranı, üç bölüm ("Uygun değil" kapalı), "2 / 3 ihtiyaç karşılanıyor"; mekân ve bina kendi sayfasında; haritada alt sayfa, genişte liste + harita; seçim çubuğu. 11 Aralık'taki "sade kart" ve giriş bandının yerini alır. Ayrıntı: KARARLAR.md "Arayüz yeniden tasarımı (2026-12)".
- **Görsel dil (19 Aralık, `gorsel-dil` dalında, `topluluk`'un üstünde, henüz `main`'de değil):** neredeyse renksiz arayüz, soluk durum renkleri, Atkinson Hyperlegible, 4 yazı boyu ve 2 ağırlık; petrol paletin yerini alır. Tek kaynak `src/styles/tokens.css`. Ayrıntı: KARARLAR.md "Görsel dil (2026-12-19)".
- **Karşılama ve kişisel sıralama (19 Aralık, `topluluk` dalında):** ilk girişte "Nasıl bir yer arıyorsun?" (3 adım ya da kısa cümle, yalnızca tarayıcıda işlenir); sonra "Senin için: … [Değiştir]" satırı. Seçim yalnızca cihazda, adrese yazılmaz; `?f=` bağlantıları çalışır. Bölüm içi sıra `src/lib/kisiselSira.js`. Mekân türü artık kriter (`mekan_turu`).
- **Ses modülü (11 Aralık):** Ali'nin bileşeni karttaki "Ortam sesini ölç"e uyarlandı (`src/components/kart/SesOlcumu.jsx`): 10 sn, yalnız kategori, 47–53 "sınıra yakın", ses kaydedilmez/gönderilmez/veritabanına yazılmaz; mikrofon her çıkış yolunda kapanır.
- **Gizlilik (11 Aralık):** Türkçe gizlilik sayfası yayında (bölge adı yok, "Türkiye dışı"; sorumlu "GLB 300 Grup 3 proje ekibi"; silme en geç 31 Ocak 2027, elle); her sayfanın altında "İsim, e-posta ya da ses kaydı toplanmaz. Gizlilik".
- **Filtreler (başlangıç 8):** Basamaksız giriş · Rampa var · Asansörle ulaşılabilir · Sessiz · Orta gürültü · Doğal ışık · Açıkta floresan yok · Seyrek oturma.
- **Önerilen giriş:** yalnızca doğrulanmış basamaksız ya da doğrulanmış rampalı giriş varsa; yoksa "Bu bina için doğrulanmış erişilebilir giriş bilgisi yok".
- **Liste görünümü zorunlu**, WCAG 2.2 AA; panel 375 px'te kullanılabilir.
- **Gizlilik:** Supabase anonymous sign-in; isim, e-posta, yaş, tanı, konum geçmişi, ses kaydı yok.
- **Kod:** tanım erişimi `src/lib/tanimlar.js` (`dizin.tanim`), koruma `src/lib/tanimKorumasi.js` (SQL trigger'larıyla aynı mesajlar), filtre motoru `src/lib/eslesme.js`, giriş sırası `src/lib/girisSirasi.js`. `src/data/kriterler.js` artık yalnızca varsayılan/başlangıç kaynağı (örnek mod, testler, migration'daki başlangıç blokları: `npm run tanim-sql`).

## 8. Teknoloji ve mevcut durum
- React + Vite (JS), react-router · Leaflet + react-leaflet, OSM karoları.
- **Yayın:** Vercel, proje "sensorymap" (ekip "Arfdao", Hobby) → https://sensorymap-green.vercel.app. Env: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (publishable key). Vercel–Supabase entegrasyonundan gelen `POSTGRES_*` değişkenleri kullanılmıyor (Vite yalnızca `VITE_` önekini görür). Fazla kopya proje "sensorymap-zvkx" silinecekti; **teyit edilmedi**.
- **Supabase:** proje `jlibrfrezcnegrddefqp` (Tokyo, `ap-northeast-1`; Postgres 17.12). **5 migration'ın hepsi canlıda:** `20261204120000_kriter_filtre_tanimlari.sql` 11 Aralık'ta uygulandı (önce yedek: `~/sensorymap-yedek/`, Mustafa'nın bilgisayarında; `filtre-karsilastir` → 9/14/15/31, 8 filtre × 15 mekân "birebir aynı"; `supabase-kontrol.mjs` OK). Kriter/filtre tanımları artık canlıda veritabanından gelir; panelin Kriterler/Filtreler sekmeleri yazılabilir. Ücretsiz planda otomatik yedek yok → her migration ve test öncesi elle yedek. Geri alma: `supabase/geri-al/20261204120000_kriter_filtre_tanimlari_geri_al.sql`.
- **Panel:** 4 Aralık'ta ekibe açıldı. Şifre değiştirme canlıda, gerçek hesapla denenmedi. Migration sonrası Kriterler sekmesinde "tablolar yok" uyarısının kalktığı ekip girişiyle kontrol edilmeli.
- **Canlıdaki kod:** `main` = `origin/main`, Vercel otomatik yayınlar. 11 Aralık'ta push edilenler: kriter/filtre yönetimi (eski 9 yerel commit), sade arayüz (`ui-sade`, fast-forward), ses modülü, gizlilik sayfası ve notu, sade kart.
- **17–19 Aralık:** 17–18 Aralık yenilemesi PR #1 ile 18 Aralık'ta `main`'e alındı. Yeniden tasarım `ui-yeniden` dalında; merge kararı Mustafa'da, `main`'e girince Vercel otomatik yayınlar.
- **Testler:** Vitest (19 Aralık'ta 566), lint temiz (yalnızca `scripts/supabase-kontrol.mjs`'te eski uyarı), build temiz; `npm run klavye` (Bul → mekân → geri → harita → alt sayfa, panel dahil), `npm run kabul` (320 px, yazı %200, axe) ve `npm run kontrast` geçiyor. `npm run ekran -- genel` görüntüleri `docs/ekran/sonra/` (`npm run ekran` → `docs/ekran/gorsel-sonra/`, `npm run ekran -- topluluk` → `docs/ekran/topluluk/`), önceki hâl `docs/ekran/once/`. SQL: `supabase/tests/senaryolar.sql` 74/74 OK (yerel PG 15). `topluluk` dalında: 501 Vitest, 122 SQL; testler canlı veritabanına bağlanamaz.
- **Eksik veri kanıtı (11 Aralık kararı):** ayrı 8/8 eksik veri kullanıcı testi yapılmayacak; kanıt otomatik testler: `src/lib/eslesme.test.js` ("eksik veri asla Uygun Eşleşme olmaz"), `src/lib/ihtiyac.test.js` (oran/sıralama/boş durumlar, teyitsiz ✓ değil), `src/lib/kartOzeti.test.js` (kart özetinde teyitsiz ✓ değil).
- **İzlenmeyen dosyalar (repo kökü, commit'leme):** `ali-buton.jsx` (Ali'nin orijinali; uyarlanmış kopyası sitede), `H4_Sena_Privacy_Ethics_Control_Notes.docx` (Sena'nın denetim listesi; gizlilik sayfası buna göre, çelişkiler KARARLAR.md'de).
- ⏳ Konumlar tahmini.
- 🔜 Roller, CSV içe aktarma gelecek işe ertelendi (rol ayrımı yapılmayacak).
- **⚠ GEÇİCİ ÖRNEK VERİ CANLIDA (11 Aralık):** 88 varsayımsal alan değeri (damga `guncelleme = 2026-12-11 11:11:11.201211+00`). Sitenin üstünde uyarı var (`ORNEK_VERI_UYARISI`). Gerçek kullanıcı testinden ya da gerçek veri girişinden önce silinmeli: `psql "$DB_URL" -f supabase/kontrol/ornek-veri-sil.sql`, sonra `ORNEK_VERI_UYARISI = false`. Ayrıntı: KARARLAR.md "Geçici örnek veri".
- **Güvenlik:** 11 Aralık'ta veritabanı şifresi Claude Code sohbetine yazıldı → Supabase'de **şifre sıfırlanmalı** ve `~/.sensorymap-db-url` silinmeli.

## 9. Açık işler (öncelik sırasıyla)
0. **Topluluk düzenlemesini yayına almak:** `docs/topluluk-canliya-gecis.md` (yedek → örnek veriyi sil → 2 migration → kontrol → merge). Gizlilik metni Sena'nın onayını bekliyor (KARARLAR.md). Duyurudan önce Turnstile ve oturum sınırı.
1. **Veritabanı şifresini sıfırla** (Supabase → Database), `~/.sensorymap-db-url`'yi sil; panelde Kriterler sekmesini kontrol et.
2. **Furkan'ın işlerinin dağıtımı:** 15 sorgu senaryosu, SUS/anlama formları, test protokolü, katılımcılar, rapor birleştirme. `ekip_uyeleri`'nden hesabının kaldırılması.
3. **Kullanıcı testleri (hafta sonu):** mobil kontrol (Android + iPhone), senaryo testleri, SUS. Testlerden önce elle yedek. Test haftasında tanımlar dondurulmuyor; filtre değişirse beklenenler güncellenir.
4. **Ali'nin ölçümlerini eşleştirip panele girmek** (Ali + Nergis; §6 maddeleri). **Nergis:** konum düzeltme + Laboratuvar Binası ve kalan formlar.
5. **Sena'ya iletilecek:** belgedeki "localStorage'da rastgele ID" yerine Supabase anonim oturumu; mikrofon notu birleşik ifade; "Quiet (<50 dB(A))" önerisi kullanılmadı.
6. **Raporlar:** Ali'nin raporundaki IEC 61672-1 / dB(A) / 67–73 ifadeleri düzeltilmeli; eksik veri kanıtı olarak otomatik testler (§8); 6. hafta raporu.
7. **Karar bekleyenler:** Ali'nin hangi özet değerinin saklanacağı (§6), Supabase bölgesi (Tokyo / Frankfurt), CAPTCHA'nın açılma tarihi (kod hazır, kapalı), 31 Ocak 2027 silme işinin sorumlusu (betik: `supabase/kontrol/topluluk-sil.sql`), hocaya sorulacaklar. Vercel'de "sensorymap-zvkx" kopyasının silindiğini teyit et.

## 10. Raporlarda tutarlı tutulacaklar
- Bina → giriş → mekân modeli; pilot 9 bina, 14 giriş, 15 mekân (4 Aralık'ta canlıya yüklendi).
- Saha ölçümleri 23–27 Kasım; gürültü ölçümleri 25 Kasım ve 3 Aralık.
- iPad + NIOSH kalibrasyon referansı; yaklaşık dB, telefon desibelmetre değildir; "IEC 61672-1" ve "dB(A)" iddiası yok; ±3 dB yalnızca 47–53; 70,0 dB = Orta.
- dB kartta görünmez, yalnızca ekip girer.
- Kriterler ve filtreler panelden yönetilir (4 Aralık kararı, 11 Aralık'tan beri canlıda); silme yok, arşiv + değişiklik kaydı; rol ayrımı yok.
- Ses ölçümü sitede: yaklaşık, yalnız kategori, kaydedilmez; telefon desibelmetre değildir.
- Eksik veri doğruluğu otomatik testlerle kanıtlanır (ayrı 8/8 kullanıcı testi yok).
- Grup 4 kişi (Furkan Aralık 2026'da ayrıldı).
- Anonim kimlik: Supabase anonymous sign-in; panel gerçek ekip girişiyle. CSV içe aktarma **yok**.
- Supabase 4. haftada bağlandı (Tokyo); site 4 Aralık'ta Vercel'de yayında.
- AI kullanımı: Claude (sohbet + Claude Code) planlama, şartname, kod, rapor taslağı; üyeler ChatGPT ve Gemini de kullandı; kod otomatik testler (11 Aralık: 230), SQL senaryoları ve elle kontrolle doğrulandı; kaynaklar açılıp kontrol edildi.
