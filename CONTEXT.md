# SensoryMap — Proje Bağlamı

> Son güncelleme: 4 Aralık 2026 (5. hafta başı, Cuma). Yeni bir oturuma (Claude Code, sohbet) veya ekip üyesine projeyi hızlıca anlatmak için.
> Ayrıntılar: `docs/SPEC.md` (şartname), `docs/KARARLAR.md` (karar günlüğü; son bölüm "Ekip kararları (2026-12-04)"), `docs/kriterler-nergis.md` (başlangıç kriter listesi), `docs/schema.md`.

## 1. Proje
- **Ad:** SensoryMap – A Physical and Sensory Accessibility Map for Campus Spaces
- **Ders:** GLB 300, Grup 3 (GLB300-S9, 2026–2027 Güz), AGÜ
- **Ne:** AGÜ Sümer Kampüsü ve yakın kafelerin **fiziksel** (rampa, asansör, basamaksız giriş, kapılar) ve **duyusal** (gürültü, ışık, oturma yoğunluğu) erişilebilirliğini gösteren web haritası.
- **Pilot hedefleri:** 12–15 mekân, 40–50 kullanıcı yorumu, 12–15 test katılımcısı, SUS ≥ 68, 8/8 eksik veri profili "Uygun" görünmemeli, 15 filtre senaryosu, 12 mekânda fiziksel bilgi doğru, ses göstergesi 3 cihazda referansla karşılaştırılmış.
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
| Furkan Polat | Endüstri Müh. | Mekân listesi, test protokolü, Likert/SUS formları, 15 sorgu senaryosu, katılımcılar, rapor birleştirme |

Panelde rol ayrımı yok: 5 ekip hesabı eşit yetkili (2026-12-04 kararı).

