// Sade çizgi ikonları (satır içi SVG, renk metinden gelir): tek kalınlık (1,75), iki boy (20 / 24 px). Emoji yok.
// Her zaman metinle birlikte
// kullanılır; bu yüzden ekran okuyucudan gizlidir.
const YOLLAR = {
  kapi: (
    <>
      <path d="M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17M3 21h18" />
      <circle cx="14.5" cy="12" r="1" />
    </>
  ),
  rampa: <path d="M3 19h18V8zM3 19l18-11" />,
  asansor: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <path d="m9 10 3-3 3 3M9 14l3 3 3-3" />
    </>
  ),
  ses: (
    <>
      <path d="M4 9v6h4l5 4V5L8 9z" />
      <path d="M17 9a4 4 0 0 1 0 6" />
    </>
  ),
  gunes: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </>
  ),
  lamba: (
    <>
      <rect x="3" y="8" width="18" height="4" rx="2" />
      <path d="M7 12v3M17 12v3M4 20 20 4" />
    </>
  ),
  sandalye: <path d="M7 3v10h10M7 13v8M17 13v8M7 17h10" />,
  erisim: (
    <>
      <circle cx="12" cy="4.5" r="1.5" />
      <path d="M12 7v6h5l2 6M9 11.5a5 5 0 1 0 6.5 7" />
    </>
  ),
  duyu: <path d="M3 12h3l3-7 4 14 3-7h5" />,
  nokta: <circle cx="12" cy="12" r="5" />,
  liste: <path d="M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1" />,
  buyutec: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4-4" />
    </>
  ),
  secim: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <path d="m8 12 3 3 5-6" />
    </>
  ),
  konum: (
    <>
      <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  bilgi: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6M12 7.5v.5" />
    </>
  ),
  harita: <path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14" />,
  // Güvenilirlik ikonları (K-1: ✓ kullanılmaz): mühür, kum saati, kısa çizgi.
  muhur: (
    <>
      <path d="M12 2.5 14.3 4l2.8-.2.9 2.6 2.3 1.6-.8 2.7.8 2.7-2.3 1.6-.9 2.6-2.8-.2L12 18.5 9.7 17l-2.8.2-.9-2.6-2.3-1.6.8-2.7-.8-2.7L6 6.4l.9-2.6 2.8.2z" />
      <circle cx="12" cy="10.5" r="2.5" />
    </>
  ),
  kumsaati: <path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9" />,
  cizgi: <path d="M6 12h12" />,
  uyari: <path d="M12 3 2 20h20zM12 10v5M12 17.5v.5" />,
  ok: <path d="m9 6 6 6-6 6" />,
  geri: <path d="M19 12H5M11 6l-6 6 6 6" />,
  kalem: <path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4" />,
  kapat: <path d="M6 6l12 12M18 6 6 18" />,
  onay: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  // "Ne yapacaksın?" seçenekleri
  kitap: <path d="M12 6c-2-1.5-5-2-9-2v14c4 0 7 .5 9 2 2-1.5 5-2 9-2V4c-4 0-7 .5-9 2zM12 6v14" />,
  yemek: <path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21v-7M17 14c-2 0-3-2-3-5.5S15.5 3 17 3z" />,
  fincan: <path d="M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 3v3M12 3v3" />,
  agirlik: <path d="M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12" />,
  kilit: (
    <>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </>
  ),
}

export default function Ikon({ ad, boyut = 20 }) {
  return (
    <svg
      className="ikon"
      data-ikon={ad}
      width={boyut}
      height={boyut}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {YOLLAR[ad] ?? YOLLAR.nokta}
    </svg>
  )
}
