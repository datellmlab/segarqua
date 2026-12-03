import { NextResponse } from "next/server";
import { getStore } from "@/lib/db/store";
import { verifyBuyerPin } from "@/lib/validation";
import { commissionFor } from "@/lib/commission";

/** Verifikasi: PIN 4 digit pembeli + foto bukti wajib ada. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const d = getStore().deliveries.find((x) => x.id === id);
  if (!d) return NextResponse.json({ error: "Pengantaran tidak ditemukan." }, { status: 404 });
  if (d.verified) return NextResponse.json({ error: "Sudah terverifikasi sebelumnya." }, { status: 409 });
  if (!body.photoRef && !d.photoRef)
    return NextResponse.json({ error: "Foto bukti pengantaran wajib diunggah dulu." }, { status: 400 });
  if (!verifyBuyerPin(d.pin, String(body.pin ?? "")))
    return NextResponse.json({ error: "PIN salah. Minta PIN 4 digit ke pembeli." }, { status: 403 });
  d.verified = true; d.delivered = "diantar"; d.photoRef = body.photoRef ?? d.photoRef;
  return NextResponse.json({ delivery: { ...d, pin: undefined }, commission: commissionFor(d.gallons) });
}
