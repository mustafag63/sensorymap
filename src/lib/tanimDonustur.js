// Tanım tablosu satırı (snake_case, veritabanı) ↔ arayüz biçimi (kriterler.js ile aynı).
// supabase.js okurken/yazarken ve scripts/tanim-sql-olustur.mjs SQL üretirken kullanır.

const sayiYa = (x) => (x == null || x === '' ? null : Number(x))

export function kriterSatirdan(r) {
  const uygun = r.uygun_en_az != null || r.uygun_en_fazla != null ? {} : null
  if (r.uygun_en_az != null) uygun.enAz = Number(r.uygun_en_az)
  if (r.uygun_en_fazla != null) uygun.enFazla = Number(r.uygun_en_fazla)
  return {
    anahtar: r.anahtar,
    nesne: r.nesne,
    grup: r.grup,
    etiket: r.etiket,
    aciklama: r.aciklama ?? null,
    tip: r.tip,
    secenekler: r.tip === 'secim' ? (r.secenekler ?? []) : null,
    hazirSecenekler: r.hazir_secenekler ?? null,
    birim: r.birim ?? null,
    uygun,
    bagli: r.bagli_alan ? { alan: r.bagli_alan, degerler: r.bagli_degerler ?? [] } : null,
    olcum: !!r.olcum,
    yalnizEkip: !!r.yalniz_ekip,
    kartta: r.kartta !== false,
    temel: !!r.temel,
    duzenlenebilir: !!r.kullanici_duzenleyebilir,
    aktif: r.aktif !== false,
    sira: r.sira ?? 0,
  }
}

export function kriterSatira(k) {
  return {
    anahtar: k.anahtar,
    nesne: k.nesne,
    grup: k.grup,
    etiket: k.etiket,
    aciklama: k.aciklama || null,
    tip: k.tip,
    secenekler: k.tip === 'secim' ? (k.secenekler ?? []).map(({ deger, etiket }) => ({ deger, etiket })) : null,
    hazir_secenekler: k.tip !== 'secim' && k.hazirSecenekler?.length ? [...k.hazirSecenekler] : null,
    birim: k.birim || null,
    uygun_en_az: sayiYa(k.uygun?.enAz),
    uygun_en_fazla: sayiYa(k.uygun?.enFazla),
    bagli_alan: k.bagli?.alan ?? null,
    bagli_degerler: k.bagli ? [...k.bagli.degerler] : null,
    olcum: !!k.olcum,
    yalniz_ekip: !!k.yalnizEkip,
    kartta: k.kartta !== false,
    temel: !!k.temel,
    kullanici_duzenleyebilir: !!k.duzenlenebilir,
    aktif: k.aktif !== false,
    sira: k.sira ?? 0,
  }
}

export function filtreSatirdan(r) {
  return {
    anahtar: r.anahtar,
    etiket: r.etiket,
    aciklama: r.aciklama ?? null,
    seviye: r.seviye,
    kosullar: r.kosullar ?? [],
    olcum: r.olcum ? { alan: r.olcum.alan, enFazla: Number(r.olcum.en_fazla), kapsayici: !!r.olcum.kapsayici } : null,
    aktif: r.aktif !== false,
    sira: r.sira ?? 0,
  }
}

export function filtreSatira(f) {
  return {
    anahtar: f.anahtar,
    etiket: f.etiket,
    aciklama: f.aciklama || null,
    seviye: f.seviye,
    kosullar: f.kosullar.map((alt) => alt.map(({ alan, degerler }) => ({ alan, degerler: [...degerler] }))),
    olcum: f.olcum ? { alan: f.olcum.alan, en_fazla: f.olcum.enFazla, kapsayici: !!f.olcum.kapsayici } : null,
    aktif: f.aktif !== false,
    sira: f.sira ?? 0,
  }
}

// etiket_tanimlari ("Bir şey mi fark ettin?" etiketleri)
export function etiketSatirdan(r) {
  return {
    anahtar: r.anahtar,
    etiket: r.etiket,
    nesne: r.nesne,
    itiraz: r.bagli_alan ? { alan: r.bagli_alan, deger: r.itiraz_deger } : null,
    aktif: r.aktif !== false,
    sira: r.sira ?? 0,
  }
}

export function etiketSatira(e) {
  return {
    anahtar: e.anahtar,
    etiket: e.etiket.trim(),
    nesne: e.nesne,
    bagli_alan: e.itiraz?.alan ?? null,
    itiraz_deger: e.itiraz?.deger ?? null,
    aktif: e.aktif !== false,
    sira: e.sira ?? 0,
  }
}
