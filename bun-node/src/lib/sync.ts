/**
 * Outbox & sinkronisasi offline-first — logika murni (tanpa DOM/DB) supaya
 * bisa diuji dengan `bun test`.
 *
 * Alur: aksi pengantar SELALU ditulis dulu ke IndexedDB + outbox (dengan
 * clientUuid). Saat online, outbox di-replay berurutan ke POST /api/sync.
 * Server menduplikasi berdasarkan clientUuid (idempotency).
 */
export type OutboxOp =
  | { type: "delivery.create"; clientUuid: string; createdAt: string; deviceId: string; payload: Record<string, unknown> }
  | { type: "delivery.verify"; clientUuid: string; createdAt: string; deviceId: string; payload: Record<string, unknown> }
  | { type: "delivery.paid"; clientUuid: string; createdAt: string; deviceId: string; payload: Record<string, unknown> }
  | { type: "order.create"; clientUuid: string; createdAt: string; deviceId: string; payload: Record<string, unknown> };

export type SyncResult = "accepted" | "duplicate" | "rejected" | "conflict";

/**
 * Aturan konflik (didokumentasikan di README):
 * - Server timestamp menang untuk status biasa.
 * - Pengantaran TERVERIFIKASI (PIN + foto) TIDAK PERNAH ditimpa oleh data
 *   yang belum terverifikasi — verifikasi adalah fakta yang sudah terjadi.
 */
export function resolveConflict(args: {
  serverVerified: boolean; serverUpdatedAt: string;
  incomingVerified: boolean; incomingUpdatedAt: string;
}): "keep-server" | "apply-incoming" {
  if (args.serverVerified && !args.incomingVerified) return "keep-server";
  return new Date(args.incomingUpdatedAt) >= new Date(args.serverUpdatedAt)
    ? "apply-incoming" : "keep-server";
}

/** Dedupe replay: UUID yang sudah pernah diterima server dilewati. */
export function dedupeOutbox(ops: OutboxOp[], alreadyApplied: Set<string>): { fresh: OutboxOp[]; duplicates: OutboxOp[] } {
  const fresh: OutboxOp[] = []; const duplicates: OutboxOp[] = [];
  for (const op of ops) (alreadyApplied.has(op.clientUuid) ? duplicates : fresh).push(op);
  return { fresh, duplicates };
}

export function sortOutbox(ops: OutboxOp[]): OutboxOp[] {
  return [...ops].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
}

export function newClientUuid(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `c-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
export function deviceId(): string {
  if (typeof localStorage === "undefined") return "server";
  let id = localStorage.getItem("segarqua-device-id");
  if (!id) { id = newClientUuid(); localStorage.setItem("segarqua-device-id", id); }
  return id;
}
