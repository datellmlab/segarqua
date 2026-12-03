import { NextResponse } from "next/server";
import { getStore } from "@/lib/db/store";
import { adminGuard } from "@/lib/auth";
import { dedupeOutbox, type OutboxOp } from "@/lib/sync";

/**
 * POST /api/sync — replay satu op dari outbox.
 * Idempotency: clientUuid yang sudah ada di sync_log -> "duplicate".
 * Body: satu OutboxOp. (Batch multi-op: kirim satu-per-satu, sesuai urutan.)
 */
export async function POST(req: Request) {
  const guard = adminGuard(req); if (guard) return guard;
  const op = (await req.json().catch(() => null)) as OutboxOp | null;
  if (!op?.clientUuid || !op?.type) return NextResponse.json({ error: "clientUuid & type wajib." }, { status: 400 });
  const store = getStore();
  const { duplicates } = dedupeOutbox([op], store.appliedUuids);
  if (duplicates.length) return NextResponse.json({ result: "duplicate", clientUuid: op.clientUuid });
  // Terapkan op (mode memory; di Postgres: INSERT ... ON CONFLICT DO NOTHING + transaksi).
  if (op.type === "delivery.create") {
    const p = op.payload as Record<string, unknown>;
    if (typeof p.customerName === "string" && typeof p.gallons === "number") {
      store.deliveries.unshift({
        id: op.clientUuid, customerName: p.customerName, address: String(p.address ?? ""),
        gallons: p.gallons, paymentMethod: (p.paymentMethod as "Tunai" | "QRIS" | "Transfer") ?? "Tunai",
        delivered: "belum", verified: false, paid: "belum", cashReceived: 0,
        createdAt: op.createdAt, pin: String(p.pin ?? "0000"), photoRef: (p.photoRef as string) ?? null,
      });
    }
  }
  // delivery.verify / delivery.paid diterapkan oleh route verify/paid saat online;
  // dari outbox, tandai sudah diterima supaya tidak double — detail penerapan
  // status ada di docs (README bagian "Aturan konflik").
  store.appliedUuids.add(op.clientUuid);
  return NextResponse.json({ result: "accepted", clientUuid: op.clientUuid });
}
