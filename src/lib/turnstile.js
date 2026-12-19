// Cloudflare Turnstile (görünmez doğrulama). VITE_TURNSTILE_SITE_KEY boşsa KAPALIDIR: betik yüklenmez,
// token istenmez. Açma adımları: docs/topluluk-canliya-gecis.md. Supabase'te captcha açılınca token
// anonim oturumda ve ekip girişinde zorunlu olur; ikisi de bu dosyadan alır (kaynak/supabase.js).
const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY || ''
const BETIK = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
const SURE_SINIRI_MS = 20000

export const turnstileAcik = SITE_KEY !== ''

let betikSozu
function betikYukle() {
  betikSozu ??= new Promise((tamam, red) => {
    const s = document.createElement('script')
    s.src = BETIK
    s.async = true
    s.onload = () => tamam(window.turnstile)
    s.onerror = () => {
      betikSozu = undefined // bir sonraki denemede yeniden yüklensin
      s.remove()
      red(new Error('turnstile'))
    }
    document.head.append(s)
  })
  return betikSozu
}

/** @returns {Promise<string|undefined>} Kapalıysa undefined; açıksa tek kullanımlık token. */
export async function captchaToken() {
  if (!turnstileAcik) return undefined
  const turnstile = await betikYukle()
  const kutu = document.createElement('div')
  document.body.append(kutu)
  let id
  let zamanlayici
  try {
    return await new Promise((tamam, red) => {
      zamanlayici = setTimeout(() => red(new Error('turnstile')), SURE_SINIRI_MS)
      id = turnstile.render(kutu, { sitekey: SITE_KEY, callback: tamam, 'error-callback': () => red(new Error('turnstile')) })
    })
  } finally {
    clearTimeout(zamanlayici)
    if (id !== undefined) turnstile.remove(id)
    kutu.remove()
  }
}
