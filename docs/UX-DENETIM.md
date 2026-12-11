# UX ve erişilebilirlik denetimi (2026-12-11)

**Hedef kitle:** tekerlekli sandalye kullananlar, hareket kısıtı olanlar, gürültüye ya da ışığa hassas olanlar, az görenler ve ekran okuyucu kullananlar.
**Soru:** Kullanıcı bir mekâna gitmeden önce "girebilir miyim, kata çıkabilir miyim, ortam bana uygun mu, ne zaman gitmeliyim, hangi kapıdan girmeliyim" sorularının cevabını birkaç saniyede alabiliyor mu?

**Yöntem**
- Playwright ile 375 / 768 / 1280 px'te 10 sayfa ve akış gezildi: ana sayfa, ihtiyaçlı liste, harita, kart (ihtiyaçsız, ihtiyaçlı, verisiz), Hakkında, Gizlilik, panel girişi, 404. Ayrıca %200 yakınlaştırma (640 CSS px), az hareket tercihi ve geri tuşu denendi.
- Yazma akışları (bildirim, teyit, hatalı bilgi, ses ölçümü — sahte mikrofonla) yalnızca **yerel örnek veri** modunda denendi; canlı veritabanına yazılmadı.
- Otomatik tarama: axe-core 4.14 (WCAG 2.0/2.1/2.2 A–AA + en iyi uygulamalar) ve Lighthouse 12, canlı yayına karşı.
- Değerlendirilen tasarımdır. Canlıdaki geçici örnek veri ve tahmini konumlar ayrıca not edildi.

**Ölçümler (önce)**

| Lighthouse | Mobil | Masaüstü |
|---|---|---|
| Erişilebilirlik | 100 | 100 |
| Performans | 88 (LCP 2,1 sn, CLS 0,198) | 100 |
| En iyi uygulamalar | 100 | 100 |
| SEO | 91 (robots.txt yerine HTML dönüyor) | 91 |

- **axe:** 3 kural ihlali (aşağıda P1-1, P2-7, P2-8).
- **Diğer:** yatay taşma yok (3 boyut + %200). Az hareket tercihinde hiçbir öğede geçiş ya da animasyon yok. Sayfa başlıkları, `lang="tr"`, meta açıklama, favicon ve 404 sayfası var. Konsol hatası yok.

## P1 — kullanımı engelliyor

**P1-1. Hakkında ve Gizlilik sayfaları klavyeyle kaydırılamıyor.**
- Sayfanın kaydırma kabı `<main>` (`.app-main`) ve bu sayfalarda içinde odaklanabilir öğe yok.
- PageDown ve ok tuşları hiçbir şey yapmıyor: Gizlilik'te 1548 px, Hakkında'da 846 px metne klavyeyle ulaşılamıyor. Yalnızca "İçeriğe geç" bağlantısını kullanan bunu aşabiliyor.
- axe: `scrollable-region-focusable` (serious).
- Görüntü: `ux/once/gizlilik-1280.png`

## P2 — kullanımı zorlaştırıyor

**P2-1. Mobilde sonuçlara ulaşmak uzun kaydırma istiyor.**
- Bandın altında 8 ihtiyaç kartı var. Liste ya da harita ancak yaklaşık 1000 px aşağıda başlıyor; harita görünümünde harita ilk ekranda hiç görünmüyor.
- Tek elle kullanımda zor. "Sonuçlara geç" bağlantısı var ama ihtiyaç listesinin altında.
- Görüntüler: `ux/once/ana-375.png`, `ux/once/harita-375.png`

**P2-2. "Hangi kapıdan girmeliyim, sığar mıyım?" kartın üstünde cevapsız.**
- Özet yalnızca "Basamaksız giriş: Ana giriş" diyor. Kapı genişliği ve eşik yalnızca katlı "Tüm bilgiler"de.
- Girişe nasıl gidileceği (yol tarifi) yok.
- Görüntü: `ux/once/kart-375.png`

**P2-3. "Ne zaman gitmeliyim?" cevapsız.** Sakin saat gürültüsü yalnızca "Tüm bilgiler"de; özet yalnızca yoğun saati gösteriyor.

**P2-4. Bilginin kim tarafından doğrulandığı görünmüyor.** Yalnızca "Doğrulandı" rozeti ve "Son güncelleme" tarihi var. "Ekip yerinde kontrol etti" mi, "iki kişi teyit etti" mi belli değil; güven kurmak zor.

**P2-5. "Kapat"tan sonra geri tuşu kartı yeniden açıyor.** Kapat yeni bir geçmiş kaydı ekliyor; telefonda geri tuşuyla listeye dönmek isteyen kullanıcı yeniden karta düşüyor.

**P2-6. Haritada işaretçilerin anlamı açıklanmıyor; önerilen giriş haritada ayırt edilmiyor.**
- Dolu / kesikli / soluk işaretçi farkı yalnızca Hakkında'da bile yok.
- Görüntü: `ux/once/harita-1280.png`

**P2-7. İhtiyaç düğmelerinin erişilebilir adı görünen metnin tamamını içermiyor.**
- Ad yalnızca "Basamaksız giriş"; açıklama ayrı okunuyor.
- axe: `label-content-name-mismatch` (serious) — 8 düğme, her sayfada.

**P2-8. Geçici örnek veri uyarısı hiçbir landmark'ın içinde değil.** Ekran okuyucu landmark gezintisinde atlanıyor (axe: `region`).

**P2-9. Bildirim formu uzun, onay zayıf.**
- 3 seçim alanı var ("Bilgi neyle ilgili?", "Kriter", "Değer"); kişi önce hedefi, sonra kriteri seçmek zorunda.
- Gönderimden sonra yalnızca küçük yeşil bir satır çıkıyor.
- Görüntüler: `ux/once/akis-bildirim-formu-375.png`, `ux/once/akis-bildirim-sonrasi-375.png`

**P2-10. Terim tutarsızlığı.** Eksik bilgi bir yerde "Veri yok" (kriter rozeti), başka yerde "Bilgi yok" (ihtiyaç satırı, özet). Durum adları her yerde aynı olmalı.

## P3 — güzel olur (bu turda yapılmadı)

- Haritada bina işaretçilerinin etiketleri üst üste biniyor (tahmini konumlar ızgara üzerinde; konumlar düzeltilince azalır). Yakınlaşınca ayrışıyor.
- Masaüstünde harita bandın altında başlıyor; harita görünümünde bandı daraltmak ya da haritayı yukarı almak.
- "SensoryMap" başlık bağlantısı 30 px, "İçeriğe geç" 40 px yüksekliğinde (AA'nın 24 px sınırını geçiyor, 44 px önerisinin altında).
- Mobil CLS 0,198 (veri gelince liste yerleşiyor); yükleniyor iskeleti ile azaltılabilir.
- Kullanılmayan JavaScript yaklaşık 158 KiB: Leaflet yalnızca harita görünümünde yüklenebilir (kod bölme).
- `robots.txt` yok (Vercel yönlendirmesi HTML döndürüyor); SEO 91.
- 404 sayfasındaki "Haritaya dön" bağlantısı artık liste açtığı için "Mekânlara dön" olmalı.
- "Uygun Eşleşme" (grup başlığı) ve "Uygun eşleşme" (rozet) büyük harf farkı.
- Kartta önerilen girişin fotoğrafı (`foto_url` sütunu var, veri yok).
- Paylaşımda telefonun paylaşım menüsü (`navigator.share`); şimdilik yalnızca bağlantı kopyalama.

## Yapılanlar

Ayrıntı ve önce/sonra görüntüleri aşağıda, iyileştirme bölümünde.
