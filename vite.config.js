import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Testler canlı veritabanına ASLA bağlanmaz: .env okunmaz (örnek veri kullanılır), ağ kapalıdır (src/test/agYok.js).
  envDir: process.env.VITEST ? 'src/test' : undefined,
  test: { setupFiles: ['src/test/agYok.js'] },
})
