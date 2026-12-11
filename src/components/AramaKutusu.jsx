import { METIN } from '../sabitler.js'
import Ikon from './Ikon.jsx'

const A = METIN.arama

/**
 * "Nereye gideceksin?": mekân, bina ve giriş adında arar (src/lib/arama.js).
 * deger: kutudaki metin; sayi: aramayla bulunan mekân sayısı (sorgu boşsa null).
 * Sonuç sayısı canlı bölgede duyurulur; sonuç yoksa not ve "Aramayı temizle".
 */
export default function AramaKutusu({ deger, degistir, temizle, sayi }) {
  const aramaVar = deger.trim() !== ''
  return (
    <div className="arama-kutusu">
      <label htmlFor="arama-kutusu">{A.etiket}</label>
      <div className="arama-alani">
        <Ikon ad="buyutec" />
        <input
          id="arama-kutusu"
          type="search"
          value={deger}
          placeholder={A.ornek}
          autoComplete="off"
          aria-describedby="arama-sonucu"
          onChange={(e) => degistir(e.target.value)}
        />
      </div>
      <div id="arama-sonucu" className="arama-sonucu" role="status">
        {aramaVar && sayi > 0 && <p>{A.bulundu(sayi)}</p>}
        {aramaVar && sayi === 0 && <p>{A.bulunamadi}</p>}
      </div>
      {aramaVar && sayi === 0 && (
        <button type="button" className="dugme dugme-ikincil dugme-kucuk" onClick={temizle}>
          {A.temizle}
        </button>
      )}
    </div>
  )
}
