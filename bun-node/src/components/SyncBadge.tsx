"use client";
import { useEffect, useState } from "react";
import { localDb } from "@/lib/offline/db";
import { syncNow } from "@/lib/offline/outbox";

export function SyncBadge() {
  const [pending, setPending] = useState(0);
  const [status, setStatus] = useState<"online" | "offline" | "syncing">("online");
  const [lastSync, setLastSync] = useState<string | null>(null);
  const refresh = async () => {
    setPending(await localDb.outbox.count());
    setStatus(navigator.onLine ? "online" : "offline");
    setLastSync(localStorage.getItem("segarqua-last-sync"));
  };
  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 5000);
    window.addEventListener("online", refresh); window.addEventListener("offline", refresh);
    return () => { clearInterval(t); window.removeEventListener("online", refresh); window.removeEventListener("offline", refresh); };
  }, []);
  const doSync = async () => { setStatus("syncing"); await syncNow().catch(() => {}); await refresh(); };
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className={`badge ${status === "offline" ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"}`}>
        {status === "offline" ? `Offline — ${pending} perubahan menunggu` : status === "syncing" ? "Menyinkronkan…" : pending > 0 ? `${pending} menunggu sinkron` : "Online"}
      </span>
      {lastSync && <span className="text-xs text-slate-500">Tersinkron {new Date(lastSync).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}</span>}
      <button onClick={doSync} className="underline font-semibold text-[#0b4f6c]">Sync Sekarang</button>
    </div>
  );
}
