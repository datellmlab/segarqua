export interface StockItem { slug: string; name: string; price: number; stock: number; }
export interface OrderRequestItem { slug: string; qty: number; }

/** Validasi stok seperti di Laravel Rust: qty harus > 0, produk ada, stok cukup. */
export function validateOrderItems(
  catalog: StockItem[],
  items: OrderRequestItem[],
): { ok: true; lines: { product: StockItem; qty: number; subtotal: number }[]; subtotal: number }
  | { ok: false; status: 400 | 422; error: string } {
  if (!items.length) return { ok: false, status: 400, error: "Keranjang masih kosong." };
  const lines: { product: StockItem; qty: number; subtotal: number }[] = [];
  for (const item of items) {
    if (!Number.isInteger(item.qty) || item.qty <= 0)
      return { ok: false, status: 400, error: `Jumlah ${item.slug} tidak valid.` };
    const product = catalog.find((p) => p.slug === item.slug);
    if (!product) return { ok: false, status: 422, error: `Produk ${item.slug} tidak ditemukan.` };
    if (item.qty > product.stock)
      return { ok: false, status: 422, error: `Stok ${product.name} hanya tersisa ${product.stock}.` };
    lines.push({ product, qty: item.qty, subtotal: product.price * item.qty });
  }
  return { ok: true, lines, subtotal: lines.reduce((s, l) => s + l.subtotal, 0) };
}

/** PIN pembeli 4 digit. Demo: Pak Haji Umar = 5179 (lihat mockup). */
export function verifyBuyerPin(expectedPin: string, inputPin: string): boolean {
  return /^\d{4}$/.test(inputPin) && inputPin === expectedPin;
}
