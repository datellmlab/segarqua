"use client";
import { useEffect } from "react";
import { syncNow } from "@/lib/offline/outbox";
/** Daftarkan service worker + sync otomatis saat kembali online / tab terlihat lagi. */
export function SwRegister() {
  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    const onOnline = () => { syncNow().catch(() => {}); };
    const onVisible = () => { if (document.visibilityState === "visible" && navigator.onLine) syncNow().catch(() => {}); };
    window.addEventListener("online", onOnline);
    document.addEventListener("visibilitychange", onVisible);
    return () => { window.removeEventListener("online", onOnline); document.removeEventListener("visibilitychange", onVisible); };
  }, []);
  return null;
}
