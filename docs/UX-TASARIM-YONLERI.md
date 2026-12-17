# SensoryMap: tasarım yönleri, Aşama 2 (2026-12-17)

Dayanak: `docs/UX-INCELEME.md` (bulgular B-01…B-16 ve kararlar K-1…K-7).

**Prototip:** `docs/ux/yonler/prototip.html`. Tarayıcıda açılır; adresin sonuna `#a` ya da `#b` yazarak yön seçilir. Statik bir dosya, bağımlılığı yok.

**Görüntüler (375 px):** `docs/ux/yonler/yon-{a,b}-{ana,liste,kart,bina}-375.png`. Gri tonlama denemesi: `yon-{a,b}-liste-gri-375.png`.

Prototipteki değerler canlıdaki örnek verili içerikten alındı. Liste ekranındaki "Bilgi eksik" satırı ve sayıları, bina ekranındaki diğer girişlerin durumu **temsilî**: yalnızca yerleşimi göstermek için.

---

## 1. İki yönün ortak olduğu kararlar

Seçim hangisi olursa olsun bunlar uygulanır.

**Kabuk (K-2)**
- Menü, örnek veri bandı ve alt bilgi sayfa akışında durur; sabit değildir.
- Menü 375 px'te "Menü" düğmesine dönüşür.
- Örnek veri bandı tek satırlık bir `<details>`: "Bazı bilgiler örnek veridir · Ayrıntı". Kapatılamaz, gizlenemez.
- Kartta "Kapat" düğmesi başlığın **üstünde, kendi satırında** durur. Bu yüzden yazı %200 olsa da sığar.

**İki katmanlı durum dili (K-1)**

| Katman | Değerler | Görünüm | ✓ |
|---|---|---|---|
| **Güvenilirlik**: bilginin kendisi | Doğrulandı / Doğrulanmadı / Bilgi yok | Küçük, satır içi etiket. İkonlar: **mühür** (yeşil), **kum saati** (sarı-kahve), **kısa çizgi** (gri). Dolgu yok. | Asla |
| **Uygunluk**: seçili ihtiyaca göre | Uygun / Bilgi eksik / Uygun değil | Büyük işaretçi ya da plaka. Yalnızca ihtiyaç seçiliyken görünür. | Yalnızca "Uygun" |

