import type { SeedProduct } from "./seed-data";
export interface Recommendation { kind: "restock" | "promo" | "bundle" | "loyalty"; title: string; detail: string; }
export function buildRecommendations(products: SeedProduct[], sold: Record<string, number>, repeatCustomers: string[]): Recommendation[] {
  const out: Recommendation[] = [];
  for (const p of products) {
    const s = sold[p.slug] ?? 0;
    if (p.stock <= 5 && s >= 5) out.push({ kind: "restock", title: `Restock ${p.name}`, detail: `Stok tinggal ${p.stock}, sudah terjual ${s}. Pesan ke depot sebelum kehabisan.` });
    if (p.stock >= 30 && s < 5) out.push({ kind: "promo", title: `Promo ${p.name}`, detail: `Stok menumpuk ${p.stock} tapi baru terjual ${s}. Buat paket hemat / diskon.` });
  }
  const galon = products.find((p) => p.slug === "galon-isi-ulang-19l");
  const geprek = products.find((p) => p.slug === "nasi-ayam-geprek");
  if (galon && geprek) out.push({ kind: "bundle", title: "Bundle Galon + Geprek", detail: `Jual ${galon.name} + ${geprek.name} seharga Rp17.000 (hemat Rp2.000) untuk pelanggan makan siang.` });
  if (repeatCustomers.length) out.push({ kind: "loyalty", title: "Ingatkan pelanggan langganan", detail: `${repeatCustomers.join(", ")} sudah pesan lebih dari 1x — kirim pengingat isi ulang via WA.` });
  return out;
}
