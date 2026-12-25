import { useEffect, useRef, useState } from 'react'
import { METIN, tamTarih } from '../../sabitler.js'
import { KALIBRASYON_FARKI_DB, OLCUM_SURESI_MS, frekansAgirligi, kayitliIleKarsilastir, olcumKategorisi, yaklasikDb } from '../../lib/sesOlcumu.js'
import DurumRozeti from '../DurumRozeti.jsx'

// "Ortam sesini ölç" bölümü: Ali Buğrahan'ın ses modülünden (repo kökü, ali-buton.jsx) uyarlandı.
// Bölüm, karttaki "Ortam sesini ölç" düğmesine basılınca açılır; açıklama izin istenmeden önce
// görünür, mikrofon ancak "Ölçümü başlat" ile açılır.
// - Ses kaydedilmez ve hiçbir yere gönderilmez. Sonuç yalnızca bu sayfada görünür; kullanıcı ayrıca
//   "Oyuma ekle" derse yalnızca kategori ("Şu an nasıl?" oyu olarak) kaydedilir.
// - Sonuç yalnızca kategori (Sessiz / Orta / Gürültülü) ve 47–53 için "sınıra yakın" notu; sayı yok.
// - Mikrofon akışı ölçüm bitince, iptalde, hata/izin reddinde, sekme gizlenince, sayfadan
//   çıkınca ve kart kapanınca kapatılır.
const S = METIN.kart.ses
const saatSaniye = (iso) => new Date(iso).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })

// Enerji toplayan ses işlemcisi (AudioWorklet); desteklenmezse AnalyserNode kullanılır.
const ISLEMCI = `
class SensoryMapEnerji extends AudioWorkletProcessor {
  constructor() { super(); this.enerji = 0; this.ornek = 0; this.parca = Math.max(128, Math.round(sampleRate * 0.125)) }
  process(girisler) {
    const kanal = girisler[0] && girisler[0][0]
    if (kanal) {
      for (let i = 0; i < kanal.length; i++) this.enerji += kanal[i] * kanal[i]
      this.ornek += kanal.length
      if (this.ornek >= this.parca) { this.port.postMessage({ enerji: this.enerji, ornek: this.ornek }); this.enerji = 0; this.ornek = 0 }
    }
    return true
  }
}
registerProcessor('sensorymap-enerji', SensoryMapEnerji)
`

const AudioBaglami = () => (typeof window === 'undefined' ? null : window.AudioContext || window.webkitAudioContext)

function kaynaklariKapat(k) {
  k.aktif = false
  if (k.zamanlayici) clearInterval(k.zamanlayici)
  if (k.dugum) {
    k.dugum.port.onmessage = null
    try {
      k.dugum.disconnect()
    } catch {
      // düğüm zaten ayrılmış
    }
  }
  k.akis?.getTracks().forEach((t) => t.stop())
  if (k.baglam && k.baglam.state !== 'closed') k.baglam.close().catch(() => {})
  k.akis = null
  k.baglam = null
  k.dugum = null
  k.zamanlayici = null
}

async function workletBagla(baglam, cikis, k, parca) {
  if (!baglam.audioWorklet || typeof URL.createObjectURL !== 'function') return false
  try {
    const adres = URL.createObjectURL(new Blob([ISLEMCI], { type: 'application/javascript' }))
    await baglam.audioWorklet.addModule(adres)
    URL.revokeObjectURL(adres)
    const dugum = new AudioWorkletNode(baglam, 'sensorymap-enerji')
    const sessiz = baglam.createGain()
    sessiz.gain.value = 0
    cikis.connect(dugum)
    dugum.connect(sessiz)
    sessiz.connect(baglam.destination)
    dugum.port.onmessage = (e) => parca(e.data.enerji, e.data.ornek)
    k.dugum = dugum
    return true
  } catch {
    return false
  }
}