- İki katman aynı renk ailesini kullanıyor (SPEC'teki yeşil/sarı/gri korunuyor). Birbirinden **biçimle** ayrılıyorlar: güvenilirlik dolgusuz ve küçük bir metin etiketi; uygunluk dolu ve büyük bir işaret.
- İhtiyaç seçilmediyse kartta "Uygun" kelimesi geçmez. Satırlar olgu ve güvenilirlik taşır: "Gürültü: yoğun saatte orta · Doğrulandı".
- Fiziksel/Duyusal puan rozetleri kalkar. `puan.js` kodda kalır, kullanılmaz.
- "Bilgi eksik" ve "Uygun değil" grup başlıklarının altında tek cümlelik açıklama var. "Doğrulanmadı" etiketinin yanında "Doğrulanmadı ne demek?" açılır notu var.

**Katkı akışı (K-3)**
- Bilgi yoksa satırın içinde **"Bu bilgiyi biliyorum"** düğmesi çıkar.
- Bilgi doğrulanmamışsa satırın içinde **"Doğru, doğrula"** ve **"Farklı, düzelt"** düğmeleri çıkar.
  - "Doğrula" yalnızca aynı değerde bekleyen bir bildirim varsa görünür. Kişinin kendi bildirimiyse görünmez, yerine "Bu bilgiyi sen bildirdin" yazar. Kural mevcut `TeyitAlani` ile aynı.
- Form, ilgili hedef ve kriter seçili olarak açılır.

**Bina görünümü (K-4)**
- `/bina/:id` yolunda (ya da kart gibi bir panelde) sırasıyla: "Hangi kapıdan girmeli?" → önerilen giriş + yol tarifi → diğer girişler → bu binadaki mekânlar.
- Arama önerisindeki bina, harita işaretçisi ve kartın altyazısındaki bina adı buraya bağlanır.

**Liste satırı sadeleşir (B-12)**
- Her şey karşılanıyorsa satırda yalnızca ad ve yer görünür.
- Bilgi eksikse satırda yalnızca eksik olan ihtiyaç ve eylem görünür.

**Dil**
- "Teyit" kelimesi görünen metinlerden kalkar.
- Metadaki ayraç virgüle döner ("Çelik, giriş katı").

---

## 2. Yön A: "Sessiz oda"

**Gerekçe:** Duyusal hassasiyeti olan öğrenci kalabalık arayüzden yoruluyor (D personası, B-08 ve B-12). A, uyarımı en aza indiren yön:
- Doymuş renk yalnızca durumu taşır.
- Zemin hafif yeşilimsi bir kireç tonu: beyaz kadar parlamaz, kremin "sıcak şablon" etkisi de yoktur.
- Gölge yok; ayrım boşlukla ve beyaz yüzeylerle yapılır.

**Öne çıkan tek öğe:** Uygunluğun **şekil dili**. Uygun = dolu daire ✓, Bilgi eksik = kesikli daire ?, Uygun değil = kare ✗. Şekiller sol sütunda durur ve göz listeyi bu sütundan tarar. Gri tonlamada ve renk körlüğünde renk değil şekil konuşur (`yon-a-liste-gri-375.png`).

**Renk** (kontrast, ilgili zemine karşı)

| Rol | Değer | Kontrast |
|---|---|---|
| Zemin / yüzey | `#EEF2EF` / `#FFFFFF` | — |
| Metin | `#17201C` | 14,75:1 |
| İkincil metin | `#4C5852` | 6,58:1 (zemin), 7,43:1 (yüzey) |
| Vurgu (ladin): bağlantı, seçili ihtiyaç | `#1D5C55` | 6,85:1; üstünde beyaz 7,74:1 |
| Bileşen kenarı | `#7D8983` | 3,63:1 yüzey, 3,22:1 zemin (≥ 3:1) |
| Uygun: metin / zemin / şekil | `#1E5B33` / `#E3F0E6` / `#2F7A47` | 6,88:1 · şekil 5,26:1 |
| Bilgi eksik | `#6B4E00` / `#FAF0D2` / `#9A7400` | 6,80:1 · şekil 4,31:1 |
| Uygun değil | `#8A1C1C` / `#F7E4E2` / `#A63A3A` | 7,58:1 · şekil 6,39:1 |
| Doğrulandı / Doğrulanmadı / Bilgi yok (yüzeyde) | `#1E5B33` / `#6B4E00` / `#4C5852` | 8,08 / 7,74 / 7,43:1 |
| Örnek veri bandı | `#5A4300` / `#FAF0D2` | 8,25:1 |

- **Koyu tema** (`prefers-color-scheme: dark`):
  - Zemin `#161513`, metin `#ECE8E1` (14,9:1), ikincil `#B3ADA3` (8,2:1), vurgu `#7FC1DE` (9,2:1).
  - Durum çiftleri: Uygun `#8FD3A3`/`#1D2A21` (8,6:1), Eksik `#F2CC6B`/`#2B2414` (10,0:1), Değil `#F4A3A0`/`#2E1A1A` (8,3:1).
- **`prefers-contrast: more`:** kenarlar metin rengine, şekil kenarları 3 px'e çıkar, zemin beyaza döner.

**Tipografi** (0 TL)
- Başlık: `ui-rounded` (Apple'da SF Pro Rounded). Yoksa sistem fontuna düşer. Yuvarlak uçlar sesi kısar ama okunurluğu düşürmez.
- Gövde: `system-ui`.
- Ölçek (taban 17 px, yaklaşık 1,2 oran): 14 / 17 / 20 / 24 / 30. Satır yüksekliği 1,55 (başlıkta 1,15–1,2). Ağırlıklar 400 / 600 / 650.

**Boşluk:** 4 px tabanlı: 4 · 8 · 12 · 16 · 24 · 32 · 48. Bölüm arası 24–32, satır içi 12–16.

**Köşe ve gölge**
- Kontroller 10 px; yüzeyler (satır, kart, levha) 16 px; ihtiyaç düğmeleri tam yuvarlak (hap).
- Gölge yok; yalnızca 1 px çizgi.

**İkonlar:** Mevcut `Ikon.jsx` dolgulu yalın SVG seti korunur; güvenilirlik için 3 ikon eklenir (mühür, kum saati, çizgi). Yeni paket yok.

**Hareket:** Yok. Yalnızca açılan bölümlerde içerik belirir; geçiş animasyonu yok.

**Yerleşim (375 px)**
```
Ana ekran                      Sonuç listesi                  Mekân kartı (ihtiyaçsız)
SensoryMap          [Menü]     SensoryMap          [Menü]     SensoryMap          [Menü]
[⚠ Örnek veri · Ayrıntı]       (● Basamaksız)(● Sessiz)       ╭───────────────────────╮
Kampüste sana                  (+ İhtiyaç ekle)               │              [✕ Kapat]│
uygun yeri bul                 ──────────────────────────     │ Koridorlar A–F        │
Giriş, asansör, gürültü…       2 uygun · 1 eksik · 12 değil   │ Ana Fabrika, giriş k. │
[🔍 Mekân ya da bina ara  ]                   [Liste|Harita]  │───────────────────────│
Neye ihtiyacın var?            (✓) Uygun (2)                  │⊿ Giriş                │
Fiziksel erişim                    Seçtiğin ihtiyaçların…     │  Mobil Cafe g., rampalı│
(Basamaksız)(Rampa)            ┌ (✓) Kütüphane – okuma …  ┐   │  ✹ Doğrulandı · 11 Ara │
(Asansörle ulaşılabilir)       └     Çelik, giriş katı    ┘   │▯ Kapı ve eşik          │
Duyusal ortam                  (?) Bilgi eksik (1)            │  — Bilgi yok           │
(Sessiz)(Orta gürültü)…            Doğrulanmış bilgi yok…     │  [Bu bilgiyi biliyorum]│
───────────────────────        ┌ (?) Lab koridorları      ┐   │◀ Gürültü               │
15 mekân       [Liste|Harita]  │  Sessiz: doğrulanmadı    │   │  Yoğun orta · sakin orta│
(liste devam eder)             │  [Bu bilgiyi biliyorum]  │   │  ✹ Yoğun doğrulandı    │
                               └──────────────────────────┘   │  ⧗ Sakin doğrulanmadı  │
                               [Uygun olmayan 12'yi göster]   │  [Doğru, doğrula][Düzelt]│
```

Bina görünümü: `yon-a-bina-375.png`. Açık ladin zeminli "Önerilen giriş" yüzeyi, altında diğer girişler ve mekânlar.

**Zayıf yanları**
- Hap biçimli ihtiyaç düğmeleri yan yana dizildiği için açıklama metnine yer yok. Açıklama düğmede değil, seçimden sonra listenin üstünde görünür. Bu, WCAG 2.5.3'ü kolaylaştırır ama ilk kez gelen biri için bir bilgi kaybı (İ personası).
- Durum renkleri yumuşak. Çok parlak güneşte B kadar seçilmez.

---

## 3. Yön B: "Tabela"

**Gerekçe:** Kullanıcının asıl sorusu "buraya girebilir miyim, hangi kapıdan?". Bu bir **yön bulma** sorusu, ve kampüs yön levhaları bu soruyu en az okumayla cevaplamak için tasarlanmış: saf siyah-beyaz, kalın yazı, büyük plakalar. B, az gören (E) ve ilk kez gelen (İ) personalar için en yüksek okunurluğu ve güneş altında en iyi seçilmeyi hedefliyor.

**Öne çıkan tek öğe:** **Giriş levhası.** Önerilen giriş, marka lacivertinde, beyaz ikon kutulu bir yön levhası gibi durur; "Yol tarifi" levhanın içinde. Bina görünümünün ve kartın "Gitmeden önce" kısmının merkezi bu.

**Uygunluk plakaları** gri tonlamada parlaklıkla ayrışır (`yon-b-liste-gri-375.png`):
- **Uygun:** dolu koyu yeşil, beyaz yazı, ✓ (gri tonlamada koyu).
- **Bilgi eksik:** sarı ve çapraz tarama, koyu çerçeve, ? (gri tonlamada orta, desenli).
- **Uygun değil:** beyaz zemin, kırmızı çerçeve, ✗ (gri tonlamada açık).

**Renk**

| Rol | Değer | Kontrast |
|---|---|---|
| Zemin / metin | `#FFFFFF` / `#000000` | 21:1 |
| İkincil metin | `#3F4148` | 10,19:1 |
| Marka (menü, levha) | `#12305A`, üstünde beyaz | 13,16:1 |
| Bağlantı | `#0B4F9C` | 8,04:1 |
| Bileşen kenarı (2 px) | `#000000` | 21:1 |
| Odak | 3 px `#FFBF47` + 2 px siyah iç halka | 12:1 (siyaha karşı) |
| Uygun plakası | beyaz / `#0F5A2A` | 8,35:1 |
| Bilgi eksik plakası | `#3D2E00` / `#FFE08A` + `#3D2E00` çerçeve | 10,24:1; çerçeve 13,2:1 (dolgu tek başına 1,29:1, bu yüzden çerçeve zorunlu) |
| Uygun değil plakası | `#9B1C1C` / beyaz | 8,15:1 |
| Doğrulandı / Doğrulanmadı / Bilgi yok | `#0F5A2A` / `#6A4F00` / `#4B5563` | 8,35 / 7,69 / 7,56:1 |

- **`prefers-contrast: more`:** Uygun `#0A3D1C` (beyazla 12,4:1), Eksik siyah/`#FFD54F` (14,9:1), Değil `#7A0F0F` (11,0:1).
- **Koyu tema:** B'de isteğe bağlı. Levha dili beyaz zemine dayandığı için koyu temada plakalar ters çevrilir. A'dan daha fazla iş çıkarır.

**Tipografi**
- `system-ui`, kalın ağırlıklar (başlık 800, etiket 700).
- Ölçek (taban 18 px, 1,25 oran): 15 / 18 / 22 / 28 / 36. Satır yüksekliği 1,5. Başlıklarda hafif sıkı aralık (−0,015 em).

**Boşluk:** 4 px tabanlı: 4 · 8 · 12 · 16 · 24 · 32. Bölümler kalın 2 px çizgiyle ayrılır; çizgi bilgi taşır (yeni bölüm).

**Köşe ve gölge:** Tüm öğeler 4 px köşeli (levha dili), gölge yok, 2 px çizgi.

**Hedefler:** En az 48 px; ihtiyaç düğmeleri ve ana eylemler 56 px.

**İkonlar:** A ile aynı set. İkonlar levhada beyaz kutu içinde 32 px.

**Yerleşim (375 px)**
```
Ana ekran                      Sonuç listesi                  Bina görünümü
█ SensoryMap        [Menü] █   █ SensoryMap        [Menü] █   █ SensoryMap        [Menü] █
▒⚠ Örnek veri · Ayrıntı ▒▒▒▒   [■Basamaksız ][■ Sessiz    ]   [✕ Kapat]
Kampüste sana                  [+ İhtiyaç ekle]               Ana Fabrika
uygun yeri bul                 ━━━━━━━━━━━━━━━━━━━━━━━━━━━━   3 giriş, 3 mekân
[🔍 Mekân ya da bina ara  ]    2 uygun · 1 eksik   [Liste|H]  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
━━ Neye ihtiyacın var? ━━━━    ━━━━━━━━━━━━━━━━━━━━━━━━━━━━   Hangi kapıdan girmeli?
[Basamaksız  ][Rampa       ]   [✓ Uygun] (2)                  ┏━━━━━━━━━━━━━━━━━━━━━━━━━━┓
[Asansörle   ][            ]   ┃▌Kütüphane – okuma salonu ┃   ┃[⊿] Önerilen giriş        ┃
[Sessiz      ][Orta gürültü]   ┃▌Çelik, giriş katı        ┃   ┃    Mobil Cafe girişi     ┃
[Doğal ışık  ][Floresan yok]   [?▨ Bilgi eksik] (1)           ┃    Rampalı · kapı yok    ┃
[Seyrek oturma]                ┃┆Lab koridorları          ┃   ┃    ✹ Rampa doğrulandı    ┃
━━━━━━━━━━━━━━━━━━━━━━━━━━━━   ┃┆Sessiz: doğrulanmadı     ┃   ┃    [⌖ Yol tarifi]        ┃
15 mekân        [Liste|H]      ┃┆[Bu bilgiyi biliyorum]    ┃   ┗━━━━━━━━━━━━━━━━━━━━━━━━━━┛
                               [Uygun olmayan 12'yi göster]   Diğer girişler / Mekânlar…
```

**Zayıf yanları**
- Daha "yüksek sesli": siyah çizgiler ve kalın yazı, D personası için A'dan daha yorucu olabilir.
- Çapraz tarama desenli plaka bazı kullanıcılarda görsel titreşim yapabilir. Bu yüzden tarama çizgileri ince ve düşük kontrastlı tutuldu; "Duyusal mod"da düz renge döner (bkz. §4).

---

## 4. Küçük ama değerli fikirler: veri kontrolü

| Fikir | Veri var mı? | Öneri |
|---|---|---|
| **Duyusal mod** (renkleri azaltır, deseni ve haritayı kapatır, boşluğu artırır; tercih yalnızca bu cihazda `localStorage`'da) | Veri gerekmez | Öneririm. Gizlilik sayfasına "tercih yalnızca cihazında saklanır" satırı eklenir. |
| **Bilgi başına son doğrulama tarihi ve kaynağı** ("Doğrulandı · ekip yerinde, 11 Ara") | Var: `alanlar.guncelleme`, `kaynak`, `degerKaynagi()` | Öneririm. Prototipte gösterildi. |
| **Ölçüm tarihi** (gürültü için) | Var: `olcum_zamani` | Öneririm (kartta, dB'siz). |
| **Asansör kabin ve kapı ölçüleri özette** (B-07) | Var: kriter olarak; veri doluluğu az | Öneririm. Veri yoksa "Bilgi yok + Bu bilgiyi biliyorum" ile katkıya döner. |
| **Ses ölçümünü kayıtlı kategoriyle yan yana göstermek** ("Şu an: orta · kayıtlı yoğun saat: sessiz") | Kayıtlı kategori var; ölçüm kaydedilmez | Öneririm. Hiçbir şey yazılmaz. |
| **Bina görünümü** (K-4) | Var: `girisler`, `girisSirasi.js` | Karar verildi. |
| Girişe adım adım yönlendirme metni | **Yok.** Girişlerde metin alanı yok; `binalar.notlar` serbest ve dolu değil | Önermiyorum (şema değişikliği gerekir). Yalnızca yol tarifi bağlantısı. |
| En sakin saat | **Yok** (K-5) | Çıkarıldı. |
| Önerilen girişin fotoğrafı | Sütun var (`foto_url`), veri yok | Şimdilik değil. |
| Yoğun/sakin saat aralığı | Tanım yok (B-14) | Gösterilmez. |

---

## 5. Karşılaştırma ve önerim

| | A: Sessiz oda | B: Tabela |
|---|---|---|
| D (duyusal hassas) | **Çok iyi**: düşük uyarım | İyi; Duyusal mod ile daha iyi |
| E (az gören) | İyi (17 px, 7:1+) | **Çok iyi** (18 px taban, 800 ağırlık, 21:1) |
| T (tekerlekli sandalye) | İyi | **Çok iyi**: giriş levhası ön planda |
| İ (ilk kez gelen) | İyi | **Çok iyi**: yön bulma dili tanıdık |
| Gri tonlama / renk körlüğü | Şekille | Parlaklık + desen + şekille |
| Güneş altında | Orta | **Çok iyi** |
| Koyu tema | Kolay, hazır palet | Daha zor |
| Uygulama maliyeti | Orta | Orta (aynı bileşenler, farklı token'lar) |
| "Şablon gibi" görünme riski | Düşük | Düşük |

**Önerim:** B'nin iskeleti (giriş levhası, plakalar, 48–56 px hedefler, 18 px taban) **A'nın sakin yüzeyiyle** birlikte: kireç zemin yerine beyaz, ama siyah 2 px çizgiler yerine A'nın ince çizgileri ve boşlukları. Bu karma bir yön olur. İstersen saf A ya da saf B de uygulanabilir. Token'lar tek dosyada olacağı için yön sonradan değiştirilebilir, bileşenler aynı kalır.

**Seçimden sonra Aşama 3'ün sırası:**
1. K-6 bileşen testleri.
2. Token'lar ve temel bileşenler (düğme, iki katmanlı rozet, satır, levha, alan).
3. Kabuk (K-2) ve %200 / 320 px kabul testi.
4. Ana ekran ve ihtiyaçlar.
5. Liste.
6. Kart ve katkı akışı (K-1, K-3).
7. Bina görünümü (K-4).
8. Harita.
9. Durum ekranları.
10. Gizlilik ve alt bilgi.
11. Panel.

**Senden beklediğim:**
1. A, B ya da önerdiğim karma.
2. "Duyusal mod" yapılsın mı? (`localStorage` kullanır; gizlilik metnine bir satır eklenir.)
3. Bina görünümü ayrı bir sayfa mı (`/bina/:id`, paylaşılabilir), yoksa kart gibi bir panel mi? Önerim: kartla aynı panel düzeninde, ama kendi adresiyle.
