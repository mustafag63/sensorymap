# SensoryMap — Proje Bağlamı

> Son güncelleme: 27 Kasım 2026 (4. hafta, Cuma). Yeni bir oturuma (Claude Code, sohbet) veya ekip üyesine projeyi hızlıca anlatmak için.
> Ayrıntılar: `docs/SPEC.md` (şartname), `docs/KARARLAR.md` (karar günlüğü + açık sorular; "Ekibin kriter kararları (2026-11-27)" bölümü), `docs/kriterler-nergis.md` (kesin kriter listesi), `docs/schema.md`.

## 1. Proje
- **Ad:** SensoryMap – A Physical and Sensory Accessibility Map for Campus Spaces
- **Ders:** GLB 300, Grup 3 (GLB300-S9, 2026–2027 Güz), AGÜ
- **Ne:** AGÜ Sümer Kampüsü ve yakın kafelerin **fiziksel** (rampa, asansör, basamaksız giriş, kapılar) ve **duyusal** (gürültü, ışık, oturma yoğunluğu) erişilebilirliğini gösteren web haritası.
- **Pilot hedefleri:** 12–15 mekân, 40–50 kullanıcı yorumu, 12–15 test katılımcısı, SUS ≥ 68, 8/8 eksik veri profili "Uygun" görünmemeli, 15 filtre senaryosu, 12 mekânda fiziksel bilgi doğru, ses göstergesi 3 cihazda referansla karşılaştırılmış.
- **Bütçe:** 0 TL.
- **Haftalık raporda SDG:** SDG 10, **Hedef 10.2** (resmî gösterge 10.2.1 gelir yoksulluğu → proje düzeyi ölçütler kullanılıyor).
- **Repo:** https://github.com/mustafag63/sensorymap (public) · **Canlı site:** henüz yok (Vercel bekliyor; `vercel.json` SPA rewrite'ı hazır)

## 2. Ekip ve roller
| Kişi | Bölüm | Rol |
| --- | --- | --- |
| Mustafa Göçmen | Bilgisayar Müh. | Sitenin tamamı: harita, kart, filtre motoru, etiketler, bildirim/teyit, panel, entegrasyon, filtre ve eksik veri testleri |
| Nergis Zeynep Çınar | Mimarlık | Kriterler, Saha İnceleme Formu, yerinde inceleme, veri girişi, fiziksel erişim doğrulama testi |
| Ali Buğrahan Dalgalı | Elektrik-Elektronik Müh. | Tarayıcı ses modülü, cihaz karşılaştırması, mekân ses ölçümleri |
| Sena Nur Tuz | Biyomühendislik | Literatür, eşik gerekçeleri (ışık, oturma, gürültü), gizlilik metni, onam formu, etik |
| Furkan Polat | Endüstri Müh. | Mekân listesi, test protokolü, Likert/SUS formları, 15 sorgu senaryosu, katılımcılar, rapor birleştirme |

