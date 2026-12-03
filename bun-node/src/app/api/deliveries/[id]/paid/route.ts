import { NextResponse } from "next/server";
import { getStore } from "@/lib/db/store";
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const d = getStore().deliveries.find((x) => x.id === id);
  if (!d) return NextResponse.json({ error: "Pengantaran tidak ditemukan." }, { status: 404 });
  if (!d.verified) return NextResponse.json({ error: "Belum bisa ditandai lunas: pengantaran belum terverifikasi." }, { status: 409 });
  d.paid = "lunas";
  if (d.paymentMethod === "Tunai" && typeof body.cashReceived === "number") d.cashReceived = body.cashReceived;
  return NextResponse.json({ delivery: { ...d, pin: undefined } });
}
