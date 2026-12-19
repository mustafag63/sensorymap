# Veritabanı Şeması

> Kaynak: [`docs/SPEC.md`](SPEC.md) §6. SQL: [`supabase/migrations/`](../supabase/migrations/), örnek veri: [`supabase/seed.sql`](../supabase/seed.sql).
>
> **2026-12-04'ten beri kriter ve filtre tanımları veritabanındadır** (`kriter_tanimlari`, `filtre_tanimlari`; migration `20261204120000_kriter_filtre_tanimlari.sql`). Ekip bunları panelin **Kriterler** ve **Filtreler** sekmelerinden yönetir; kod değişikliği gerekmez. `src/data/kriterler.js` yalnızca örnek veri modunun, testlerin ve migration'daki başlangıç tanımlarının kaynağıdır (`npm run tanim-sql`). Aşağıdaki tablo başlangıç (27 kriter) listesidir; güncel liste veritabanındadır.

## Gizlilik ilkesi

**Hiçbir tabloda isim, e-posta, yaş, tanı, sağlık bilgisi veya konum geçmişi yoktur ve eklenmeyecektir.**
Kullanıcı katkıları yalnızca Supabase anonymous sign-in ile üretilen `anonim_id = auth.uid()` ile ilişkilendirilir. Bu kimlik dışarıya verilmez: bekleyen bildirimler herkese `bekleyen_bildirimler()` fonksiyonuyla `anonim_id` olmadan gösterilir.
`ekip_uyeleri` yalnızca ekip hesaplarının Supabase Auth kimliğini tutar (e-posta Supabase Auth'ta durur, bu tablolarda değil).

## Model: Bina → Giriş → Mekân

```
binalar  (id, ad, enlem, boylam, notlar, olusturma)
girisler (id, bina_id → binalar, ad, enlem, boylam, olusturma)
mekanlar (id, bina_id → binalar, ad, tur, kat, enlem, boylam, foto_url, olusturma)

alanlar  (id, nesne_turu ['giris'|'mekan'], nesne_id, alan_adi, deger,
          durum ['veri_yok'|'teyitsiz'|'dogrulanmis'], kaynak ['ekip'|'kullanici'],
          olcum_zamani, olcum_cihazi, guncelleme)   UNIQUE(nesne_turu, nesne_id, alan_adi)

bildirimler       (id, nesne_turu, nesne_id, alan_adi, deger, anonim_id, tarih, durum ['bekliyor'|'dogrulandi'])
teyitler          (id, bildirim_id → bildirimler, anonim_id, tarih)   UNIQUE(bildirim_id, anonim_id)
hata_bildirimleri (id, nesne_turu, nesne_id, aciklama, tarih, cozuldu)
ekip_uyeleri      (kullanici_id → auth.users, eklenme)

kriter_tanimlari  (anahtar PK, nesne, grup, etiket, aciklama, tip ['secim'|'sayi'|'metin'], secenekler jsonb,
                   birim, uygun_en_az, uygun_en_fazla, bagli_alan, bagli_degerler jsonb,
                   olcum, yalniz_ekip, kartta, temel, aktif, sira, guncelleme)
filtre_tanimlari  (anahtar PK, etiket, aciklama, seviye ['giris'|'mekan'], kosullar jsonb, olcum jsonb, aktif, sira, guncelleme)
degisiklik_kaydi  (id, tablo, anahtar, islem ['ekle'|'guncelle'|'arsivle'|'geri_al'], eski jsonb, yeni jsonb, kullanici_id, tarih)
```

- `mekanlar.tur`: ekibin kayıt açarken seçtiği tür (`kutuphane`, `yemekhane`, `calisma_salonu`, `kafe`, `spor`, `koridor`, `diger`). `alanlar`'da `mekan_turu` satırı varsa o geçerlidir. Seçenekler `kriter_tanimlari`'ndan yönetilir.
- `mekanlar.kat`: 0 giriş katıdır. Kat ekip tarafından girilir ve eşleşmede doğrulanmış sayılır.
- `alanlar` içinde satırın olmaması `veri_yok` ile aynı anlama gelir.
- `durum = veri_yok` ⇔ `deger is null` (CHECK).
- `olcum_zamani` ve `olcum_cihazi` gürültü kriterleri için tutulur: aynı yer sabah sessiz, öğlen gürültülü olabilir.
- `nesne_id` çok biçimli olduğu için yabancı anahtar yok. Varlığı, bildirim eklenirken trigger denetler; giriş/mekân silinince bağlı kayıtlar trigger ile silinir.

## Kriterler ve geçerli değerler

Nergis Zeynep'in kesin listesine göre (SPEC §2). Sayılar metin olarak, en fazla 3 basamak ve 2 ondalık, **nokta** ile saklanır (ör. `1.3`).

| nesne | alan_adi | Değerler |
|---|---|---|
| giris | giris_turu | ana, yan, erisilebilir_alternatif |
| giris | basamaksiz | var, yok |
| giris | esik_cm | sayı (≤ 1,3 uygun) |
| giris | kapi_genisligi_cm | sayı (≥ 90 uygun) |
| giris | kapi_tipi | otomatik, elle |
| giris | kapi_acilma | kolay, agir |
| giris | acik_saatler | 1–200 karakter metin |
| giris | rampa_var | var, yok |
| giris | rampa_genislik_cm | sayı (≥ 100 uygun) |
| giris | rampa_egim_yuzde | sayı |
| mekan | asansor_var | var, yok, gerek_yok |
| mekan | asansor_calisiyor | evet, hayir |
| mekan | asansor_tekerlekli | uygun, uygun_degil (bilgi; filtrede değil) |
| mekan | asansor_kabin | 1–200 karakter metin (ör. "110x140") |
| mekan | asansor_kapi_cm | sayı (≥ 90 uygun) |
| mekan | ic_kapi_cm | sayı (≥ 90 uygun) |
| mekan | erisilebilir_wc | var, yok |
| mekan | gurultu_yogun, gurultu_sakin | sessiz, orta, gurultulu (+ `olcum_zamani`, `olcum_cihazi`) |
| mekan | gurultu_yogun_db | sayı, dB (yalnızca ekip; `bildirimler` tablosu kabul etmez) |
| mekan | muzik | var, yok |
| mekan | baskin_isik | dogal, led, floresan, los |
| mekan | acik_floresan | var, yok |
| mekan | oturma | seyrek, orta, sik |
| mekan | mobilya_duzeni | acik, sik_dizilmis |
| mekan | sessiz_alan | var, yok |
| mekan | alternatif_oturma | var, yok |

`alanlar.olcum_cihazi`: `ses_modulu` (telefon), `spl_metre` ya da `ipad_niosh` (iPad + NIOSH SLM, kalibrasyon referansı); boş olabilir. Kullanıcı bildirimlerinde cihaz bilinmediği için boş kalır; ekip panelden girer.

## Kriter ve filtre tanımları (2026-12-04)

- **Değer doğrulaması** `kriter_tanimlari`'ndan okunur: `gecerli_kriter()` / `gecerli_kriter_anahtari()` artık `stable` ve tabloyu okur. Bu yüzden `alanlar` ve `bildirimler`'deki eski CHECK'ler kaldırıldı; aynı denetimi `alan_kontrol` ve `bildirim_alan_kontrol` BEFORE trigger'ları yapar. `yalniz_ekip` kriterler (ör. `gurultu_yogun_db`) kullanıcı bildirimi olarak kabul edilmez.
- **Arşiv:** tanımlar silinmez (trigger + RLS'de silme politikası yok). Arşivlenen kriterin değerleri durur; sitede ve panelde gizlenir; yeni değer yazılamaz; geri alınınca döner. Arşivlenen filtre filtre çubuğundan kalkar.
- **Bozulma koruması** (`kriter_tanim_kontrol`, `filtre_tanim_kontrol`; JS karşılığı `src/lib/tanimKorumasi.js`, mesajlar birebir aynı):
  - Anahtar hiçbir zaman değişmez.
  - **Sistem kriterleri** (`basamaksiz`, `rampa_var`, `asansor_var`, `asansor_calisiyor`, `gurultu_yogun`, `gurultu_yogun_db`) arşivlenemez; nesne ve tipleri değişmez (kod bunları adıyla kullanır).
  - Aktif bir filtrenin kullandığı kriter arşivlenemez; nesnesi ve tipi değişmez. Kayıtlı değeri olan kriterin de nesnesi ve tipi değişmez.
  - Bir filtrede, kayıtlarda (`alanlar` + `bildirimler`) ya da bağlı bir kriterde kullanılan **seçenek değeri** kaldırılamaz; etiketi değişebilir.
  - Aktif filtre koşulları yalnızca aktif, seçenekli ve seviyesiyle aynı nesnedeki kriterlere ve onların seçeneklerine başvurur. `kat` yalnızca mekân filtresinde. Ölçüm kuralı sayısal bir mekân kriteri ister.
- **Değişiklik kaydı:** her ekleme/güncelleme/arşivleme/geri alma `degisiklik_kaydi`'na yazılır (kim: `auth.uid()`). Panel `degisiklik_kaydi_listesi()` ile okur; e-posta yalnızca `ekip_mi()` olana döner, tablolarda e-posta tutulmaz.
- **Geri alma:** `supabase/geri-al/20261204120000_kriter_filtre_tanimlari_geri_al.sql` (migrations klasöründe değil; elle ve tek transaction'da çalıştırılır).

## Durum hesabı (veritabanında)

2026-12-19'dan (`20261219120000_topluluk.sql`) beri:

| Olay | Sonuç |
|---|---|
| Ekip panelden değer girer, "Yerinde doğrulandı" işaretli | `dogrulanmis`, kaynak `ekip` |
| Ekip panelden değer girer, işaretsiz | `teyitsiz`, kaynak `ekip` |
| Kullanıcı düzenler (`alan_duzenle`) | yeni değer hemen görünür, `teyitsiz`; doğrulanmış eski değer `onceki_deger`'de kalır; `surum` artar |
| Aynı değeri seçer | değişiklik yok |
| Değeri giren dışında 2 kişi "Evet" (ve Evet > Hayır) | `dogrulanmis` |
| 2 kişi "Hayır" | `dogrulanmis` ise `teyitsiz`'e düşer (kayıtta `dustu`); itiraz 2'nin altına inerse geri gelir |
| Kullanıcı geri alır (30 sn içinde, başka işlem yoksa) ya da ekip geri alır | önceki değer **ve** durum geri gelir; geri alma da kayda geçer |

Topluluk tabloları: `duzenlemeler` (geçmiş: eski ve yeni satır), `oylar` (alan + sürüm + kişi başına bir), `oy_gecmisi`, `anlik_oylar` ("Şu an nasıl?"; kimlik 24 saat sonra silinir), `etiket_tanimlari`, `etiket_kayitlari`, `oturum_guven`. Ek sütunlar: `alanlar.surum / onceki_deger / onceki_tarih`, `kriter_tanimlari.kullanici_duzenleyebilir`.

Aralıklar (`20261219180000_aralik_ve_tur.sql`): `kriter_tanimlari.hazir_secenekler` (jsonb dizi), sayı ve metin kriterlerinde kullanıcının seçebileceği değerlerdir. Sayıda aralık `alanlar.deger`'e `<=1.3`, `>1.3`, `>=90`, `<90` biçiminde yazılır; `gecerli_kriter()` yalnızca tanımda olan aralığı kabul eder. Kesin sayıyı yalnızca ekip yazar. `aralik_kapsar()` ekip sayısının seçilen aralıkta olup olmadığına bakar.

Fonksiyonlar (`security definer`, `search_path = ''`):
- **Herkes (anonim oturum):** `alan_duzenle`, `duzenleme_geri_al`, `oy_ver`, `anlik_oy_ver`, `etiket_sec`. Düzenleme ve oy, görülen `surum`'u da gönderir; değer bu arada değiştiyse reddedilir.
- **Oturumsuz da:** `topluluk_ozeti()`: yalnızca sayılar ve "benim oyum"; kimlik dönmez.
- **Ekip:** `topluluk_kaydi_listesi`, `topluluk_geri_al`, `oturumu_geri_al`. Kimlik yerine 8 haneli kod.
- `ekip_mi()`. `bildirimler`, `teyitler` ve `bekleyen_bildirimler()` geçmiş için durur; yeni kayıt almaz.

Aynı kurallar örnek veri modu için `src/lib/kaynak/ornekTopluluk.js`'te.

## Row Level Security

Tüm tablolarda RLS açık. Supabase'de anonymous sign-in oturumları da `authenticated` rolündedir; ekip yetkisi `ekip_mi()` ile ayrılır.

| Tablo | Okuma | Yazma |
|---|---|---|
| binalar, girisler, mekanlar | herkes | ekip |
| alanlar | herkes | yalnızca ekip ve trigger'lar |
| kriter_tanimlari, filtre_tanimlari | herkes | ekip ekler ve günceller; silme yok |
| degisiklik_kaydi | ekip | yalnızca trigger |
| bildirimler, teyitler | ekip | kapalı (geçmiş) |
| duzenlemeler, oylar, oy_gecmisi, etiket_kayitlari | ekip | yalnızca fonksiyonlar |
| anlik_oylar, oturum_guven | kimse | yalnızca fonksiyonlar |
| etiket_tanimlari | herkes | ekip ekler ve günceller; silme yok |
| hata_bildirimleri | ekip | herkes ekler (`cozuldu = false`); ekip günceller |
| ekip_uyeleri | yalnızca `ekip_mi()` üzerinden | yalnızca SQL editöründen |

## Test

`supabase/tests/senaryolar.sql`, kuralları gerçek Postgres'te dener: RLS, kendi bilgisini doğrulama, çift oy, 2 Evet / 2 Hayır, geri alma, hız sınırı, ekip yetkisi, silme. Hepsi tek komutla: `PGPORT=5433 supabase/tests/yerel-dene.sh` (yalnızca yerel sunucu). Supabase dışında çalıştırmak için önce `supabase/tests/supabase-iskelet.sql` (rolleri ve `auth.uid()`'yi taklit eder), sonra migration'lar ve `seed.sql` uygulanır. §11 tanım korumasını dener.

Migration öncesi/sonrası karşılaştırma: `supabase/kontrol/veri-dokumu.sql` ve `tanim-dokumu.sql` (yalnızca SELECT) çıktılarıyla `npm run filtre-karsilastir -- once.json sonra.json sonra-tanim.json` kayıt sayılarını, alan satırlarını ve 8 filtrenin her mekândaki sonucunu karşılaştırır.

## Sınırlılık

Tarayıcı verisi silinince yeni bir anonim kimlik oluşur. Bu nedenle doğrulama sistemi kötüye kullanıma karşı tamamen korunaklı değildir (SPEC §6.2).
