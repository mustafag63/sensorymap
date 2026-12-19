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
| Bul ekranı | `HaritaSayfasi` → `BulSayfasi`; `IhtiyacSecici`; yeni `SecimCubugu`, `SonucSatiri`, `SonucRozeti`; `SonucListesi` |
| Detay | yeni `pages/MekanSayfasi`, `pages/BinaSayfasi`, `Girisler`, `OzellikSatiri`, `KonumOnizleme`, `kart/SonucKutusu`, `kart/Ortam`, `kart/Katkilar`; `kart/` içinden `SesOlcumu`, `BildirimFormu`, `HataFormu`, `TeyitAlani` kalır; `MekanKarti`, `KartOzeti`, `KartPratik`, `PanelKabugu` silinir |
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

## Uygulanan token'ların kontrastı (`npm run kontrast`, 2026-12-19)

Metin için hedef ≥ 6,9 (önceki arayüzün düzeyi; AA 4,5 ister), kontrol kenarı için ≥ 3.

| Tema | Çift | Oran |
|---|---|---|
| açık | `metin` / `zemin` | 15.45 |
| açık | `metin` / `yuzey` | 16.56 |
| açık | `ikincil` / `zemin` | 7.05 |
| açık | `ikincil` / `yuzey` | 7.56 |
| açık | `vurgu` / `zemin` | 7.10 |
| açık | `vurgu` / `yuzey` | 7.62 |
| açık | `vurgu-ustu` / `vurgu` | 7.62 |
| açık | `vurgu-ustu` / `vurgu-koyu` | 10.17 |
| açık | `metin` / `vurgu-zemin` | 14.20 |
| açık | `uygun-metin` / `uygun-zemin` | 6.93 |
| açık | `eksik-metin` / `eksik-zemin` | 7.54 |
| açık | `degil-metin` / `degil-zemin` | 7.90 |
| açık | `dogrulandi` / `yuzey` | 7.87 |
| açık | `dogrulanmadi` / `yuzey` | 8.27 |
| açık | `bilgi-yok` / `yuzey` | 7.91 |
| açık | `bilgi-yok` / `zemin` | 7.38 |
| açık | `uyari-metin` / `uyari-zemin` | 7.54 |
| açık | `hata` / `yuzey` | 9.03 |
| açık | `hata` / `hata-zemin` | 7.90 |
| açık | `kenar` / `yuzey` | 4.74 |
| açık | `kenar` / `zemin` | 4.42 |
| açık | `uyari-kenar` / `uyari-zemin` | 4.21 |
| açık | `vurgu` / `vurgu-zemin` | 6.53 |
| koyu | `metin` / `zemin` | 15.64 |
| koyu | `metin` / `yuzey` | 14.10 |
| koyu | `ikincil` / `zemin` | 9.91 |
| koyu | `ikincil` / `yuzey` | 8.93 |
| koyu | `vurgu` / `zemin` | 9.64 |
| koyu | `vurgu` / `yuzey` | 8.69 |
| koyu | `vurgu-ustu` / `vurgu` | 8.69 |
| koyu | `vurgu-ustu` / `vurgu-koyu` | 11.07 |
| koyu | `metin` / `vurgu-zemin` | 11.50 |
| koyu | `uygun-metin` / `uygun-zemin` | 8.78 |
| koyu | `eksik-metin` / `eksik-zemin` | 9.98 |
| koyu | `degil-metin` / `degil-zemin` | 8.28 |
| koyu | `dogrulandi` / `yuzey` | 9.38 |
| koyu | `dogrulanmadi` / `yuzey` | 10.63 |
| koyu | `bilgi-yok` / `yuzey` | 8.93 |
| koyu | `bilgi-yok` / `zemin` | 9.91 |
| koyu | `uyari-metin` / `uyari-zemin` | 9.98 |
| koyu | `hata` / `yuzey` | 8.27 |
| koyu | `hata` / `hata-zemin` | 8.28 |
| koyu | `kenar` / `yuzey` | 5.39 |
| koyu | `kenar` / `zemin` | 5.98 |
| koyu | `uyari-kenar` / `uyari-zemin` | 9.98 |
| koyu | `vurgu` / `vurgu-zemin` | 7.09 |