function analyserBagla(baglam, cikis, k, parca) {
  const analyser = baglam.createAnalyser()
  analyser.fftSize = 2048
  cikis.connect(analyser)
  const tampon = new Float32Array(analyser.fftSize)
  k.zamanlayici = setInterval(() => {
    analyser.getFloatTimeDomainData(tampon)
    let enerji = 0
    for (let i = 0; i < tampon.length; i++) enerji += tampon[i] * tampon[i]
    parca(enerji, tampon.length)
  }, 32)
}

// kayitli: karttaki yoğun saat gürültüsü ({ deger, durum } | null). Ölçüm sonucu bununla yan yana
// gösterilir; ikisi de yalnızca kategoridir (dB yok).
// oyaEkle(kategori): ölçülen kategoriyi anlık oya ekler (katkı kapalıysa null).
export default function SesOlcumu({ kayitli = null, oyaEkle = null }) {
  const [eklendi, setEklendi] = useState(false)
  const [durum, setDurum] = useState('bos') // bos | olcuyor | bitti | hata
  const [saniye, setSaniye] = useState(0)
  const [sonuc, setSonuc] = useState(null)
  const [mesaj, setMesaj] = useState('')
  const kaynak = useRef({ akis: null, baglam: null, dugum: null, zamanlayici: null, aktif: false, oturum: 0, enerji: 0, ornek: 0 })

  // Sekme gizlenir ya da sayfadan çıkılırsa ölçüm durur; kart kapanınca (unmount) mikrofon kapanır.
  useEffect(() => {
    const k = kaynak.current
    const durdur = () => {
      if (!k.aktif) return
      k.oturum += 1
      kaynaklariKapat(k)
      setDurum('hata')
      setMesaj(S.durduruldu)
    }
    const gorunurluk = () => document.visibilityState === 'hidden' && durdur()
    window.addEventListener('pagehide', durdur)
    document.addEventListener('visibilitychange', gorunurluk)
    return () => {
      window.removeEventListener('pagehide', durdur)
      document.removeEventListener('visibilitychange', gorunurluk)
      k.oturum += 1
      kaynaklariKapat(k)
    }
  }, [])

  async function baslat() {
    if (durum === 'olcuyor') return
    setSonuc(null)
    setEklendi(false)
    const Baglam = AudioBaglami()
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia || !Baglam) {
      setDurum('hata')
      setMesaj(window.isSecureContext ? S.desteklenmiyor : S.https)
      return
    }
    const k = kaynak.current
    const oturum = ++k.oturum
    const gecerli = () => k.aktif && k.oturum === oturum
    k.aktif = true
    k.enerji = 0
    k.ornek = 0
    setDurum('olcuyor')
    setSaniye(0)
    setMesaj(S.basladi)

    try {
      let akis
      try {
        akis = await navigator.mediaDevices.getUserMedia({
          audio: { autoGainControl: false, noiseSuppression: false, echoCancellation: false },
          video: false,
        })
      } catch (e) {
        if (e?.name !== 'OverconstrainedError' && e?.name !== 'TypeError') throw e
        akis = await navigator.mediaDevices.getUserMedia({ audio: true, video: false })
      }
      if (!gecerli()) {
        akis.getTracks().forEach((t) => t.stop())
        return
      }
      k.akis = akis
      const baglam = new Baglam()
      k.baglam = baglam
      if (baglam.state === 'suspended') await baglam.resume()
      if (!gecerli()) return

      let cikis = baglam.createMediaStreamSource(akis)
      if (typeof baglam.createIIRFilter === 'function') {
        const { filtreler, kazanc } = frekansAgirligi(baglam.sampleRate)
        for (const f of filtreler) {
          const d = baglam.createIIRFilter(f.b, f.a)
          cikis.connect(d)
          cikis = d
        }
        const g = baglam.createGain()
        g.gain.value = kazanc
        cikis.connect(g)
        cikis = g
      }

      const baslangic = performance.now()
      const parca = (enerji, ornek) => {
        if (!gecerli()) return
        k.enerji += enerji
        k.ornek += ornek
        const gecen = performance.now() - baslangic
        setSaniye(Math.min(OLCUM_SURESI_MS / 1000, Math.floor(gecen / 1000)))
        if (gecen < OLCUM_SURESI_MS) return
        const s = olcumKategorisi(yaklasikDb(k.enerji, k.ornek, KALIBRASYON_FARKI_DB))
        kaynaklariKapat(k)
        // Ölçümün tam zamanı ve süresi sonuçla birlikte gösterilir.
        setSonuc({ ...s, baslangic: new Date(Date.now() - gecen).toISOString(), bitis: new Date().toISOString(), sure: Math.round(gecen / 1000) })
        setDurum('bitti')
        setMesaj('')
      }
      if (!(await workletBagla(baglam, cikis, k, parca)) && gecerli()) analyserBagla(baglam, cikis, k, parca)
    } catch (e) {
      if (k.oturum !== oturum) return
      kaynaklariKapat(k)
      setDurum('hata')
      setMesaj(e?.name === 'NotAllowedError' || e?.name === 'SecurityError' ? S.izinYok : S.cihazYok)
    }
  }

  function iptal() {
    const k = kaynak.current
    k.oturum += 1
    kaynaklariKapat(k)
    setDurum('bos')
    setMesaj(S.iptalEdildi)
  }

  const olcuyor = durum === 'olcuyor'
  return (
    <section className="ses-olcumu" aria-labelledby="ses-baslik">
      <h3 id="ses-baslik">{S.baslik}</h3>
      <p id="ses-gizlilik" className="ses-gizlilik">
        {S.gizlilik}
      </p>
      <p className="ipucu">{S.yaklasik}</p>
      <p className="ses-kayitli">
        <span className="olgu-etiket">{S.kayitli}:</span>{' '}
        {kayitli ? (
          <>
            {S.kategoriler[kayitli.deger] ?? kayitli.deger} <DurumRozeti durum={kayitli.durum} />
          </>
        ) : (
          S.kayitYok
        )}
      </p>
      <div className="dugme-grubu">
        <button
          type="button"
          className="dugme dugme-ikincil"
          aria-describedby="ses-gizlilik"
          aria-disabled={olcuyor}
          onClick={baslat}
        >
          {olcuyor ? S.olcuyor : S.baslat}
        </button>
        {olcuyor && (
          <button type="button" className="dugme dugme-ikincil" onClick={iptal}>
            {S.iptal}
          </button>
        )}
      </div>
      {olcuyor && (
        <p className="ses-ilerleme">
          <progress max={OLCUM_SURESI_MS / 1000} value={saniye} aria-label={S.ilerlemeEtiketi} /> {S.ilerleme(saniye)}
        </p>
      )}
      <div className="ses-sonucu" role="status">
        {mesaj && <p>{mesaj}</p>}
        {durum === 'bitti' && sonuc && (
          <>
            <p>
              <strong>
                {S.sonuc}: {S.kategoriler[sonuc.kategori]}
              </strong>
            </p>
            <p className="ipucu ses-zamani">{S.olcumZamani(tamTarih(sonuc.baslangic), saatSaniye(sonuc.bitis), sonuc.sure)}</p>
            {sonuc.sinirYakin && <p>{S.sinirYakin}</p>}
            {kayitli && <p>{S.karsilastirma[kayitliIleKarsilastir(sonuc.kategori, kayitli)]}</p>}
            <p className="ipucu">{S.kaydedilmedi}</p>
          </>
        )}
      </div>
      {durum === 'bitti' && sonuc && oyaEkle && !eklendi && (
        <div className="oya-ekle">
          <p className="ipucu">{S.oyaEkleAciklama(S.kategoriler[sonuc.kategori])}</p>
          <button type="button" className="dugme dugme-ikincil" onClick={async () => setEklendi((await oyaEkle(sonuc.kategori)) !== null)}>
            {S.oyaEkle}
          </button>
        </div>
      )}
    </section>
  )
}
