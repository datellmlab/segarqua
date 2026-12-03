import { NextResponse } from "next/server";
import { getStore, type StoredOrder } from "@/lib/db/store";
import { validateOrderItems } from "@/lib/validation";
import { deliveryFeeFor } from "@/lib/money";
import { whatsappUrlForOrder } from "@/lib/whatsapp";
import { STORE } from "@/lib/seed-data";
import { newClientUuid } from "@/lib/sync";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body?.customerName || !body?.address || !Array.isArray(body?.items))
    return NextResponse.json({ error: "Nama, alamat, dan items wajib diisi." }, { status: 400 });
  const store = getStore();
  const catalog = store.products.map((p) => ({ slug: p.slug, name: p.name, price: p.price, stock: p.stock }));
  const v = validateOrderItems(catalog, body.items);
  if (!v.ok) return NextResponse.json({ error: v.error }, { status: v.status });
  const deliveryFee = deliveryFeeFor(v.subtotal);
  const total = v.subtotal + deliveryFee;
  const whatsappUrl = whatsappUrlForOrder(process.env.WHATSAPP_NUMBER ?? STORE.whatsappNumber, {
    customerName: body.customerName, address: body.address, phone: body.phone,
    items: v.lines.map((l) => ({ name: l.product.name, qty: l.qty, price: l.product.price })),
    deliveryFee, notes: body.notes,
  });
  // Kurangi stok (di Postgres ini harus dalam transaksi — lihat README).
  for (const l of v.lines) {
    const p = store.products.find((x) => x.slug === l.product.slug);
    if (p) p.stock -= l.qty;
  }
  const order: StoredOrder = {
    id: newClientUuid(), code: `SQ-${String(store.orders.length + 1).padStart(4, "0")}`,
    clientUuid: body.clientUuid ?? newClientUuid(), customerName: body.customerName, address: body.address,
    paymentMethod: body.paymentMethod ?? "Tunai",
    items: v.lines.map((l) => ({ slug: l.product.slug, name: l.product.name, qty: l.qty, price: l.product.price, subtotal: l.subtotal })),
    subtotal: v.subtotal, deliveryFee, total, status: "pending", whatsappUrl, createdAt: new Date().toISOString(),
  };
  store.orders.push(order);
  return NextResponse.json({ order }, { status: 201 });
}
export async function GET() {
  return NextResponse.json({ orders: getStore().orders });
}
