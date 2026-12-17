// Mekân kartına uygulama içinden geçiş (geri tuşu davranışı):
//  - Listeden / haritadan / aramadan açılan kart yeni bir geçmiş kaydıdır; state.listeden ile işaretlenir.
//  - Kart açıkken başka bir mekâna geçiş geçmişte kartın yerini alır (geri tuşu listeye döner).
// Kart kapanırken (MekanKarti) listeden açıldıysa ve ihtiyaç/arama değişmediyse bir adım geri gidilir;
// değilse liste geçmişte kartın yerine konur. Böylece "Kapat"tan sonra geri tuşu kartı yeniden açmaz.

// Aynı kural bina paneli (/bina/:id) için de geçerlidir: bir panel açıkken diğerine geçiş yer değiştirir.
const panelde = (pathname) => pathname.startsWith('/mekan/') || pathname.startsWith('/bina/')

/** @returns {{ to: string, replace: boolean, state: { listeden: boolean, search: string } }} */
function panelGecisi(yol, location) {
  const acik = panelde(location.pathname)
  return {
    to: `${yol}${location.search}`,
    replace: acik,
    state: { listeden: acik ? !!location.state?.listeden : true, search: location.search },
  }
}

export const kartGecisi = (id, location) => panelGecisi(`/mekan/${id}`, location)

/** Bina paneli (K-4): önerilen giriş ve diğer girişler bina düzeyinde. */
export const binaGecisi = (id, location) => panelGecisi(`/bina/${id}`, location)

/** Kart kapanınca bir adım geri gidilebilir mi? */
export function geriGidilebilir(location) {
  return !!location.state?.listeden && location.state.search === location.search
}

/**
 * Listedeki "Bu bilgiyi biliyorum": kartı, bildirim formu o ihtiyacın eksik bilgisiyle açık olarak açar
 * (?bildir=<filtre>). Geri tuşu davranışı kartGecisi ile aynıdır.
 */
export function biliyorumGecisi(id, filtreAnahtari, location) {
  const g = kartGecisi(id, location)
  const p = new URLSearchParams(location.search)
  p.set('bildir', filtreAnahtari)
  const search = `?${p.toString().replaceAll('%2C', ',')}`
  return { ...g, to: `/mekan/${id}${search}`, state: { ...g.state, search } }
}
