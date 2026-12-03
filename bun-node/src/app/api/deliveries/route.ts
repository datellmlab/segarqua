import { NextResponse } from "next/server";
import { getStore, type StoredDelivery } from "@/lib/db/store";
import { newClientUuid } from "@/lib/sync";

export async function GET() {
  // Jangan pernah bocorkan PIN pembeli: strip pin dari semua delivery di list publik.
  const deliveries = getStore().deliveries.map(({ pin, ...pub }) => pub);
  return NextResponse.json({ deliveries });
}
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body?.customerName || !body?.address || !Number.isInteger(body?.gallons) || body.gallons <= 0)
    return NextResponse.json({ error: "Nama pembeli, alamat, dan jumlah galon (>0) wajib diisi." }, { status: 400 });
  if (!["Tunai", "QRIS", "Transfer"].includes(body.paymentMethod))
    return NextResponse.json({ error: "Metode bayar harus Tunai / QRIS / Transfer." }, { status: 400 });
  if (!/^\d{4}$/.test(body.pin ?? ""))
    return NextResponse.json({ error: "PIN pembeli harus 4 digit (dibuat saat order, dikasih ke pembeli)." }, { status: 400 });
  const d: StoredDelivery = {
    id: body.clientUuid ?? newClientUuid(), customerName: body.customerName, address: body.address,
    gallons: body.gallons, paymentMethod: body.paymentMethod, delivered: "belum", verified: false,
    paid: "belum", cashReceived: 0, createdAt: new Date().toISOString(),
    pin: body.pin, photoRef: body.photoRef ?? null,
  };
  getStore().deliveries.unshift(d);
  const { pin, ...pub } = d;
  return NextResponse.json({ delivery: pub }, { status: 201 });
}