## 3. Takvim (2 Kasım – 13 Aralık)
| Hafta | Tarih | Ana hedef |
| --- | --- | --- |
| 1 | 2–8 Kas | Kurulum, kriterler, mekân listesi, literatür ✅ |
| 2 | 9–15 Kas | Veritabanı + kart, ses prototipi, ilk mekân incelemeleri, anketler ✅ |
| 3 | 16–22 Kas | Filtre + etiket, ses karşılaştırma ölçümü, gizlilik metni ✅ (ölçümler 25 Kas'a kaydı) |
| 4 | 23–29 Kas | Supabase bağlantısı, kriter kararları, saha ölçümleri ✅; Vercel yayını ve pilot verisi 4 Aralık'a kaydı ✅ |
| 5 | 30 Kas–6 Ara | Kriter/filtre yönetimi canlıya ⏳, kalan veri girişi ⏳, kullanıcı testleri, filtre ve eksik veri testleri |
| 6 | 7–13 Ara | Analiz, rapor bölümleri (Çarşamba → Furkan), sunum, demo provası |

**Mustafa'ya gelecek teslimler:** Furkan → 15 sorgu senaryosu + SUS/anlama form linkleri (hâlâ gelmedi) · Ali → ölçüm eşleştirmesi + cihaz karşılaştırma tablosu · Nergis → konum düzeltmeleri + kalan formlar.

**Haftalık rapor:** Her Cuma grup kampüste (BA015 veya başka yer) birlikte çalışır, fotoğraf çekilir; ders sonrası Canvas'a kısa rapor (grup/proje/hafta, kim ne yaptı, kanıt, zorluk/karar, değerlendirme + sonraki adım, SDG 10.2, kaynaklar, AI beyanı). Peer evaluation ayrı; puanlar rapora yazılmaz. **4. hafta raporu** (`Group3_Week4_Progress_Report.docx`) hazırlandı; yalnızca Mustafa, Ali ve Nergis bölümleri var. Ali'nin değerleri takım kurallarıyla yazıldı (yaklaşık dB, ±3 yalnızca 47–53, 70,0 dB = Orta → yoğun saatte 3 Sessiz / 5 Orta / 5 Gürültülü).

## 4. Önceki haftaların çıktıları (özet)
- **Nergis — kriter raporu (1. hf):** giriş (tür, basamaksız, eşik, kapı genişliği/tipi/açılma, açık saatler), rampa, asansör, gürültü, ışık, oturma. Her giriş ayrı değerlendirilir; en erişilebilir doğrulanmış giriş = önerilen giriş. Bugünkü hâli §7'de.
- **Sena — ışık ve oturma tanımları (1. hf):** ekip kararıyla `baskin_isik` + `acik_floresan` ve 90/150 cm (TS 9111) olarak birleşti (§7).
- **Furkan — ilk pilot listesi + ön-test Likert formu (1. hf):** liste 4. haftada 9/14/15 olarak kesinleşti (§5).
- **Ali — ses yöntemi:** SPL metre bulunamadı → **iPad + NIOSH Sound Level Meter uygulaması kalibrasyon referansı** (ekip kararı). 25 Kasım'da 3 mekânda, **3 Aralık'ta 13 yerde yoğun / 10 yerde sakin saat** ölçümü (§6).
- **Saha İnceleme Formu (4. hf):** Bölüm A giriş, Bölüm B mekân; alanlar panelle birebir. Saha ölçümleri **23–27 Kasım** (formdaki ileri tarihler yanlış; raporlarda gerçek tarihler).
- **Sena — gizlilik + onam (4–5. hf):** güncellenmiş notlar `H4_Sena_Privacy_Ethics_Control_Notes.docx` (repo kökünde, **git'te izlenmiyor**); siteye henüz konmadı (§9).

## 5. Pilot listesi (kesin) — 9 bina, 14 giriş, 15 mekân
Bina → giriş → mekân modeliyle birebir. Kat: 0 = giriş katı (sitede "Asansörle ulaşılabilir" sonucunu doğrudan etkiler). **4 Aralık'ta canlı veritabanına yüklendi** (`supabase/pilot.sql`); konumlar tahmini (ızgara), panelden düzeltilecek.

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
- **Doğrulama:** ekip yerinde kontrolü veya 2 bağımsız kullanıcı teyidi; kişi kendi bildirimini teyit edemez; durumu yalnızca DB fonksiyonları değiştirir.
- **Eşleşme:** alternatifler (VEYA) içinde koşullar (VE); yalnız doğrulanmış değerler sağlar → **Uygun Eşleşme / Bilgi eksik / Uygun değil**. Teyitsiz/eksik asla "Uygun" değil.
- **Kriter kararları (27 Kasım):** rampa var/yok; eşik ≤ 1,3 cm; asansör = var + çalışıyor; ışık = `baskin_isik` + `acik_floresan`; oturma Sık < 90 · Orta ≥ 90 · Seyrek ≥ 150 cm (TS 9111); gürültü Sessiz < 50 · Orta 50–70 · Gürültülü > 70 dB. **±3 dB yalnızca 47–53** ("sınıra yakın" → Sessiz'de Uygun değil); 67–73 bandı yok (kartta notu da kaldırıldı). Doğrulanmış `gurultu_yogun_db` kategorinin önüne geçer; teyitsizse "Bilgi eksik". dB **yalnızca ekip** girer, **kartta gösterilmez**.
- **Gürültü dili:** yaklaşık dB, "telefon desibelmetre değildir"; IEC / dB(A) / L_Aeq iddiası yok (kodda temizlendi). Ölçüm cihazı: `ses_modulu`, `spl_metre`, `ipad_niosh`.
- **Kriter ve filtre yönetimi (4 Aralık, yerelde; §8):** tanımlar veritabanında (`kriter_tanimlari`, `filtre_tanimlari`), ekip panelden ekler/düzenler/sıralar/arşivler. Silme yok. **6 sistem kriteri** kilitli (`basamaksiz`, `rampa_var`, `asansor_var`, `asansor_calisiyor`, `gurultu_yogun`, `gurultu_yogun_db`); aktif filtrede kullanılan kriter arşivlenemez; kullanılan seçenek değeri kaldırılamaz; her değişiklik `degisiklik_kaydi`'na (e-posta yalnızca ekibe). Test haftasında tanımlar dondurulmuyor; filtre değişirse senaryoların beklenenleri güncellenir.
- **Kartta boş kriterler (karar, henüz kodda değil):** temel kriterler veri yoksa da "Veri yok" görünür; temel olmayan boşlar gösterilmez. Temel = filtrelerin kullandıkları + giriş türü, kapı genişliği, eşik.
- **Filtreler (başlangıç 8):** Basamaksız giriş · Rampa var · Asansörle ulaşılabilir · Sessiz · Orta gürültü · Doğal ışık · Açıkta floresan yok · Seyrek oturma.
- **Önerilen giriş:** yalnızca doğrulanmış basamaksız ya da doğrulanmış rampalı giriş varsa; yoksa "Bu bina için doğrulanmış erişilebilir giriş bilgisi yok".
- **Liste görünümü zorunlu**, WCAG 2.2 AA; panel 375 px'te kullanılabilir.
- **Gizlilik:** Supabase anonymous sign-in; isim, e-posta, yaş, tanı, konum geçmişi, ses kaydı yok.
- **Kod:** tanım erişimi `src/lib/tanimlar.js` (`dizin.tanim`), koruma `src/lib/tanimKorumasi.js` (SQL trigger'larıyla aynı mesajlar), filtre motoru `src/lib/eslesme.js`, giriş sırası `src/lib/girisSirasi.js`. `src/data/kriterler.js` artık yalnızca varsayılan/başlangıç kaynağı (örnek mod, testler, migration'daki başlangıç blokları: `npm run tanim-sql`).

## 8. Teknoloji ve mevcut durum
- React + Vite (JS), react-router · Leaflet + react-leaflet, OSM karoları.
- **Yayın:** Vercel, proje "sensorymap" (ekip "Arfdao", Hobby) → https://sensorymap-green.vercel.app. Env: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (publishable key). Vercel–Supabase entegrasyonundan gelen `POSTGRES_*` değişkenleri kullanılmıyor (Vite yalnızca `VITE_` önekini görür). Fazla kopya proje "sensorymap-zvkx" silinecekti; **teyit edilmedi**.
- **Supabase:** proje `jlibrfrezcnegrddefqp` (Tokyo). Canlıda 4 migration uygulu; **5. migration (`20261204120000_kriter_filtre_tanimlari.sql`) UYGULANMADI**. Pilot verisi yüklü (§5–6). 5 ekip hesabı `ekip_uyeleri`'nde. Ücretsiz planda otomatik yedek yok → her migration ve test öncesi elle yedek.
- **Panel:** 4 Aralık'ta ekibe açıldı. Şifre değiştirme canlıda, gerçek hesapla denenmedi.
- **Canlıdaki kod:** `8b6d830`'a kadar (`origin/main`): kayıt formu UX'i (gruplar, durum rozeti, Temizle, kaydedilmemiş uyarısı, aranabilir kayıt listesi, kopyalama, mobil), 67–73 notunun kaldırılması.
- **Yerelde, PUSH EDİLMEDİ (9 commit, `87d12e6`…`1b16105`):** kriter/filtre yönetimi — tanımlar veri katmanından; panelde **Kriterler** ve **Filtreler** sekmeleri (basit + VE/VEYA kurucu, cümle önizleme, "N mekânda Uygun / M Bilgi eksik", sıralama, arşivle/geri al, son değişiklikler); panel ve kartta "önce temel, sonra Ayrıntılar"; migration + geri alma SQL'i + test betikleri. Kod migration'dan önce yayınlansa da çalışır (tablolar yoksa varsayılan tanımlarla, panel sekmeleri salt okunur).
- **Testler:** Vitest **177/177**, lint temiz (yalnızca `scripts/supabase-kontrol.mjs`'te eski uyarı), build temiz. SQL: `supabase/tests/senaryolar.sql` 74/74 OK (yerel PG 15). `supabase/tests/yerel-dene.sh`: pilot verisiyle migration → 9/14/15/28 aynı, 8 filtre × 15 mekân sonucu birebir aynı; geri alma veriyi değiştirmiyor. Klavye akışı (`npm run klavye`) panel dahil geçiyor.
- **İzlenmeyen dosyalar (repo kökü, commit'leme):** `ali-buton.jsx` (Ali'nin AmbientNoiseButton'ı: A-ağırlıklı filtre, AGC/NS kapalı, 10 sn, yalnız kategori çıktısı; siteye entegre değil), `H4_Sena_Privacy_Ethics_Control_Notes.docx`.
- ⏳ Gizlilik sayfası yer tutucu; ses modülü sitede yok; konumlar tahmini.
- 🔜 Roller, CSV içe aktarma gelecek işe ertelendi (rol ayrımı yapılmayacak: 5 hesap eşit).

**5. migration'ı canlıya uygulama (özet):**
1. Yedek: `pg_dump "$DB_URL" --schema=public --no-owner --no-privileges -Fc -f yedek-<tarih>.dump` (+ `--data-only --inserts` ile SQL kopyası; pg_dump sürümü ≥ sunucu). Olmazsa Table Editor → Export CSV.
2. Öncesi döküm: SQL Editor'da `supabase/kontrol/veri-dokumu.sql` → `once.json`.
3. Uygula: `supabase migration list` → `supabase db push` (SQL Editor'dan uygulanırsa sonra `supabase migration repair --status applied 20261204120000`).
4. Kontrol: `veri-dokumu.sql` → `sonra.json`, `tanim-dokumu.sql` → `sonra-tanim.json`; `npm run filtre-karsilastir -- once.json sonra.json sonra-tanim.json` "birebir aynı" demeli; `node scripts/supabase-kontrol.mjs`; panelde Kriterler sekmesi ("tablolar yok" uyarısı olmamalı), sitede 8 filtre aynı sırada.
5. Sonra 9 commit'i push et (Vercel otomatik yayınlar).
- Geri alma: `supabase/geri-al/20261204120000_kriter_filtre_tanimlari_geri_al.sql` (`psql --single-transaction`); veriye dokunmaz, tanım tablolarını ve değişiklik kaydını siler.

## 9. Açık işler (öncelik sırasıyla)
1. **Kriter/filtre migration'ını yedek alarak canlıya uygula, kontrol et, sonra 9 commit'i push et** (§8 adımları).
2. **Birleşik iş (sıradaki Claude Code prompt'u):**
   - (a) Panel kayıt formunda yalnızca değeri olan kriterler + "+ Kriter ekle" / "Kaldır", "?" ile açıklama, katlanmış ölçüm bilgisi; kartta temel kriterler boşsa "Veri yok", temel olmayan boşlar gizli.
   - (b) `ali-buton.jsx`'i karttaki "Ortam sesini ölç"e entegre et: yaklaşık dB, yalnız kategori, 47–53 notu, ses saklanmaz.
   - (c) Sena'nın docx'inden **Türkçe gizlilik sayfası**: Supabase anonim kimlik (ilk yazmada oluşur, tarayıcı verisi silinince yenisi), sunucular yurt dışında, bildirim/teyit/itiraz/hata dili, veri sorumlusu + KVKK hakları + silme talebi yolu, "telefon desibelmetre değildir", ölçüm süresi = modül süresi (10 sn). Onam formu sitede yayınlanmaz (imzalı formların imha tarihi onam formunda).
3. **Ali'nin ölçümlerini eşleştirip panele girmek** (Ali + Nergis; §6 maddeleri çözüldükten sonra). **Nergis:** konum düzeltme + Laboratuvar Binası ve kalan formların girişi.
4. **Testler:** mobil kontrol (Android + iPhone), 15 senaryo testi (Furkan'ın senaryoları gelince), 8/8 eksik veri testi, kullanıcı testleri. Testlerden önce elle yedek.
5. **Raporlar:** Ali'nin raporundaki IEC 61672-1 / dB(A) / 67–73 ifadeleri düzeltilmeli; 2. hafta raporundaki fazla iddialar 3–4. hafta raporlarında düzeltilecek; 5. hafta raporu Cuma.
6. **Karar bekleyenler:** Ali'nin hangi özet değerinin saklanacağı (§6), Supabase bölgesi (Tokyo / Frankfurt), CAPTCHA, hocaya sorulacaklar (üç etiket ayrı durum mu, doğrulamanın çoğu ekibin yerinde kontrolüyle yeterli mi, final/sunum tarihi). Vercel'de "sensorymap-zvkx" kopyasının silindiğini teyit et.

## 10. Raporlarda tutarlı tutulacaklar
- Bina → giriş → mekân modeli; pilot 9 bina, 14 giriş, 15 mekân (4 Aralık'ta canlıya yüklendi).
- Saha ölçümleri 23–27 Kasım; gürültü ölçümleri 25 Kasım ve 3 Aralık.
- iPad + NIOSH kalibrasyon referansı; yaklaşık dB, telefon desibelmetre değildir; "IEC 61672-1" ve "dB(A)" iddiası yok; ±3 dB yalnızca 47–53; 70,0 dB = Orta.
- dB kartta görünmez, yalnızca ekip girer.
- Kriterler ve filtreler panelden yönetilir (4 Aralık); silme yok, arşiv + değişiklik kaydı; rol ayrımı yok.
- Anonim kimlik: Supabase anonymous sign-in; panel gerçek ekip girişiyle. CSV içe aktarma **yok**.
- Supabase 4. haftada bağlandı (Tokyo); site 4 Aralık'ta Vercel'de yayında.
- AI kullanımı: Claude (sohbet + Claude Code) planlama, şartname, kod, rapor taslağı; üyeler ChatGPT ve Gemini de kullandı; kod 177 otomatik test, SQL senaryoları ve elle kontrolle doğrulandı; kaynaklar açılıp kontrol edildi.
