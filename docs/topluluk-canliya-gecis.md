# Topluluk düzenlemesi: canlıya geçiş

Bütün adımları Mustafa çalıştırır. Sırayı bozma: **yedek → örnek veriyi sil → migration → kontrol → merge.**

**4. ve 6. adımı arka arkaya yap.** Migration ile merge arasında eski site açık kalır ve bozuk görünmez. Canlıdaki kod, iki migration uygulanmış yerel veritabanıyla denendi (19 Aralık):

| | Arada ne olur |
|---|---|
| Ana sayfa, ihtiyaç seçimi, harita, mekân ve bina sayfaları | Çalışır |
| Hatalı bilgi bildir, panelden değer girme | Çalışır |
| "Bilgi ekle / düzelt" ve "Bu bilgiyi doğrula" | **Hata verir, kaydetmez** (eski tablolara yazma kapanır) |
| Görünüş | Tür bazı yerlerde küçük harfle "spor" / "koridor" yazar; kartta "Mekân türü" satırı çıkar |

Veri kaybı olmaz. Arada panelde Kriterler sekmesini kullanma. Merge'den sonra da açık kalmış eski sekmeler yenilenene kadar aynı hatayı verir.

## Önce telefonda dene (canlıya dokunmadan)

```bash
VITE_SUPABASE_URL= VITE_SUPABASE_ANON_KEY= npm run dev -- --host
```

Baştaki iki boş değer **şart**: yalnızca `npm run dev -- --host` `.env`'i okur ve canlı veritabanına bağlanır. Doğru açıldıysa altbilgide "Örnek veri modu" yazar. Telefon aynı Wi-Fi'deyken *Network* adresini aç; Mac izin sorarsa gelen bağlantılara izin ver. Kampüs ağı cihazların birbirini görmesini engelleyebilir; o zaman telefonun erişim noktasını kullan.

Bu yolla "Ortam sesini ölç" ve bağlantı kopyalama denenemez: tarayıcı ikisini de https ister. Canlıda dene.

## Hazırlık

```bash
cd ~/Desktop/GLB300/web
git checkout topluluk
read -rs DB_URL && export DB_URL     # bağlantı adresini yapıştır, Enter; ekranda görünmez
mkdir -p ~/sensorymap-yedek
```

Bağlantı adresi: Supabase → Connect → *Session pooler*. 11 Aralık'ta sohbete yazılan veritabanı şifresi hâlâ sıfırlanmadıysa önce onu sıfırla.

## 1. Elle yedek

Ücretsiz planda otomatik yedek yok.

```bash
pg_dump "$DB_URL" --schema=public --no-owner -f ~/sensorymap-yedek/yedek-topluluk-oncesi.sql
ls -lh ~/sensorymap-yedek/yedek-topluluk-oncesi.sql     # boş olmamalı
```

`pg_dump` sürümü sunucudan (17) eski olursa çalışmaz; PostgreSQL 17'nin `pg_dump`'ını kullan.

## 2. Örnek veriyi sil (ertelendi)

20 Aralık kararı: örnek veri şimdilik kalıyor, bu adım atlanabilir; migration'lar örnek veriyle yerelde denendi. Gerçek bilgiler girilince çalıştır.

```bash
psql "$DB_URL" -f supabase/kontrol/ornek-veri-sil.sql
```

`kalan_ornek` 0 olmalı. `silinen` en çok 88'dir; ekip bir örnek değeri panelden değiştirdiyse o satır silinmez. Böyle satırları panelden kontrol et.

## 3. Uyarıyı kaldır

Örnek veri durdukça uyarı açık kalır. 2. adımdan sonra `src/sabitler.js` → `ORNEK_VERI_UYARISI = false` yap ve yayınla.

## 4. Migration

```bash
psql "$DB_URL" -Atf supabase/kontrol/veri-dokumu.sql > ~/sensorymap-yedek/once.json
psql "$DB_URL" -v ON_ERROR_STOP=1 -1 -f supabase/migrations/20261219120000_topluluk.sql
psql "$DB_URL" -v ON_ERROR_STOP=1 -1 -f supabase/migrations/20261219180000_aralik_ve_tur.sql
psql "$DB_URL" -v ON_ERROR_STOP=1 -1 -f supabase/migrations/20261225120000_dogrulamasiz.sql
```

Üçü de gerekli, bu sırayla. Üçüncüsü doğrulamayı kaldırır (25 Aralık kararı): değeri olan her bilgi kesin sayılır, kullanıcı değişikliği hemen sonuçlara yansır, "Şu an nasıl?" cevabı gürültü ve oturma yoğunluğu bilgisini değiştirir, ekip ölçümü olan mekânda da gürültü değiştirilebilir (en yeni bilgi geçerli). Arayüz bu migration'dan önce de doğrulamasız görünür; migration sunucunun da aynı kuralı uygulamasını sağlar. İkincisi sayısal bilgileri hazır aralıklarla düzenlemeye açar, `mekan_turu` kriterini ekler ve pilot mekânlarda `diger` olan türleri düzeltir (Antrenman salonu → spor, koridorlar → koridor).

