// Örnek modda topluluk düzenlemesi: migration 20261219120000_topluluk.sql ve 20261225120000_dogrulamasiz.sql
// ile aynı kurallar, bellekte.
// (SQL karşılığı olan işlev adları yorumlarda.) Testler: ornek.test.js ↔ supabase/tests/senaryolar.sql.
import { ETIKETLER } from '../../data/etiketler.js'
import { secenegi, secilebilirler } from '../aralik.js'
import { ANLIK_ALANLARI } from '../anlikAlanlari.js'

const DK = 60 * 1000
const SAAT = 60 * DK
const GUN = 24 * SAAT
const ANLIK_DEGERLER = { gurultu: ['sessiz', 'orta', 'gurultulu'], kalabalik: ['az', 'orta', 'cok'] }

export function toplulukKur({ db, yeniId, anonimKimlik, hata, tanim, nesneVar, alanBul }) {
  Object.assign(db, { duzenlemeler: [], oylar: [], oyGecmisi: [], anlikOylar: [], etiketKayitlari: [], guven: new Map() })
  db.etiketTanimlari = structuredClone(ETIKETLER)
  for (const a of db.alanlar) Object.assign(a, { surum: 1, onceki_deger: null, onceki_tarih: null })
  for (const a of db.alanlar) if (a.durum === 'teyitsiz') a.durum = 'dogrulanmis' // migration 20261225120000

  const simdi = () => new Date().toISOString()
  const yeni = (tarih, sure) => Date.parse(tarih) > Date.now() - sure
  const ayni = (a, b) => a.nesne_turu === b.nesne_turu && a.nesne_id === b.nesne_id && a.alan_adi === b.alan_adi
  const oylari = (a) => db.oylar.filter((o) => ayni(o, a) && o.surum === a.surum)
  const kayitlari = (a) => db.duzenlemeler.filter((d) => ayni(d, a))
  const sonKayit = (a) => kayitlari(a).at(-1) ?? null
  const sahibi = (a) => sonKayit(a)?.sahip ?? null

  const goruntu = (a) => ({
    deger: a?.deger ?? null, durum: a?.durum ?? 'veri_yok', kaynak: a?.kaynak ?? null, olcum_zamani: a?.olcum_zamani ?? null,
    olcum_cihazi: a?.olcum_cihazi ?? null, guncelleme: a?.guncelleme ?? null, onceki_deger: a?.onceki_deger ?? null,
    onceki_tarih: a?.onceki_tarih ?? null, surum: a?.surum ?? 0,
  })

  // alan_yaz()
  function yaz(yer, degisiklik, { islem, anonim = null, ekip = false, sahip = null, geriAlinan = null }) {
    let alan = alanBul(yer.nesne_turu, yer.nesne_id, yer.alan_adi)
    const eski = goruntu(alan)
    const eski_sahip = sahibi(yer)
    if (!alan) {
      alan = { id: yeniId('alanlar'), nesne_turu: yer.nesne_turu, nesne_id: yer.nesne_id, alan_adi: yer.alan_adi }
      db.alanlar.push(alan)
    }
    Object.assign(alan, degisiklik, { guncelleme: degisiklik.guncelleme ?? simdi() })
    if (alan.deger != null) alan.durum = 'dogrulanmis' // alan_kesin(): değeri olan satır daima kesin
    const kayit = {
      id: yeniId('duzenlemeler'), nesne_turu: yer.nesne_turu, nesne_id: yer.nesne_id, alan_adi: yer.alan_adi, islem, eski,
      yeni: goruntu(alan), anonim_id: anonim, ekip, sahip, eski_sahip, geri_alinan_id: geriAlinan, geri_alindi: null, tarih: simdi(),
    }
    db.duzenlemeler.push(kayit)
    return kayit
  }

  const guvenDegistir = (kim, fark) => kim && db.guven.set(kim, (db.guven.get(kim) ?? 0) + fark)

  // hiz_kontrol()
  function hizKontrol(ben, tur) {
    const sinirli = (db.guven.get(ben) ?? 0) <= -2
    const benim = (x) => x.anonim_id === ben && yeni(x.tarih, 10 * DK)
    const sayi =
      tur === 'duzenleme'
        ? db.duzenlemeler.filter((d) => d.islem === 'duzenle' && benim(d)).length
        : db.oyGecmisi.filter((o) => o.yeni != null && o.kaynak !== 'etiket' && benim(o)).length +
          db.etiketKayitlari.filter(benim).length +
          db.anlikOylar.filter(benim).length
    const sinir = tur === 'duzenleme' ? (sinirli ? 3 : 10) : sinirli ? 10 : 30
    if (sayi >= sinir) throw hata('cokHizli')
  }

  // oylari_degerlendir()
  function degerlendir(yer, yon, anonim) {
    const a = alanBul(yer.nesne_turu, yer.nesne_id, yer.alan_adi)
    if (!a || a.durum === 'veri_yok') return
    const oy = oylari(a)
    const e = oy.filter((o) => o.evet).length
    const h = oy.length - e
    const son = sonKayit(a)
    const oylaDogrulandi = kayitlari(a).some((d) => d.islem === 'dogrulandi' && d.yeni.surum === a.surum)
    if (a.durum === 'teyitsiz') {
      if (yon === 'evet' && e >= 2 && e > h) {
        yaz(a, { durum: 'dogrulanmis', kaynak: 'kullanici', onceki_deger: null, onceki_tarih: null }, { islem: 'dogrulandi', anonim, sahip: son?.sahip ?? null })
        if (son?.sahip && son.islem !== 'dustu') guvenDegistir(son.sahip, 1)
      } else if (son?.islem === 'dustu' && h < 2 && son.eski.durum === 'dogrulanmis' && !(e < 2 && oylaDogrulandi)) {
        yaz(a, son.eski, { islem: 'itiraz_kalkti', anonim, sahip: son.sahip })
      }
    } else if ((yon === 'hayir' && h >= 2) || (e < 2 && oylaDogrulandi)) {
      yaz(a, { durum: 'teyitsiz', guncelleme: a.guncelleme }, { islem: 'dustu', anonim, sahip: son?.sahip ?? null })
    }
  }

  // oy_yaz()
  function oyYaz(a, evet, kaynak, mekan_id, ben) {
    const mevcut = oylari(a).find((o) => o.anonim_id === ben)
    if (mevcut?.evet === evet) return
    const ortak = { nesne_turu: a.nesne_turu, nesne_id: a.nesne_id, alan_adi: a.alan_adi, surum: a.surum, kaynak, mekan_id, anonim_id: ben, tarih: simdi() }
    db.oyGecmisi.push({ id: yeniId('oyGecmisi'), ...ortak, eski: mevcut?.evet ?? null, yeni: evet })
    if (mevcut) Object.assign(mevcut, { evet, kaynak, mekan_id, tarih: ortak.tarih })
    else db.oylar.push({ id: yeniId('oylar'), ...ortak, evet })
    degerlendir(a, evet ? 'evet' : 'hayir', ben)
  }

  // oy_sil()
  function oySil(o) {
    db.oylar = db.oylar.filter((x) => x !== o)
    db.oyGecmisi.push({ ...o, id: yeniId('oyGecmisi'), eski: o.evet, yeni: null, tarih: simdi() })
    degerlendir(o, 'sil', null)
  }

  // duzenlemeyi_dondur()
  function dondur(d, islem, anonim, ekip) {
    const surum = (alanBul(d.nesne_turu, d.nesne_id, d.alan_adi)?.surum ?? 0) + 1
    yaz(d, { ...d.eski, surum }, { islem, anonim, ekip, sahip: d.eski_sahip, geriAlinan: d.id })
    if (d.islem === 'duzenle') for (const o of db.oylar) if (ayni(o, d) && o.surum === d.eski.surum) o.surum = surum
    d.geri_alindi = simdi()
  }

  // belirleyen_duzenleme()
  const belirleyen = (yer) => kayitlari(yer).findLast((d) => ['duzenle', 'ekip'].includes(d.islem) && !d.geri_alindi) ?? null
  const sonIslemMi = (d) => sonKayit(d) === d

  function anlikTemizle() {
    for (const o of db.anlikOylar) if (!yeni(o.tarih, GUN)) o.anonim_id = null
  }

  // Gerçek kimlik yerine panelde görünen kısa kod (SQL'de md5; burada basit karma yeter).
  function oturumKodu(kim) {
    let x = 5381
    for (const c of kim) x = (Math.imul(x, 33) ^ c.charCodeAt(0)) >>> 0
    return x.toString(16).padStart(8, '0')
  }

  // eski_bildirimleri_tasi()
  for (const a of db.alanlar) {
    const bekleyen = db.bildirimler.filter((b) => b.durum === 'bekliyor' && ayni(b, a)).sort((x, y) => y.tarih.localeCompare(x.tarih))
    const sahip = a.durum === 'teyitsiz' ? bekleyen.find((b) => b.deger === a.deger) : null
    if (sahip) {
      db.duzenlemeler.push({
        id: yeniId('duzenlemeler'), nesne_turu: a.nesne_turu, nesne_id: a.nesne_id, alan_adi: a.alan_adi, islem: 'duzenle', eski: goruntu(null),
        yeni: goruntu(a), anonim_id: sahip.anonim_id, ekip: false, sahip: sahip.anonim_id, eski_sahip: null, geri_alinan_id: null, geri_alindi: null, tarih: sahip.tarih,
      })
    }
    for (const b of bekleyen.filter((x) => a.deger != null && (x.deger === a.deger || a.durum === 'dogrulanmis'))) {
      for (const k of [b, ...db.teyitler.filter((t) => t.bildirim_id === b.id)]) {
        if (k.anonim_id === sahip?.anonim_id || oylari(a).some((o) => o.anonim_id === k.anonim_id)) continue
        db.oylar.push({
          id: yeniId('oylar'), nesne_turu: a.nesne_turu, nesne_id: a.nesne_id, alan_adi: a.alan_adi, surum: 1, evet: b.deger === a.deger,
          kaynak: 'eski', mekan_id: null, anonim_id: k.anonim_id, tarih: k.tarih,
        })
      }
    }
  }

  return {
    // topluluk_ozeti()
    ozet() {
      const ben = anonimKimlik()
      anlikTemizle()
      const alanlar = []
      for (const a of db.alanlar) {
        if (a.deger == null) continue
        const oy = oylari(a)
        const kendi = sahibi(a) === ben
        if (oy.length === 0 && !kendi) continue
        const evet = oy.filter((o) => o.evet).length
        alanlar.push({
          nesne_turu: a.nesne_turu, nesne_id: a.nesne_id, alan_adi: a.alan_adi, evet, hayir: oy.length - evet,
          benim: oy.find((o) => o.anonim_id === ben)?.evet ?? null, kendi,
        })
      }
      const grupla = (liste, anahtar) => Object.values(Object.groupBy(liste, anahtar))
      const kisi = (l) => new Set(l.map((x) => x.anonim_id)).size
      const etiketler = db.etiketKayitlari.filter((e) => !e.geri_alindi)
      return {
        alanlar,
        anlik: grupla(db.anlikOylar.filter((o) => o.gecerli && yeni(o.tarih, 2 * SAAT)), (o) => `${o.mekan_id}:${o.tur}:${o.deger}`).map((l) => ({
          mekan_id: l[0].mekan_id, tur: l[0].tur, deger: l[0].deger, kisi: l.length, son: l.map((o) => o.tarih).sort().at(-1), benim: l.some((o) => o.anonim_id === ben),
        })),
        etiketler: grupla(etiketler.filter((e) => yeni(e.tarih, 7 * GUN)), (e) => `${e.etiket}:${e.nesne_turu}:${e.nesne_id}`).map((l) => ({
          etiket: l[0].etiket, nesne_turu: l[0].nesne_turu, nesne_id: l[0].nesne_id, kisi: kisi(l), benim: l.some((e) => e.anonim_id === ben && yeni(e.tarih, GUN)),
        })),
        geri_bildirim: grupla([...db.oylar, ...etiketler].filter((x) => x.mekan_id != null && yeni(x.tarih, 30 * GUN)), (x) => x.mekan_id).map((l) => ({ mekan_id: l[0].mekan_id, kisi: kisi(l) })),
      }
    },

    // alan_duzenle()
    alanDuzenle({ nesne_turu, nesne_id, alan_adi, deger, surum }) {
      const ben = anonimKimlik()
      const t = tanim()
      if (!t.gecerliDeger(nesne_turu, alan_adi, deger)) throw hata('gecersizDeger')
      const k = t.kriterBul(alan_adi)
      if (!k.duzenlenebilir) throw hata('duzenlemeKapali')
      if (!secilebilirler(k).includes(deger)) throw hata('gecersizDeger') // sayı ve metin yazılamaz
      if (!nesneVar(nesne_turu, nesne_id)) throw hata('kayitYok')
      const yer = { nesne_turu, nesne_id, alan_adi }
      let a = alanBul(nesne_turu, nesne_id, alan_adi)
      if ((a?.surum ?? 0) !== (surum ?? 0)) throw hata('azOnceDegisti')
      if (alan_adi === 'mekan_turu' && a?.deger == null) {
        const m = db.mekanlar.find((x) => x.id === nesne_id)
        a = { ...a, deger: m.tur, durum: 'dogrulanmis', guncelleme: m.olusturma }
      }
      // Ekibin kesin sayısı seçilen aralığın içindeyse değer zaten aynıdır; sayı korunur.
      if (secenegi(k, a?.deger) === deger) return { degisti: false, surum: a.surum ?? 0 }
      hizKontrol(ben, 'duzenleme')
      const dogrulanmisti = a?.durum === 'dogrulanmis'
      const yeniSurum = (a?.surum ?? 0) + 1
      const kayit = yaz(
        yer,
        {
          deger, durum: 'dogrulanmis', kaynak: 'kullanici', olcum_zamani: alan_adi.startsWith('gurultu_') ? simdi() : null, olcum_cihazi: null,
          onceki_deger: dogrulanmisti ? a.deger : (a?.onceki_deger ?? null), onceki_tarih: dogrulanmisti ? a.guncelleme : (a?.onceki_tarih ?? null), surum: yeniSurum,
        },
        { islem: 'duzenle', anonim: ben, sahip: ben },
      )
      return { degisti: true, id: kayit.id, surum: yeniSurum }
    },

    // duzenleme_geri_al()
    duzenlemeGeriAl(id) {
      const ben = anonimKimlik()
      const d = db.duzenlemeler.find((x) => x.id === id && x.anonim_id === ben && x.islem === 'duzenle')
      if (!d || d.geri_alindi || !yeni(d.tarih, 30 * 1000) || !sonIslemMi(d) || db.oylar.some((o) => ayni(o, d) && o.surum === d.yeni.surum)) throw hata('geriAlinamaz')
      dondur(d, 'geri_al', ben, false)
    },

    // oy_ver()
    oyVer({ nesne_turu, nesne_id, alan_adi, surum, evet, kaynak = 'dogru_mu', mekan_id = null }) {
      const ben = anonimKimlik()
      const a = alanBul(nesne_turu, nesne_id, alan_adi)
      const k = tanim().kriterBul(alan_adi)
      if (!a || a.deger == null || !k) throw hata('kayitYok')
      if (k.yalnizEkip) throw hata('ekipOlctu')
      if (a.surum !== (surum ?? 0)) throw hata('azOnceDegisti')
      if (sahibi(a) === ben) throw hata('kendiBilgin')
      hizKontrol(ben, 'oy')
      oyYaz(a, evet, kaynak, db.mekanlar.some((m) => m.id === mekan_id) ? mekan_id : null, ben)
    },

    // anlik_oy_ver()
    anlikOyVer({ mekan_id, tur, deger, kaynak = 'elle' }) {
      const ben = anonimKimlik()
      anlikTemizle()
      if (!nesneVar('mekan', mekan_id)) throw hata('kayitYok')
      if (!ANLIK_DEGERLER[tur]?.includes(deger)) throw hata('gecersizDeger')
      hizKontrol(ben, 'oy')
      for (const o of db.anlikOylar) if (o.anonim_id === ben && o.mekan_id === mekan_id && o.tur === tur && yeni(o.tarih, 2 * SAAT)) o.gecerli = false
      db.anlikOylar.push({ id: yeniId('anlikOylar'), mekan_id, tur, deger, kaynak, anonim_id: ben, gecerli: true, tarih: simdi() })
      // Cevap kayıtlı bilgiyi de değiştirir.
      const { alan: alan_adi, degerler } = ANLIK_ALANLARI[tur]
      const yer = { nesne_turu: 'mekan', nesne_id: mekan_id, alan_adi }
      const a = alanBul('mekan', mekan_id, alan_adi)
      if (a?.deger !== degerler[deger]) {
        yaz(
          yer,
          {
            deger: degerler[deger], durum: 'dogrulanmis', kaynak: 'kullanici', olcum_zamani: tur === 'gurultu' ? simdi() : null, olcum_cihazi: null,
            onceki_deger: a?.deger ?? null, onceki_tarih: a?.guncelleme ?? null, surum: (a?.surum ?? 0) + 1,
          },
          { islem: 'duzenle', anonim: ben, sahip: ben },
        )
      }
    },

    // etiket_sec()
    etiketSec({ etiket, nesne_turu, nesne_id, mekan_id, secili }) {
      const ben = anonimKimlik()
      const t = db.etiketTanimlari.find((x) => x.anahtar === etiket && x.nesne === nesne_turu && x.aktif !== false)
      const mekan = db.mekanlar.find((m) => m.id === mekan_id)
      const yeriUygun = mekan && (nesne_turu === 'mekan' ? mekan.id === nesne_id : db.girisler.some((g) => g.id === nesne_id && g.bina_id === mekan.bina_id))
      if (!t || !yeriUygun) throw hata('kayitYok')
      if (secili) hizKontrol(ben, 'oy')
      const kayit = db.etiketKayitlari.find(
        (e) => e.etiket === etiket && e.nesne_turu === nesne_turu && e.nesne_id === nesne_id && e.anonim_id === ben && !e.geri_alindi && yeni(e.tarih, GUN),
      )
      const a = t.itiraz ? alanBul(nesne_turu, nesne_id, t.itiraz.alan) : null
      if (secili && !kayit) {
        db.etiketKayitlari.push({ id: yeniId('etiketKayitlari'), etiket, nesne_turu, nesne_id, mekan_id, anonim_id: ben, geri_alindi: null, tarih: simdi() })
        if (a && a.deger === t.itiraz.deger && sahibi(a) !== ben) oyYaz(a, false, 'etiket', mekan_id, ben)
      } else if (!secili && kayit) {
        kayit.geri_alindi = simdi()
        const oy = a && oylari(a).find((o) => o.anonim_id === ben && o.kaynak === 'etiket')
        if (oy) oySil(oy)
      }
    },

    // ---- Ekip ----

    /** Panelden yazma: alan_surum() + alan_gecmisi() trigger'larının karşılığı. */
    panelYaz(yer, degisiklik) {
      yaz(yer, { ...degisiklik, surum: (alanBul(yer.nesne_turu, yer.nesne_id, yer.alan_adi)?.surum ?? 0) + 1, onceki_deger: null, onceki_tarih: null }, { islem: 'ekip', ekip: true })
    },

    // topluluk_kaydi_listesi()
    kayitListesi({ nesne_turu = null, nesne_id = null, oturum = null, sinir = 100 } = {}) {
      const liste = [
        ...db.duzenlemeler.map((d) => ({
          tur: 'duzenleme', id: d.id, islem: d.islem, nesne_turu: d.nesne_turu, nesne_id: d.nesne_id, alan_adi: d.alan_adi, eski: d.eski, yeni: d.yeni,
          oturum: d.ekip || !d.anonim_id ? null : oturumKodu(d.anonim_id), tarih: d.tarih, geri_alindi: !!d.geri_alindi,
          geri_alinabilir: !d.geri_alindi && (['duzenle', 'ekip'].includes(d.islem) ? belirleyen(d) === d : ['dogrulandi', 'dustu'].includes(d.islem) && sonIslemMi(d)),
        })),
        ...db.oylar.map((o) => ({
          tur: 'oy', id: o.id, islem: o.evet ? 'evet' : 'hayir', nesne_turu: o.nesne_turu, nesne_id: o.nesne_id, alan_adi: o.alan_adi, eski: null,
          yeni: { kaynak: o.kaynak }, oturum: oturumKodu(o.anonim_id), tarih: o.tarih, geri_alindi: false, geri_alinabilir: true,
        })),
        ...db.etiketKayitlari.map((e) => ({
          tur: 'etiket', id: e.id, islem: 'etiket', nesne_turu: e.nesne_turu, nesne_id: e.nesne_id, alan_adi: null, eski: null, yeni: { etiket: e.etiket },
          oturum: oturumKodu(e.anonim_id), tarih: e.tarih, geri_alindi: !!e.geri_alindi, geri_alinabilir: !e.geri_alindi,
        })),
      ]
      return liste
        .filter((x) => (!nesne_turu || x.nesne_turu === nesne_turu) && (!nesne_id || x.nesne_id === nesne_id) && (!oturum || x.oturum === oturum))
        .sort((x, y) => Date.parse(y.tarih) - Date.parse(x.tarih) || y.id - x.id)
        .slice(0, sinir)
    },

    // topluluk_geri_al()
    geriAl(tur, id) {
      if (tur === 'duzenleme') {
        const d = db.duzenlemeler.find((x) => x.id === id)
        if (!d) throw hata('kayitYok')
        if (d.geri_alindi) throw hata('zatenGeriAlindi')
        if (['duzenle', 'ekip'].includes(d.islem)) {
          if (belirleyen(d) !== d) throw hata('sonradanDegisti')
        } else if (!['dogrulandi', 'dustu'].includes(d.islem) || !sonIslemMi(d)) throw hata('kayitGeriAlinamaz')
        dondur(d, 'ekip_geri_al', null, true)
        if (d.islem === 'duzenle') guvenDegistir(d.anonim_id, -2)
      } else if (tur === 'oy') {
        const o = db.oylar.find((x) => x.id === id)
        if (!o) throw hata('kayitYok')
        oySil(o)
      } else {
        const e = db.etiketKayitlari.find((x) => x.id === id && !x.geri_alindi)
        if (!e) throw hata('kayitYok')
        e.geri_alindi = simdi()
        const alan = db.etiketTanimlari.find((t) => t.anahtar === e.etiket)?.itiraz?.alan
        for (const o of db.oylar.filter((x) => x.nesne_turu === e.nesne_turu && x.nesne_id === e.nesne_id && x.alan_adi === alan && x.anonim_id === e.anonim_id && x.kaynak === 'etiket')) oySil(o)
      }
    },

    // oturumu_geri_al()
    oturumuGeriAl(kod) {
      const benim = (x) => x.anonim_id && oturumKodu(x.anonim_id) === kod
      const duzenlemeleri = db.duzenlemeler.filter((d) => benim(d) && d.islem === 'duzenle' && !d.geri_alindi)
      const sonuc = { duzenleme: 0, atlanan: 0, oy: 0, etiket: 0 }
      for (const yer of duzenlemeleri) {
        for (let d = belirleyen(yer); d?.islem === 'duzenle' && benim(d); d = belirleyen(yer)) {
          dondur(d, 'ekip_geri_al', null, true)
          guvenDegistir(d.anonim_id, -2)
          sonuc.duzenleme += 1
        }
      }
      sonuc.atlanan = duzenlemeleri.filter((d) => !d.geri_alindi).length
      for (const o of db.oylar.filter(benim)) {
        oySil(o)
        sonuc.oy += 1
      }
      for (const e of db.etiketKayitlari.filter((x) => benim(x) && !x.geri_alindi)) {
        e.geri_alindi = simdi()
        sonuc.etiket += 1
      }
      for (const o of db.anlikOylar.filter(benim)) o.gecerli = false
      return sonuc
    },

    /** nesne_temizle(): silinen giriş ya da mekânın topluluk kayıtları da gider. */
    temizle(bu) {
      for (const t of ['duzenlemeler', 'oylar', 'oyGecmisi', 'etiketKayitlari']) db[t] = db[t].filter((x) => !bu(x))
    },
  }
}