## 3. Takvim (2 Kasım – 13 Aralık)
| Hafta | Tarih | Ana hedef |
| --- | --- | --- |
| 1 | 2–8 Kas | Kurulum, kriterler, mekân listesi, literatür ✅ |
| 2 | 9–15 Kas | Veritabanı + kart, ses prototipi, ilk mekân incelemeleri, anketler ✅ |
| 3 | 16–22 Kas | Filtre + etiket, ses karşılaştırma ölçümü, gizlilik metni ✅ (ölçümler 25 Kas'a kaydı) |
| 4 | 23–29 Kas | Supabase bağlantısı ✅, kriter kararları ✅, saha ölçümleri ✅; veri girişi ve Vercel ⏳ |
| 5 | 30 Kas–6 Ara | Pilot verisi + yayın (testlerden önce şart), kullanıcı testleri, filtre ve eksik veri testleri, yalnızca hata düzeltme |
| 6 | 7–13 Ara | Analiz, rapor bölümleri (Çarşamba → Furkan), sunum, demo provası |

**Mustafa'ya gelecek teslimler:** Furkan → 15 sorgu senaryosu + SUS/anlama formları · Ali → ses modülü kodu + ölçüm cihazı teyidi · Ekip → kalan giriş/mekân ölçüm değerleri (Saha İnceleme Formu).

**Haftalık rapor:** Her Cuma grup kampüste (BA015 veya başka yer) birlikte çalışır, fotoğraf çekilir; ders sonrası Canvas'a kısa rapor (grup/proje/hafta, kim ne yaptı, kanıt, zorluk/karar, değerlendirme + sonraki adım, SDG 10.2, kaynaklar, AI beyanı). Peer evaluation ayrı; puanlar rapora yazılmaz.

## 4. Önceki haftaların çıktıları (özet)
- **Nergis — kriter raporu (1. hf):** giriş (tür, basamaksız, eşik, kapı genişliği/tipi/açılma, açık saatler), rampa, asansör, gürültü, ışık, oturma. Her giriş ayrı değerlendirilir; en erişilebilir doğrulanmış giriş = önerilen giriş. Bugünkü kesin hâli §7'de.
- **Sena — ışık ve oturma tanımları (1. hf):** 4 ışık kategorisi önerisi ve oturma mesafeleri; ekip kararıyla `baskin_isik` + `acik_floresan` ve 90/150 cm (TS 9111) olarak birleşti (§7).
- **Furkan — ilk pilot listesi + ön-test Likert formu (1. hf):** Liste 4. haftada 9/14/15 olarak kesinleşti (§5).
- **Ali — ses yöntemi:** SPL metre bulunamadı → **iPad + NIOSH Sound Level Meter uygulaması kalibrasyon referansı** (ekip kararı). getUserMedia'da AGC/noiseSuppression/echoCancellation kapalı; RMS → dBFS (20·log10) → kalibrasyon ofsetiyle SPL. Android telefonlar çapraz platform testi için. 25 Kasım'da 3 mekânda ölçüm (§6).
- **Saha İnceleme Formu (4. hf):** Bölüm A giriş, Bölüm B mekân; alanlar sitedeki panelle birebir. Ekip saha ölçümlerini **23–27 Kasım**'da yaptı. Formun pilot tablosunda tarihler yanlışlıkla bir hafta ileri yazıldı (27.11–02.12); raporlarda gerçek tarihler kullanılacak.
- **Sena — gizlilik + onam metni (4. hf):** İngilizce taslak geldi; düzeltmeler §9'da.

## 5. Pilot listesi (kesin) — 9 bina, 14 giriş, 15 mekân
Bina → giriş → mekân modeliyle birebir. Kat: 0 = giriş katı (sitede "Asansörle ulaşılabilir" sonucunu doğrudan etkiler).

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

Toplam: 14 giriş, 15 mekân.

## 6. Elde olan saha verisi
| Kayıt | Değer | Durum |
| --- | --- | --- |
| Çelik – Ana giriş (Bölüm A, tam) | basamaksız var, eşik 0,8 cm, kapı 120 cm otomatik/kolay, rampa var 130 cm %6, hafta içi 08:00–22:00 | Panele girilecek |
| Çelik – Kütüphane okuma salonu (Bölüm B, tam) | kat 0, sessiz (yoğun + sakin), müzik yok, ağırlıklı doğal ışık, açıkta floresan yok, seyrek (155 cm), açık düzen, sessiz köşe var, alternatif oturma var, erişilebilir WC var | Panele girilecek |
| Çelik – Kütüphane okuma salonu | **46,1 dB** (25 Kas, yoğun saat aralığı 34,9–46,1) → Sessiz | Panele girilecek |
| Çelik B – Ortak çalışma koridoru | **67,9 dB** (25 Kas, 63,8–67,9) → Orta | Panele girilecek |
| Ana Fabrika – Koridorlar A–F | **68,2 dB** (25 Kas, 63,6–68,2; anlık tepe 72) → Orta | Panele girilecek |
| Müze – Okuma kütüphanesi | **44,2 dB** → Sessiz | Tarih teyit edilecek |

Diğer giriş/mekânların ölçüm değerleri ekipten toplanacak. Konumlar OSM'den tahmini girilecek, panelden düzeltilecek.

## 7. Mimari ve kriter kararları
- **Bina → Giriş → Mekân.** Basamaksız giriş, rampa, eşik, kapı **girişin**; asansör, kat, gürültü, ışık, oturma **mekânın** özelliği. Haritada zoom <18 bina işaretçisi + "N mekân" rozeti; ≥18 mekân ve giriş ikonları. Bilgisi eksik bina kesikli kenarlı.
- **Durumlar:** `veri_yok` (gri) / `teyitsiz` (sarı) / `dogrulanmis` (yeşil) — renk + ikon + metin. Etiket adları hocanın cevabına göre değişebilir (tek sabitler dosyası).
- **Doğrulama:** ekip yerinde kontrolü veya 2 bağımsız kullanıcı teyidi; kişi kendi bildirimini teyit edemez, aynı kişi iki kez teyit edemez; durumu sadece DB fonksiyonları değiştirir.
- **Eşleşme:** alternatifler (VEYA) içinde koşullar (VE); yalnız doğrulanmış değerler sağlar → **Uygun Eşleşme / Bilgi eksik / Uygun değil**. Teyitsiz/eksik asla "Uygun" değil.
- **Ekibin kriter kararları (27 Kasım, migration `20261127120000_kriter_kararlari.sql`):**
  - Rampa yalnızca **var / yok** (`gerek_yok` ve `rampa_durumu` kaldırıldı). Eşik ≤ 1,3 cm.
  - Asansör = **var + çalışıyor** (tekerlekli uygunluğu bilgi amaçlı, filtrede değil).
  - Işık = **`baskin_isik`** (doğal / LED / floresan / loş) + **`acik_floresan`** (var / yok). `gun_isigi`, `yapay_isik`, `dogal_aydinlik_alan` kaldırıldı.
  - Oturma: Sık < 90 cm · Orta ≥ 90 cm · Seyrek ≥ 150 cm (TS 9111 tabanlı).
  - Gürültü: Sessiz < 50 · Orta 50–70 (uçlar dahil) · Gürültülü > 70 dB. **±3 dB:** `gurultu_yogun_db` doğrulanmışsa **ölçüm kategorinin önüne geçer**; 47–53 dB "sınıra yakın" → Sessiz filtresinde "Uygun değil"; Orta filtresi ≤ 70'i kabul eder (67–73 bandı yok). Ölçüm teyitsizse sonuç "Bilgi eksik". dB **yalnızca ekip** girer (DB'de CHECK ile zorlanır), **kartta gösterilmez**; kartta yalnızca "sınıra yakın" notu çıkar.
  - Ölçüm cihazı: `ses_modulu` (telefon), `spl_metre`, **`ipad_niosh`** (iPad + NIOSH, kalibrasyon referansı).
