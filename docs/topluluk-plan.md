# Topluluk düzenlemesi: mevcut durum ve plan

2026-12-19, dal `topluluk` (`ui-yeniden`'den). Onaylandı ve uygulandı; son hâli `docs/KARARLAR.md` "Topluluk düzenlemesi" ve `docs/schema.md`'de. Aşağısı onaylanan plandır, adlar uygulamada yer yer değişti.

Başlangıç: 372 test, build, `klavye`, `kabul` geçiyor; lint'te yalnızca eski `supabase-kontrol.mjs` uyarısı. SQL senaryoları geçici yerel PostgreSQL 15'te 74 OK, 0 HATA.

## 1. Bugün nasıl çalışıyor

**Ekip onay kuyruğu yok.** Paneldeki "Bekleyen bildirimler" yalnızca listedir.

| Adım | Nerede |
|---|---|
| Kullanıcı "Bilgi ekle / düzelt" ya da "Bu bilgiyi biliyorum" ile değer gönderir | `BildirimFormu.jsx` → `veri.js` `bildirimGonder` → `bildirimler` tablosuna doğrudan INSERT |
| Tarih ve durum sunucuda atanır, değer tanıma göre denetlenir | trigger `bildirim_hazirla`, `bildirim_alan_kontrol` |
| Alan boş ya da doğrulanmamışsa: değer **anında** görünür, "Doğrulanmadı" | trigger `bildirim_sonrasi` |
| Alan **doğrulanmışsa** ve değer farklıysa: değer **görünmez**, "Bu bilgiye itiraz var" notu çıkar | aynı trigger |
| Başkası "Bu bilgiyi doğrula" der | `TeyitAlani.jsx` → `teyitler` tablosuna INSERT |
| Kişi kendi bildirimini doğrulayamaz | trigger `teyit_hazirla` |
| Bir kişi bir bildirimi bir kez doğrular | `UNIQUE (bildirim_id, anonim_id)` |
| **İki bağımsız doğrulama** → "Doğrulandı" | trigger `teyit_sonrasi` (`sayi >= 2`); örnek modda `kaynak/ornek.js` `teyitEt` |
| Herkese açık okuma, kimliksiz | RPC `bekleyen_bildirimler()` |

RLS: `alanlar`'a yalnızca ekip ve trigger'lar yazar. `bildirimler` ve `teyitler`'e herkes kendi kimliğiyle ekler, yalnızca ekip okur.

Bilinen boşluk: ekibin "yerinde doğrulandı" işaretlemeden girdiği değerin bildirimi yoktur, bu yüzden kullanıcı onu doğrulayamaz.

**`puan.js`:** mekân için "Fiziksel / Duyusal" sonucu hesaplıyor; hiçbir bileşen kullanmıyor. Oturum güveniyle ilgisi yok, bu işte kullanılmayacak.

### Gerçekte ne değişiyor
- **Aynı kalan:** değeri giren dışında 2 bağımsız kişi (ya da ekibin yerinde kontrolü) → Doğrulandı.
- **Değişen:** doğrulanmış değerden farklı bir bilgi artık beklemez, hemen görünür ve alan "Doğrulanmadı" olur. SPEC §3'teki itiraz kuralının yerini alır. SQL senaryosu 6 ve örnek modun ilgili testi bu yüzden yeni kurala göre yazılacak; diğer mantık testlerinin beklenen değerleri değişmeyecek.
- "Yalnızca ekip kuyruğu kalktı" ifadesi doğru olmaz; KARARLAR.md'ye yukarıdaki iki madde yazılacak.

## 2. Veri modeli

Yeni migration: `supabase/migrations/20261219120000_topluluk.sql` ve `supabase/geri-al/` altında karşılığı.

| Nesne | İçerik |
|---|---|
| `alanlar` + sütunlar | `surum` (değer her değişince artar), `onceki_deger`, `onceki_tarih` (son doğrulanmış değer) |
| `kriter_tanimlari` + sütun | `kullanici_duzenleyebilir` |
| `duzenlemeler` | değişiklik geçmişi: alan, eski ve yeni satırın tamamı (jsonb), işlem, `anonim_id` ya da ekip, zaman, geri alınan kayıt |
| `oylar` | alan + `surum` + evet/hayır + kaynak (`dogru_mu`, `ziyaret`, `etiket`) + `anonim_id`; UNIQUE (alan, surum, anonim_id) |
| `oy_gecmisi` | oy değiştirilince eski ve yeni oy |
| `anlik_oylar` | mekân, tür (gürültü / kalabalık), kategori, kaynak (elle / ses ölçümü), zaman, `anonim_id` |
| `etiket_tanimlari` | etiket, nesne, bağlı kriter ve itiraz edilen değer, aktif, sıra; `degisiklik_kaydi` trigger'ı |
| `etiket_kayitlari` | etiket, mekân ya da giriş, zaman, `anonim_id` |
| `oturum_guven` | `anonim_id`, puan; yalnızca fonksiyonlar okur |

Oylar bildirime değil **alan + sürüme** bağlı. Böylece ekibin girdiği doğrulanmamış değerler de doğrulanabilir ve değer değişince eski oylar sayılmaz.

**Fonksiyonlar** (`security definer`, `search_path = ''`):
- Yazma: `alan_duzenle`, `duzenleme_geri_al`, `oy_ver`, `ziyaret_bildir`, `anlik_oy_ver`, `etiket_ekle`. Düzenleme ve oy, kullanıcının gördüğü `surum`'u da gönderir; değer bu arada değişmişse reddedilir.
- Okuma: `topluluk_ozeti()`: alan başına evet / hayır sayısı, "benim oyum", "benim düzenlemem"; mekân başına 2 saatlik anlık özet, 7 günlük etiketler, 30 günlük kişi sayısı. Kimlik dönmez.
- Ekip: `topluluk_kaydi_listesi`, `duzenleme_geri_yukle`, `oturumu_geri_al`. Panelde kimlik yerine kısa takma kod görünür.

**RLS:** yeni tabloları doğrudan yalnızca ekip okur (`oturum_guven` hariç: kimse). İstemciye INSERT / UPDATE politikası verilmez. `bildirimler` ve `teyitler`'in açık INSERT politikaları kalkar; tablolar geçmiş olarak durur.

**Geçiş:** bekleyen bildirimlerden alanda görünen değerle aynı olan düzenlemeye, teyitleri "Evet" oyuna dönüşür. Doğrulanmış değere itirazlar "Hayır" oyu olur; değeri kendiliğinden değiştirmez.

### Kullanıcıya açık kriterler (öneri)

| | Kriterler |
|---|---|
| **Açık** | Giriş: `basamaksiz`, `rampa_var`, `kapi_tipi`, `kapi_acilma`. Mekân: `asansor_var`, `asansor_calisiyor`, `asansor_tekerlekli`, `erisilebilir_wc`, `gurultu_yogun`, `gurultu_sakin`, `muzik`, `baskin_isik`, `acik_floresan`, `oturma`, `mobilya_duzeni`, `sessiz_alan`, `alternatif_oturma` |
| **Kapalı** | Bütün sayılar, `acik_saatler` ve `asansor_kabin` (serbest metin), `giris_turu` (binanın yapısı), `gurultu_yogun_db` |

Sayı ve metin tipli kriterde bayrak açılamaz (CHECK). `yalniz_ekip` bugün aynı işi tersinden görüyor; iki bayrak çelişmesin diye `yalniz_ekip = true` iken yenisi açılamaz. Kapalı alanlarda yalnızca "Bu bilgi yanlış mı?" sorulur; `gurultu_yogun_db` hiç gösterilmediği için onda soru da yok.

### Etiket eşlemesi (öneri)

| Etiket | Nesne | Kritere itiraz |
|---|---|---|
| Asansör çalışmıyordu | mekân | `asansor_calisiyor = evet` |
| Kapı ağırdı | giriş | `kapi_acilma = kolay` |
| Rampa kapalıydı | giriş | yok: kriter rampanın varlığı, açık olması değil (27 Kasım kararı) |
| Giriş kapalıydı | giriş | yok |
| Çok kalabalıktı, Çok gürültülüydü, Işık rahatsız ediciydi | mekân | yok: anlık ya da kişisel |

Binanın birden çok girişi varsa giriş etiketine basınca hangi giriş olduğu ikinci bir çiple sorulur.

## 3. Doğrulama ve itiraz

| Olay | Sonuç |
|---|---|
| Düzenleme | yeni değer, Doğrulanmadı, `surum` + 1; önceki doğrulanmış değer saklanır |
| 5 sn içinde "Geri al" (kendi düzenlemesi, arada işlem yok) | eski satır durumuyla birlikte aynen döner. Sunucu gecikme için 30 sn kabul eder |
| Düzenleyen dışında 2 "Evet" | Doğrulandı (bugünkü kural) |
| Düzenleyenin kendi "Evet"i | reddedilir |
| 2 "Hayır" | "Tartışmalı" notu |
| Başkası eski doğrulanmış değere geri çevirir | yine Doğrulanmadı; 2 "Evet" ister |

**"Buraya gittin mi?" oya nasıl çevrilir:** ihtiyaç ile kriter bire bir değil. Cevap, görünen değerle uyuşuyorsa "Evet", uyuşmuyorsa "Hayır" oyudur. (Görünen "Basamaksız: Yok" iken "ihtiyacım karşılandı" demek itirazdır.)
- Giriş ihtiyaçları önerilen giriş, yoksa kullanıcının seçtiği giriş için sorulur ve girişin adı yazılır.
- Asansörde "Hayır" yalnızca `asansor_calisiyor`'a işlenir. Giriş katında asansör sorulmaz.
- Değer yoksa oy yazılmaz, seçim kontrolü açılır.
- Gürültü burada **sorulmaz**: kayıtlı bilgi yoğun saati anlatır, ziyaret saati bilinmiyor. Onun yeri "Şu an nasıl?".

## 4. Arayüz

| Parça | Dosyalar |
|---|---|
| Satırda düzenleme, "Doğru mu?", önceki bilgi, Tartışmalı | `OzellikSatiri`, `KriterSatiri`; yeni `kart/SatirDuzenle`, `kart/DogruMu`; `TeyitAlani`, `BekleyenDogrulamalar` sadeleşir |
| "Şu an nasıl?", "Oyuma ekle" | `kart/Ortam`, `kart/SesOlcumu` (ölçüm davranışı aynı); yeni `kart/SuAn` |
| "Buraya gittin mi?", etiketler | yeni `kart/Ziyaret`, `kart/Etiketler`; `MekanSayfasi` |
| İyimser güncelleme, geri al, tek seferlik not | `veri.js`, yeni `lib/useTopluluk.js` |
| Panel: "Son değişiklikler", "Etiketler", kriter bayrağı | `PanelSayfasi`, yeni bileşenler, `KriterYonetimi`, `TanimOrtak` |
| Aynı kurallar örnek modda | `kaynak/ornek.js` |
| Dokunulmaz | `eslesme.js`, `girisSirasi.js`, açılış ekranı |

Canlı güncelleme: sayfa açılınca, sekmeye dönünce ve katkıdan sonra veri yenilenir; sürekli bağlantı kurulmaz.

## 5. Kötüye kullanım

- **Hız:** oturum başına 10 dakikada 10 düzenleme, 30 oy (etiket ve anlık oy dahil); sayım geçmişten, fonksiyonun içinde ve oturum kilidiyle yapılır.
- **Güven:** 0'dan başlar; düzenlemesi 2 kişiyle doğrulanınca +1, ekip geri alınca −2. Puan ≤ −2 ise sınır 10 dakikada 3 düzenleme, 10 oy.
- **Sahte çoklu doğrulama:** tarayıcı verisini silen ya da üç gizli pencere açan biri kendi düzenlemesini "Doğrulandı" yapabilir. Bu bugün de mümkün. **"Doğrulanmamış asla Uygun değil" kuralı buna karşı korumaz**, çünkü değer gerçekten Doğrulandı durumuna geçer. Hız sınırı da yeni oturumda sıfırlanır.
- **Yeterli mi:** küçük, tanıdık gruplu bir pilotta kabul edilebilir: zarar görünür ve toplu geri alınabilir. Ama ekip "Son değişiklikler"e düzenli bakmalı. Geniş duyuruda yetmez.
- **Turnstile önerisi (kurulmadı):** teyit adımı yerine **anonim oturum açılırken**. Supabase bunu kendi ayarıyla destekler ve zayıflık oturum üretmektir. Otomasyonu durdurur, elle üç pencere açanı durdurmaz.
- **Supabase sınırı:** anonim oturum açma varsayılan olarak IP başına saatte 30. Kampüs ağı tek IP'den çıkıyorsa toplu bir testte 31. kişi katkı yapamaz. Test öncesi panelden yükseltilmeli (Authentication → Rate Limits).

## 6. Riskler

1. **Canlıdaki 88 örnek değer.** Düzenleme ya da doğrulama satırın `guncelleme` damgasını değiştirir; `ornek-veri-sil.sql` o satırı artık silemez ve uydurma değer gerçek gibi kalır. Üstelik kullanıcılar uydurma bilgiyi doğrulamış olur. Migration'dan **önce** silinmeli.
2. **Tek kişi doğrulanmış bilgiyi düşürebilir.** Kararın doğal sonucu; güvenli yönde hata yapar ama bir kişi birkaç dakikada "Uygun" sonuçlarını boşaltabilir. Toplu geri alma bunun için.
3. **Asansör mekân başına kayıtlı.** Aynı asansör bir mekânda "çalışmıyor" olurken diğerinde "çalışıyor" kalır.
4. **Geçiş anı.** Eski site yeni şemada bilgi gönderemez. Yeni kod, fonksiyonlar yoksa topluluk özelliklerini gizleyecek; migration ile merge arka arkaya yapılmalı.
5. **Bu dal `ui-yeniden`'i içerir;** merge ikisini birden yayınlar.

## 7. Gizlilik

Sayfaya eklenecekler: düzenleme, oy, anlık oy, etiket, zaman, anonim kimlik; oturumun katkılarının kötüye kullanımı önlemek için sayıldığı; ses ölçümünde yalnızca "Oyuma ekle" denirse kategori ve saatin kaydedildiği. Silme: en geç 31 Ocak 2027 (elle, hazır betikle; mekânların son değerleri kalır). KARARLAR.md'de ayrı bölüm, "Sena'nın onayına sunulacak".

**Çelişki:** "şu an buradayım" oyu + mekân + saat + kalıcı kimlik, birinin gün içindeki yerlerinin izidir. Gizlilik sayfası ve `schema.md` "konum geçmişi tutulmaz" diyor (soru 5).

## 8. Onayını bekleyen kararlar

1. **Gürültü ve ekip ölçümü.** `eslesme.js` doğrulanmış dB'yi kategoriden üstün tutar; kullanıcı kategoriyi "Gürültülü" yapsa da mekân "Sessiz: Uygun" kalır. Bu, §2'deki "en fazla Bilgi eksik" kuralını bozar. **Öneri:** doğrulanmış ekip ölçümü olan mekânda yoğun saat gürültüsü düzenlemeye kapalı olsun, "Bu bilgi yanlış mı?" ve "Şu an nasıl?" kalsın.
2. **Hayır oyları.** Brief yalnızca "Tartışmalı" notu istiyor. Ama tek bir düzenleme "Doğrulandı"yı düşürürken iki kişinin "asansör çalışmıyordu" demesi düşürmüyor ve mekân "Uygun" kalıyor. **Öneri:** doğrulanmış değer 2 bağımsız "Hayır"da Doğrulanmadı'ya düşsün; tartışmalı değer için "Evet", "Hayır"dan fazla olsun. Hayır oyu yokken kural bugünküyle aynı.
3. **Serbest metin.** "Serbest metin yok" deniyor, ama "Hatalı bilgi bildir" serbest metin ve gizlilik taleplerinin tek kanalı. **Öneri:** yalnızca o kalsın (herkese açık değil), yeni hiçbir yerde metin olmasın.
4. **K-3 kararı.** Satırda düzenleme, "Bilgi ekle / düzelt" formunu gereksiz kılıyor. **Öneri:** form kalksın; "Bu bilgiyi biliyorum" ilgili satırın seçimini açsın; bekleyen bilgilerin katlı bölüme gömülmemesi kuralı sürsün.
5. **Anlık oyda kimlik.** **Öneri:** 24 saat sonra kimlik silinsin, kategori ve saat kalsın. §7'deki "her oy kimlikle saklanır" kuralına tek istisna; "Şimdi" zaten 2 saat sürüyor.
6. **Metin.** "Başka biri doğrularsa kesinleşecek" kuralla uyuşmuyor, iki kişi gerekiyor. **Öneri:** "Kaydedildi. Başka iki kişi doğrulayınca kesinleşir."
7. **Örnek veri.** Canlıya geçmeden önce 88 örnek değerin silinmesini onaylıyor musun? (Silme adımını sen çalıştırırsın.)

## 9. Sıra

1. Migration, geri alma, SQL senaryoları (yerel).
2. `ornek.js` ve `supabase.js`; "doğrulanmamış asla Uygun'a katkı vermez" testi.
3. Satırda düzenleme ve "Doğru mu?".
4. "Şu an nasıl?", ziyaret, etiketler.
5. Panel.
6. Gizlilik, betikler, görüntüler, üç oturumlu elle senaryo, belgeler, canlıya geçiş talimatı.
