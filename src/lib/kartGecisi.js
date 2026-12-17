// Mekân kartına uygulama içinden geçiş (geri tuşu davranışı):
//  - Listeden / haritadan / aramadan açılan kart yeni bir geçmiş kaydıdır; state.listeden ile işaretlenir.
//  - Kart açıkken başka bir mekâna geçiş geçmişte kartın yerini alır (geri tuşu listeye döner).
// Kart kapanırken (MekanKarti) listeden açıldıysa ve ihtiyaç/arama değişmediyse bir adım geri gidilir;
// değilse liste geçmişte kartın yerine konur. Böylece "Kapat"tan sonra geri tuşu kartı yeniden açmaz.

/** @returns {{ to: string, replace: boolean, state: { listeden: boolean, search: string } }} */
export function kartGecisi(id, location) {
  const kartta = location.pathname.startsWith('/mekan/')
  return {
    to: `/mekan/${id}${location.search}`,
    replace: kartta,
    state: { listeden: kartta ? !!location.state?.listeden : true, search: location.search },
  }
}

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
