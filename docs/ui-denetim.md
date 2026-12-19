# Arayüz denetimi ve dosya planı (2026-12-19, `ui-yeniden`)

Önceki hâl: `docs/ekran/once/` (örnek veri modu, 375 / 1280 px). Başlangıç: 368 test ✓, build ✓, `klavye` ✓, `kabul` ✓ (axe'de ciddi ihlal yok); lint'te yalnızca `scripts/supabase-kontrol.mjs` eski uyarısı.

**Not:** Canlıdaki arayüz 11 Aralık hâli değil. 17–18 Aralık yenilemesi (PR #1) `main`'de. Bu çalışma onun üstüne kurulur ve bazı kararlarını (K-1 sözlük, K-2 yapışkan öğe yok, kart paneli) değiştirir.

## Sorunlar

| # | Sorun | Yer |
|---|---|---|
| 1 | Asıl iş aşağıda kalıyor: 375 px'te menü + uyarı + giriş bandı 448 px; 1280 px'te 440 px | `GirisBandi.jsx`, `Header.jsx` |
| 2 | Mobilde ihtiyaçlar katlı bir düğmenin arkasında | `IhtiyacSecici.jsx` |
| 3 | İhtiyaç düğmeleri ad + açıklama + kutu + "Seç" taşıyor; masaüstünde 8 ihtiyaç ilk ekrana sığmıyor | `IhtiyacSecici.jsx` |
| 4 | Sonuç satırı kalabalık: plaka, oran, ihtiyaç satırları ve her eksik için "Bu bilgiyi biliyorum"; yalnızca ad tıklanıyor | `SonucListesi.jsx`, `IhtiyacOzeti.jsx` |
| 5 | İhtiyaç seçilmeden liste ada göre düz, bina grubu yok | `SonucListesi.jsx` |
| 6 | Ayrıntı dar panelde (26rem): özet, bekleyenler, "Gitmeden önce", katlı liste ve 4 eylem üst üste; giriş bilgisi üç ayrı yerde tekrarlanıyor | `kart/MekanKarti.jsx`, `KartOzeti.jsx`, `KartPratik.jsx`, `BekleyenDogrulamalar.jsx` |
| 7 | 1280 px'te kart açıkken üç sütun yarışıyor | `HaritaSayfasi.jsx`, `index.css` |
| 8 | Harita listenin yerine geçiyor; bina bilgisi Leaflet popup'ında | `harita/Harita.jsx`, `BinaIsaretcisi.jsx` |
| 9 | Stil tek dosyada 3017 satır; eski değişken adları ve `puan-*` stilleri duruyor, `puan.js` hiçbir bileşende kullanılmıyor | `index.css`, `puan.js`, `sabitler.js` |

## Dosya planı

| Adım | Dosyalar |
|---|---|
| Token'lar | `stil/tokenlar.css` (yeri aynı, değerler yeni); `index.css` parçalara ayrılır; `scripts/kontrast.mjs` |
| Sözlük | `metin/tr.js`, `sabitler.js` |
| Kabuk | `Duzen`, `Header`, `Altbilgi`; `GirisBandi` silinir |
| Bul ekranı | `HaritaSayfasi` → `BulSayfasi`; `IhtiyacSecici`; yeni `SecimCubugu`, `SonucSatiri`, `DurumIkonu`; `SonucListesi` |
| Detay | yeni `pages/MekanSayfasi`, `OzellikSatiri`, `KonumOnizleme`; `kart/` içinden `SesOlcumu`, `BildirimFormu`, `HataFormu`, `TeyitAlani` kalır; `MekanKarti`, `KartOzeti`, `KartPratik`, `PanelKabugu` silinir |
| Harita | `harita/*`, yeni `AltSayfa` (bottom sheet) |
| Testler / betikler | `ekranKurallari.test.jsx`, `duyusalMod.test.jsx`; `klavye`, `kabul`, `ekran` betikleri |
| Dokunulmaz | `eslesme.js`, `girisSirasi.js`, `ihtiyac.js` mantığı, `lib/kaynak/*`, `supabase/**`, panelin işlevi |

## Kontrast (istenen renkler, WCAG 2.x)

| Çift | Oran |
|---|---|
| Metin `#1B1F24` / `#FFFFFF` · `#F6F7F9` | 16,56 · 15,45 |
| İkincil `#4B5563` / `#F6F7F9` | 7,05 |
| Ana renk `#0B5C6B` / `#FFFFFF` · `#F6F7F9` | 7,62 · 7,10 |
| Uygun `#1E7B3A` / `#E6F4EA` | 4,68 |
| Bilgi eksik `#7A4B00` / `#FFF4D6` | 6,76 |
| Uygun değil `#B42318` / `#FDECEA` | 5,75 |
| Veri yok `#5B6470` / `#EEF0F3` | 5,25 |
| Kenarlık `#D9DDE3` / `#FFFFFF` | **1,36** (kontrol kenarı için 3:1 gerekir) |

Kenarlık rengi yalnızca kart ve ayraçta kullanılacak; düğme ve form alanları daha koyu ayrı bir token alacak (≥ 3:1).
