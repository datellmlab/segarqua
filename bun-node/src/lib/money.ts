/** Semua uang disimpan sebagai integer Rupiah (tanpa desimal). */
export function formatRupiah(n: number): string {
  return "Rp" + Math.round(n).toLocaleString("id-ID");
}
export const GALON_PRICE = 6000; // Rp6.000 / galon isi ulang 19L
export const COMMISSION_PER_GALON = 2000; // Rp2.000 / galon untuk pengantar
export const DELIVERY_FEE = 5000; // ongkir standar; gratis jika subtotal >= 50000
export const FREE_DELIVERY_MIN = 50000;
export function deliveryFeeFor(subtotal: number): number {
  return subtotal >= FREE_DELIVERY_MIN || subtotal === 0 ? 0 : DELIVERY_FEE;
}
