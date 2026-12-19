import { METIN } from '../sabitler.js'

const M = METIN.ihtiyac

function sonuclaraGec(e) {
  e.preventDefault()
  const hedef = document.getElementById('sonuclar')
  hedef?.focus({ preventScroll: true })
  hedef?.scrollIntoView({ block: 'start' })
}

// "3 ihtiyaç seçili · 15 mekân" ve "Temizle". Mobilde ekranın altında, masaüstünde listenin üstünde
// yapışkan; kısa ekranda ve büyük yazıda sayfa akışında kalır (bul.css). İhtiyaç seçilince görünür.
export default function SecimCubugu({ secili, mekanSayisi, temizle }) {
  if (secili === 0) return null
  return (
    <div className="secim-cubugu">
      <div className="secim-cubugu-ic">
        <a href="#sonuclar" onClick={sonuclaraGec}>
          {M.secimOzeti(secili, mekanSayisi)}
          <span className="visually-hidden">, {M.sonuclaraGec}</span>
        </a>
        <button type="button" className="dugme dugme-ikincil" onClick={temizle}>
          {M.temizle}
        </button>
      </div>
    </div>
  )
}
