import { COMMISSION_PER_GALON, GALON_PRICE } from "./money";

export type PaymentMethod = "Tunai" | "QRIS" | "Transfer";
export type DeliveryStatus = "belum" | "diantar";
export type PaidStatus = "belum" | "lunas";

export interface DeliveryLike {
  id: string;
  customerName: string;
  address: string;
  gallons: number;
  paymentMethod: PaymentMethod;
  delivered: DeliveryStatus;
  /** PIN + foto terverifikasi. Komisi HANYA cair kalau ini true. */
  verified: boolean;
  paid: PaidStatus;
  /** tunai yang benar-benar diterima pengantar (0 kalau QRIS/Transfer) */
  cashReceived: number;
  createdAt: string; // ISO
  closedDay?: string | null; // YYYY-MM-DD hari closing, kalau sudah di-closing
}

export function commissionFor(gallons: number): number {
  return Math.max(0, Math.floor(gallons)) * COMMISSION_PER_GALON;
}

/** Komisi yang sudah bisa dicairkan: hanya pengantaran terverifikasi. */
export function payableCommission(d: DeliveryLike): number {
  return d.verified && d.delivered === "diantar" ? commissionFor(d.gallons) : 0;
}

export interface ClosingSummary {
  date: string;
  totalDeliveries: number;
  verifiedDeliveries: number;
  totalGallons: number; // hanya galon yang terverifikasi diantar
  omzet: number; // totalGallons x harga galon
  commission: number; // totalGallons x Rp2.000
  cashReceived: number; // tunai dari pengantaran terverifikasi
  cashToDeposit: number; // tunai - komisi (yang harus disetor pengantar ke toko)
  unpaid: { name: string; gallons: number; amount: number }[];
  unpaidTotal: number;
}

/**
 * Hitung closing harian. Aturan: yang dihitung HANYA pengantaran
 * terverifikasi (delivered + PIN/foto cocok). Yang belum terverifikasi
 * tidak masuk omzet/komisi — masuk daftar "masih antre".
 */
export function computeClosing(date: string, deliveries: DeliveryLike[]): ClosingSummary {
  const verified = deliveries.filter((d) => d.verified && d.delivered === "diantar");
  const totalGallons = verified.reduce((s, d) => s + d.gallons, 0);
  const omzet = totalGallons * GALON_PRICE;
  const commission = totalGallons * COMMISSION_PER_GALON;
  const cashReceived = verified
    .filter((d) => d.paymentMethod === "Tunai")
    .reduce((s, d) => s + d.cashReceived, 0);
  const unpaid = verified
    .filter((d) => d.paid === "belum")
    .map((d) => ({ name: d.customerName, gallons: d.gallons, amount: d.gallons * GALON_PRICE }));
  return {
    date,
    totalDeliveries: deliveries.length,
    verifiedDeliveries: verified.length,
    totalGallons,
    omzet,
    commission,
    cashReceived,
    cashToDeposit: Math.max(0, cashReceived - commission),
    unpaid,
    unpaidTotal: unpaid.reduce((s, u) => s + u.amount, 0),
  };
}

/** Contoh closing dari mockup: 19 galon -> omzet Rp114.000, komisi Rp38.000. */
export function demoClosingCheck(): ClosingSummary {
  return computeClosing("2026-12-03", [
    { id: "d1", customerName: "Warung Bu Ani", address: "Jl. Bangka Raya", gallons: 8, paymentMethod: "Transfer", delivered: "diantar", verified: true, paid: "lunas", cashReceived: 0, createdAt: "2026-12-03T08:00:00+07:00" },
    { id: "d2", customerName: "Bu Siti", address: "Jl. Bangka Raya 12", gallons: 2, paymentMethod: "Tunai", delivered: "diantar", verified: true, paid: "lunas", cashReceived: 12000, createdAt: "2026-12-03T09:00:00+07:00" },
    { id: "d3", customerName: "Pak Haji Umar", address: "Jl. Mampang Prapatan", gallons: 4, paymentMethod: "Tunai", delivered: "diantar", verified: true, paid: "lunas", cashReceived: 24000, createdAt: "2026-12-03T10:00:00+07:00" },
    { id: "d4", customerName: "Bu Dewi", address: "Jl. Kapten Tendean", gallons: 2, paymentMethod: "Tunai", delivered: "diantar", verified: true, paid: "belum", cashReceived: 0, createdAt: "2026-12-03T11:00:00+07:00" },
    { id: "d5", customerName: "Pak Budi", address: "Kost Mampang", gallons: 3, paymentMethod: "QRIS", delivered: "diantar", verified: true, paid: "lunas", cashReceived: 0, createdAt: "2026-12-03T12:00:00+07:00" },
  ]);
}