`-1`: hata olursa o dosyadan hiçbir şey uygulanmaz. İlkinin çıktısında şu satırlardan birini ara:
- `pg_cron: saatlik kimlik temizliği kuruldu.` → tamam.
- `pg_cron yok` ya da `pg_cron kurulamadı` → Supabase → Database → Extensions → `pg_cron`'u aç, sonra SQL Editor'de:
  ```sql
  select cron.schedule('sensorymap-anlik-kimlik', '17 * * * *', 'select public.anlik_kimlik_temizle()');
  ```
  Bu yapılmazsa 24 saatlik silme yalnızca biri siteyi açınca çalışır. Gizlilik sayfasındaki söz için zamanlayıcı gerekli.

## 5. Kontrol

```bash
psql "$DB_URL" -Atf supabase/kontrol/veri-dokumu.sql > ~/sensorymap-yedek/sonra.json
psql "$DB_URL" -Atf supabase/kontrol/tanim-dokumu.sql > ~/sensorymap-yedek/sonra-tanim.json
npm run filtre-karsilastir -- ~/sensorymap-yedek/once.json ~/sensorymap-yedek/sonra.json ~/sensorymap-yedek/sonra-tanim.json
node scripts/supabase-kontrol.mjs
```

Beklenen: "Tüm sonuçlar migration öncesiyle birebir aynı." ve "Bağlantı tamam." `supabase-kontrol` bir anonim oturum açar; veri yazmaz.

## 6. Merge

`topluluk` dalı `ui-yeniden` ve `gorsel-dil`'i de içerir. `main`'e alınca Vercel otomatik yayınlar. Sonra canlıda:
1. Telefonda bir bilgiyi değiştir → "Doğrulanmadı" görünmeli → "Geri al".
2. Panele gir → "Son değişiklikler"de ikisi de görünmeli.
3. Örnek veri duruyorsa sitenin üstünde uyarısı görünmeli; silindiyse kalkmış olmalı.
4. Gizli pencerede ana sayfayı aç → "Nasıl bir yer arıyorsun?" görünmeli; seçip yenileyince "Senin için: …" satırı gelmeli.
5. Bir kapıda eşiğe dokun → üç seçenek açılmalı; denemeni "Geri al".

## Anonim oturum sınırını yükselt

Varsayılan: IP başına saatte 30 yeni oturum. Kampüs ağında herkes aynı IP'den çıkabilir; sınıra takılan kişi "Şu an çok kişi katkı veriyor" mesajını görür.

Supabase → Authentication → Rate Limits → *Anonymous sign-ins*: **150–300**. Kullanıcı testlerinden önce yap.

## Turnstile'ı açmak (geniş duyurudan önce)

Kod hazır, ayar kapalı. Yalnızca katkı anında ve ekip girişinde çalışır.

1. Cloudflare → Turnstile → Add widget; alan adı `sensorymap-green.vercel.app`, tür **Invisible**. Site key ve secret key'i al.
2. Vercel → Settings → Environment Variables: `VITE_TURNSTILE_SITE_KEY` = site key. **Yeniden yayınla** ve yayının bitmesini bekle.
3. Supabase → Authentication → Attack Protection → CAPTCHA: aç, Turnstile seç, **secret key**'i yapıştır.

Sıra önemli: 3, 2'den önce yapılırsa yeni katkılar **ve ekip girişi** durur. Kapatırken tersi: önce Supabase, sonra Vercel. Secret key'i koda ya da `.env`'e yazma. Açılınca gizlilik sayfasına Cloudflare bölümü kendiliğinden eklenir.

`vercel.app` önizleme adreslerinde katkı denenecekse o adresi de widget'a ekle.

## Geri alma

Ters sırayla; yalnızca sondakini geri almak yeterliyse ilk satırda dur:

```bash
psql "$DB_URL" -v ON_ERROR_STOP=1 -1 -f supabase/geri-al/20261225120000_dogrulamasiz_geri_al.sql
psql "$DB_URL" -v ON_ERROR_STOP=1 -1 -f supabase/geri-al/20261219180000_aralik_ve_tur_geri_al.sql
psql "$DB_URL" -v ON_ERROR_STOP=1 -1 -f supabase/geri-al/20261219120000_topluluk_geri_al.sql
```

İlki: kullanıcıların seçtiği aralıklar önceki doğrulanmış sayıya döner, sayı yoksa silinir; değiştirdikleri mekân türleri silinir. İkincisi:

Alan değerleri olduğu gibi kalır; topluluk kayıtları (düzenleme geçmişi, oylar, etiketler) **silinir**. Önce yeni bir yedek al. Yeni arayüz migration'sız da salt okunur çalışır; eski "Bilgi ekle" formunu geri getirmek için Vercel'de önceki yayına dön.

## Proje sonu silmesi (en geç 31 Ocak 2027)

```bash
psql "$DB_URL" -v ON_ERROR_STOP=1 -v onay=SIL -f supabase/kontrol/topluluk-sil.sql
```

Katkı kayıtlarını, anonim oturumları ve hata bildirimlerini siler; mekân değerleri kalır. `~/sensorymap-yedek/` altındaki yedekler de silinmeli. Site sonra açık kalacaksa yeni katkılar yeniden kayıt oluşturur.