- **Filtreler:** Basamaksız giriş · Rampa var (rampa var veya basamaksız) · Asansörle ulaşılabilir (kat 0 veya asansör var + çalışıyor) · Sessiz · Orta gürültü · Doğal ışık (baskın ışık doğal) · Açıkta floresan yok · Seyrek oturma. Gürültü filtresi yoğun saat değerini kullanır.
- **Önerilen giriş:** yalnızca doğrulanmış basamaksız ya da doğrulanmış rampalı giriş varsa; yoksa "Bu bina için doğrulanmış erişilebilir giriş bilgisi yok".
- **Liste görünümü zorunlu** (Harita/Liste geçişi), WCAG 2.2 AA.
- **Gizlilik:** Supabase anonymous sign-in; isim, e-posta, yaş, tanı, konum geçmişi, ses kaydı yok. Sınırlılık: tarayıcı verisi silinince yeni kimlik.
- **Dil:** tanı bazlı ifade yok, klinik iddia yok, gürültü aralıkla + "telefon desibelmetre değildir".
- **Kod:** kriter tanımları `src/data/kriterler.js`, filtre mantığı `src/lib/eslesme.js`, giriş sırası `src/lib/girisSirasi.js`. Bir kriter değişirse `kriterler.js` + yeni migration'da `gecerli_kriter()` / `gecerli_kriter_anahtari()` + `docs/schema.md` birlikte güncellenir; `src/lib/kriterler.test.js` JS ↔ SQL uyumunu denetler.

## 8. Teknoloji ve mevcut durum
- React + Vite (JS), react-router · Leaflet + react-leaflet, OSM tile'ları (`src/config.js` kampüs koordinatı yaklaşık).
- **Supabase bağlı:** proje `jlibrfrezcnegrddefqp` (Tokyo, ap-northeast-1). 4 migration uzakta uygulandı (şema, durum fonksiyonları, RLS, kriter kararları); `supabase migration list --remote` 4/4 eşleşiyor. Seed **uygulanmadı**; tablolar boş. Anonymous sign-in açık. RLS kontrol betiği `scripts/supabase-kontrol.mjs` geçti. `.env` (URL + anon key) yerelde var, git'te yok; service_role hiçbir dosyada yok.
- **Ekip hesapları:** 5 hesap açıldı (agu.edu.tr adresleri), `ekip_uyeleri` tablosunda; `ekip_mi()` her biri için doğrulandı. Panelde şifre değiştirme **yok**, eklenmeli.
- Vitest **130/130**, `vite build` temiz, oxlint'te tek uyarı (`scripts/supabase-kontrol.mjs`). Supabase SQL senaryoları (`supabase/tests/senaryolar.sql`) yerel PostgreSQL 15'te geçti. Playwright ekran görüntüleri / `scripts/klavye-akisi.mjs`.
- ✅ Harita, bina/giriş/mekân işaretçileri, mekân kartı + rozetler, filtre çubuğu + motor, Harita/Liste, bildirim/teyit/itiraz/hata akışı, Hakkında + Gizlilik (yer tutucu) sayfaları, temel ekip paneli (giriş, kayıt formu, kriter düzenleyici, konum seçici).
- ⏳ Pilot verisi yüklenmedi; Vercel yayını yok; gizlilik sayfası yer tutucu; Ali'nin ses modülü siteye eklenmedi.
- 🔜 Tam yönetim paneli (arşivleme, değişiklik kaydı, roller, CSV içe aktarma) **6. haftaya / gelecek işe ertelendi**.

