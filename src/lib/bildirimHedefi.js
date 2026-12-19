// "Bu bilgiyi biliyorum" (K-3): eksik bir ihtiyaç için seçimi açılacak satır (nesne ve kriter).
// Yalnızca doğru satırı bulur; ihtiyacın durumu yine eslesme.js'ten gelir.
import { girisleriSirala } from './girisSirasi.js'
import { duzenlenebilirMi } from './topluluk.js'

// Filtrenin koşullarındaki alanlardan kullanıcının düzenleyebildikleri, tanım sırasıyla ve tekrarsız.
// 'kat' mekân sütunudur; ekip ölçümü olan mekânda yoğun saat gürültüsü de kapalıdır.
function bildirilebilirAlanlar(filtre, nesne_id, dizin) {
  const alanlar = [...new Set(filtre.kosullar.flat().map((k) => k.alan))]
  return alanlar.filter((a) => duzenlenebilirMi(dizin.tanim.kriterBul(a), filtre.seviye, nesne_id, dizin))
}

const dogrulanmis = (a) => a?.durum === 'dogrulanmis'

/**
 * @returns {{ nesne_turu: 'mekan'|'giris', nesne_id: number, alan: string } | null}
 * Mekân filtresinde mekânın, giriş filtresinde binanın girişlerinin (önerilen sırayla) ilk doğrulanmamış
 * alanı; hepsi doğrulanmışsa ilk alan. Bildirilebilir alan ya da giriş yoksa null.
 */
export function eksikBilgiHedefi(filtre, mekan, dizin) {
  const alanlar = bildirilebilirAlanlar(filtre, mekan.id, dizin)
  if (alanlar.length === 0) return null
  if (filtre.seviye === 'mekan') {
    const alan = alanlar.find((a) => !dogrulanmis(dizin.alan('mekan', mekan.id, a))) ?? alanlar[0]
    return { nesne_turu: 'mekan', nesne_id: mekan.id, alan }
  }
  const girisler = girisleriSirala(dizin.girisleri(mekan.bina_id), dizin).map((x) => x.giris)
  if (girisler.length === 0) return null
  for (const g of girisler) {
    const alan = alanlar.find((a) => !dogrulanmis(dizin.alan('giris', g.id, a)))
    if (alan) return { nesne_turu: 'giris', nesne_id: g.id, alan }
  }
  return { nesne_turu: 'giris', nesne_id: girisler[0].id, alan: alanlar[0] }
}
