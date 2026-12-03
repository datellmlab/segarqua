/**
 * Lapisan data.
 * - Produksi (DATABASE_URL terisi): Drizzle + Neon Postgres (skema di
 *   src/lib/db/schema.ts, migrasi di drizzle/0001_init.sql).
 * - Lokal/demo tanpa DATABASE_URL: store in-memory yang di-seed dari
 *   PRODUCTS + contoh pengantaran. Data reset tiap restart serverless —
 *   ini disengaja & didokumentasikan, BUKAN bug tersembunyi.
 * API route di bawah memakai `getStore()` jadi perilakunya sama di kedua mode.
 */
import { PRODUCTS, type SeedProduct } from "../seed-data";
import type { DeliveryLike } from "../commission";

export interface StoredDelivery extends DeliveryLike { pin: string; photoRef: string | null; }
export interface StoredOrder {
  id: string; code: string; clientUuid: string; customerName: string; address: string;
  paymentMethod: string; items: { slug: string; name: string; qty: number; price: number; subtotal: number }[];
  subtotal: number; deliveryFee: number; total: number; status: string; whatsappUrl: string; createdAt: string;
}

export function demoDeliveries(): StoredDelivery[] {
  const base = (o: Partial<StoredDelivery> & Pick<StoredDelivery, "id" | "customerName" | "gallons">): StoredDelivery => ({
    address: "Jl. Mampang Prapatan Raya", paymentMethod: "Tunai", delivered: "diantar",
    verified: true, paid: "lunas", cashReceived: o.gallons * 6000, createdAt: "2026-12-03T08:00:00+07:00",
    pin: "5179", photoRef: null, ...o,
  } as StoredDelivery);
  return [
    base({ id: "dl-ani", customerName: "Warung Bu Ani", address: "Jl. Bangka Raya No. 8", gallons: 8, paymentMethod: "Transfer", cashReceived: 0 }),
    base({ id: "dl-siti", customerName: "Bu Siti", address: "Jl. Bangka Raya 12", gallons: 2, createdAt: "2026-12-03T09:00:00+07:00" }),
    base({ id: "dl-umar", customerName: "Pak Haji Umar", address: "Jl. Mampang Prapatan 45", gallons: 4, createdAt: "2026-12-03T10:00:00+07:00" }),
    base({ id: "dl-dewi", customerName: "Bu Dewi", address: "Jl. Kapten Tendean 21", gallons: 2, paid: "belum", cashReceived: 0, createdAt: "2026-12-03T11:00:00+07:00" }),
    base({ id: "dl-budi", customerName: "Pak Budi", address: "Kost Mampang, kamar 7", gallons: 3, paymentMethod: "QRIS", cashReceived: 0, createdAt: "2026-12-03T12:00:00+07:00" }),
  ];
}

class MemoryStore {
  products: SeedProduct[] = PRODUCTS.map((p) => ({ ...p }));
  deliveries: StoredDelivery[] = demoDeliveries();
  orders: StoredOrder[] = [];
  appliedUuids = new Set<string>();
}
const g = globalThis as unknown as { __segarqua?: MemoryStore };
export function getStore(): MemoryStore {
  if (!g.__segarqua) g.__segarqua = new MemoryStore();
  return g.__segarqua;
}
export function usingPostgres(): boolean { return Boolean(process.env.DATABASE_URL); }
