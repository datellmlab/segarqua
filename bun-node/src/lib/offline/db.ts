import Dexie, { type Table } from "dexie";
import type { DeliveryLike } from "../commission";
import type { OutboxOp } from "../sync";
import type { SeedProduct } from "../seed-data";

export interface LocalOrder {
  clientUuid: string; customerName: string; address: string;
  items: { slug: string; name: string; qty: number; price: number }[];
  subtotal: number; deliveryFee: number; total: number;
  whatsappUrl: string; createdAt: string; synced: boolean;
}

/** IndexedDB lokal (Dexie). Hanya dipakai di browser — jangan import di server. */
class SegarQuaDB extends Dexie {
  products!: Table<SeedProduct, string>;
  deliveries!: Table<DeliveryLike & { pin: string; photoRef: string | null }, string>;
  orders!: Table<LocalOrder, string>;
  outbox!: Table<OutboxOp & { id?: number }, number>;
  constructor() {
    super("segarqua");
    this.version(1).stores({
      products: "slug",
      deliveries: "id, createdAt",
      orders: "clientUuid, createdAt",
      outbox: "++id, clientUuid, createdAt",
    });
  }
}
export const localDb = new SegarQuaDB();