## 9. Açık işler (haftaya, öncelik sırasıyla)
1. ~~Kriter migration'ını uzak veritabanına uygulamak~~ — **27 Kasım'da uygulandı** (4/4).
2. **Pilot verisini yüklemek:** 9/14/15 yapısı, katlar (§5), Çelik'in iki formu ve 3–4 gürültü değeri (§6); konumlar OSM'den tahmini, panelden düzeltilecek. Kalan ölçüm değerlerini ekipten toplayıp girmek.
3. **Gizlilik metnini Türkçe ve düzeltilmiş olarak siteye koymak.** Sena'nın İngilizce taslağında düzeltilecekler:
   - Site metni Türkçe olmalı.
   - Anonim kimliği Supabase üretir ve ilk yazmada oluşur; tarayıcı verisi silinince yeni kimlik gelir.
   - Sunucuların yurt dışında olduğu yazılmalı.
   - "Comments" yerine bildirim / teyit / itiraz / hata bildirimi.
   - Veri sorumlusu ve KVKK hakları; silme talebi yolu.
   - Ses bölümü: "telefon desibelmetre değildir"; ölçüm süresi Ali'nin modülüyle aynı olmalı.
   - Onam formu: imzalı formların imha tarihi; "verilen senaryoya uygun mekân" ifadesi.
4. **Vercel yayını** (kullanıcı testlerinden önce şart; env: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`).
5. **Panelde şifre değiştirme.**
6. **Furkan:** 15 senaryo + SUS/anlama formları. **Ali:** ses modülü (dB(A) etiketi düzeltilmeli: A-ağırlıklı filtre yok) ve ölçüm cihazı teyidi.
7. **Raporlar:** 2. hafta raporundaki fazla iddialar (panel arşivleme / değişiklik kaydı / roller / CSV, Supabase) 3–4. hafta raporlarında düzeltilecek; tam panel 6. haftaya / gelecek işe ertelendi. Saha belgelerinden "IEC 61672-1" ifadesi çıkarılacak. Ali'nin pilot belgesindeki "67–73 dB sınıra yakın" ifadesi de karara göre düzeltilmeli (yalnızca 47–53).
8. **Karar bekleyenler:** Supabase bölgesi (Tokyo kalabilir ya da Frankfurt), CAPTCHA, hocaya sorulacaklar (üç etiket ayrı durum mu, doğrulamanın çoğu ekibin yerinde kontrolüyle yeterli mi, final/sunum tarihi).

## 10. Raporlarda tutarlı tutulacaklar
- Bina → giriş → mekân modeli; pilot 9 bina, 14 giriş, 15 mekân.
- Saha ölçümleri 23–27 Kasım (formdaki ileri tarihler değil); gürültü ölçümleri 25 Kasım.
- iPad + NIOSH uygulaması kalibrasyon referansı; telefon desibelmetre değildir; "IEC 61672-1" ve "dB(A)" iddiası yok.
- ±3 dB kuralı yalnızca Sessiz sınırında (47–53); dB kartta görünmez, yalnızca ekip girer.
- Anonim kimlik: Supabase anonymous sign-in; panel gerçek ekip girişiyle. Arşivleme / değişiklik kaydı / roller / CSV **henüz yok**.
- Supabase 4. haftada bağlandı (Tokyo).
- AI kullanımı: Claude (sohbet + Claude Code) planlama, şartname, kod, rapor taslağı; üyeler ChatGPT ve Gemini de kullandı (kaynak özetleme, test kodu taslağı vb.); kod 130 testle ve elle kontrol edildi, kaynaklar açılıp kontrol edildi.
