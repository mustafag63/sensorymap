/**
 * "Şu an nasıl?" cevabının doğrudan değiştirdiği kayıtlı bilgi (migration 20261225120000, anlik_oy_ver).
 * gürültü → yoğun saat gürültüsü (aynı değer); kalabalık → oturma yoğunluğu.
 */
export const ANLIK_ALANLARI = {
  gurultu: { alan: 'gurultu_yogun', degerler: { sessiz: 'sessiz', orta: 'orta', gurultulu: 'gurultulu' } },
  kalabalik: { alan: 'oturma', degerler: { az: 'seyrek', orta: 'orta', cok: 'sik' } },
}
