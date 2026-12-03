import { localDb } from "./db";
import { newClientUuid, deviceId, sortOutbox, type OutboxOp } from "../sync";

export async function enqueue(op: Omit<OutboxOp, "clientUuid" | "createdAt" | "deviceId">): Promise<OutboxOp> {
  const full: OutboxOp = { ...op, clientUuid: newClientUuid(), createdAt: new Date().toISOString(), deviceId: deviceId() } as OutboxOp;
  await localDb.outbox.add(full as OutboxOp & { id?: number });
  return full;
}

export interface SyncReport { sent: number; accepted: number; duplicates: number; rejected: { clientUuid: string; reason: string }[]; }

/** Replay outbox berurutan ke POST /api/sync. Dipanggil saat `online`, visibilitychange, atau tombol "Sync Sekarang". */
export async function syncNow(): Promise<SyncReport> {
  const pending = sortOutbox(await localDb.outbox.toArray());
  const report: SyncReport = { sent: pending.length, accepted: 0, duplicates: 0, rejected: [] };
  for (const op of pending) {
    try {
      const res = await fetch("/api/sync", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(op) });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) { report.rejected.push({ clientUuid: op.clientUuid, reason: body.error ?? `HTTP ${res.status}` }); continue; }
      if (body.result === "duplicate") report.duplicates++;
      else report.accepted++;
      await localDb.outbox.where("clientUuid").equals(op.clientUuid).delete();
    } catch (e) {
      report.rejected.push({ clientUuid: op.clientUuid, reason: e instanceof Error ? e.message : "offline" });
      break; // masih offline — berhenti, coba lagi nanti
    }
  }
  localStorage.setItem("segarqua-last-sync", new Date().toISOString());
  return report;
}
