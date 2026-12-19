// Her test dosyasından önce çalışır: canlı Supabase ayarı görünüyorsa testler hiç başlamaz, ağ istekleri hata verir.
if (import.meta.env.VITE_SUPABASE_URL || process.env.VITE_SUPABASE_URL) {
  throw new Error('Testler canlı veritabanı ayarıyla çalıştırılamaz (VITE_SUPABASE_URL tanımlı).')
}
const yasak = () => {
  throw new Error('Testlerde ağ kullanılamaz.')
}
globalThis.fetch = async () => yasak()
globalThis.WebSocket = class {
  constructor() {
    yasak()
  }
}
