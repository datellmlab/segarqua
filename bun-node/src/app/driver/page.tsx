"use client";
import { useEffect, useMemo, useState } from "react";
import { SyncBadge } from "@/components/SyncBadge";
import { localDb } from "@/lib/offline/db";
import { enqueue } from "@/lib/offline/outbox";
import { commissionFor, computeClosing, payableCommission, type DeliveryLike } from "@/lib/commission";
import { formatRupiah } from "@/lib/money";
import { newClientUuid } from "@/lib/sync";

type LocalDelivery = DeliveryLike & { pin: string; photoRef: string | null };
const today = () => new Date().toISOString().slice(0, 10);

export default function Driver() {
  const [tab, setTab] = useState<"antar" | "closing">("antar");
  const [list, setList] = useState<LocalDelivery[]>([]);
  const [name, setName] = useState(""); const [address, setAddress] = useState("");
  const [gallons, setGallons] = useState(2); const [method, setMethod] = useState<"Tunai" | "QRIS" | "Transfer">("Tunai");
  const [pinInput, setPinInput] = useState<Record<string, string>>({});
  const [photoTaken, setPhotoTaken] = useState<Record<string, boolean>>({});
  const [closed, setClosed] = useState(false);
  const [msg, setMsg] = useState("");

  const load = async () => {
    try {
      const r = await fetch("/api/deliveries"); const d = await r.json();
      if (d.deliveries?.length) {
        const mapped: LocalDelivery[] = d.deliveries.map((x: Record<string, unknown>) => ({ ...x, pin: "", photoRef: null }) as LocalDelivery);
        setList(mapped); await localDb.deliveries.bulkPut(mapped).catch(() => {});
        return;
      }
    } catch { /* offline -> IndexedDB */ }
    setList(await localDb.deliveries.toArray().catch(() => []));
  };
  useEffect(() => { load(); }, []);

  const commissionToday = useMemo(() => list.reduce((s, d) => s + payableCommission(d), 0), [list]);
  const closing = useMemo(() => computeClosing(today(), list), [list]);
  const pendingCount = list.filter((d) => d.delivered === "belum").length;

  async function addDelivery() {
    if (!name.trim() || !address.trim()) { setMsg("Isi nama pembeli dan alamat dulu."); return; }
    // PIN 4 digit dibuat saat order & dikasih ke pembeli. Demo: 5179 (Pak Haji Umar).
    const pin = "5179";
    const d: LocalDelivery = {
      id: newClientUuid(), customerName: name.trim(), address: address.trim(), gallons,
      paymentMethod: method, delivered: "belum", verified: false, paid: "belum",
      cashReceived: 0, createdAt: new Date().toISOString(), pin, photoRef: null,
    };
    setList((l) => [d, ...l]);
    await localDb.deliveries.put(d).catch(() => {});
    await enqueue({ type: "delivery.create", payload: { customerName: d.customerName, address: d.address, gallons: d.gallons, paymentMethod: d.paymentMethod, pin, clientUuid: d.id } }).catch(() => {});
    setMsg(`Order ${d.customerName} (${gallons} galon) masuk antrean. PIN pembeli: ${pin} — kasih tahu pembeli, jangan disebar.`);
    setName(""); setAddress(""); setGallons(2);
  }

  async function verify(id: string) {
    const d = list.find((x) => x.id === id); if (!d) return;
    if (!photoTaken[id]) { setMsg("Foto bukti dulu: foto galon di depan rumah pembeli."); return; }
    // PIN dicek di server (/api/deliveries/[id]/verify) — jangan bandingkan di client,
    // karena PIN tidak lagi dikirim ke client.
    const res = await fetch(`/api/deliveries/${id}/verify`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ pin: pinInput[id], photoRef: "foto-bukti-" + id.slice(0, 8) }) }).catch(() => null);
    if (!res || !res.ok) { setMsg("PIN salah. Minta PIN 4 digit ke pembeli."); return; }
    const updated = { ...d, verified: true, delivered: "diantar" as const, photoRef: "foto-bukti-" + id.slice(0, 8) };
    setList((l) => l.map((x) => (x.id === id ? updated : x)));
    await localDb.deliveries.put(updated).catch(() => {});
    await enqueue({ type: "delivery.verify", payload: { deliveryId: id, pin: pinInput[id], photoRef: updated.photoRef } }).catch(() => {});
    setMsg(`✓ ${d.customerName} terverifikasi diantar. Komisi +${formatRupiah(commissionFor(d.gallons))} masuk.`);
  }

  async function markPaid(id: string) {
    const d = list.find((x) => x.id === id); if (!d || !d.verified) { setMsg("Belum bisa lunas: pengantaran belum terverifikasi."); return; }
    const updated = { ...d, paid: "lunas" as const, cashReceived: d.paymentMethod === "Tunai" ? d.gallons * 6000 : 0 };
    setList((l) => l.map((x) => (x.id === id ? updated : x)));
    await localDb.deliveries.put(updated).catch(() => {});
    await enqueue({ type: "delivery.paid", payload: { deliveryId: id, cashReceived: updated.cashReceived } }).catch(() => {});
    try { await fetch(`/api/deliveries/${id}/paid`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ cashReceived: updated.cashReceived }) }); } catch { /* offline */ }
    setMsg(`${d.customerName} ditandai lunas.`);
  }

  return (
    <main className="mx-auto max-w-md px-4 pb-28">
      <header className="py-4">
        <div className="flex items-center justify-between">
          <div><div className="text-xl font-extrabold text-[#0b4f6c]">Panel Pengantar</div><div className="text-xs text-slate-500">SegarQua · {today()} · Driver: Budi (ID driver-1)</div></div>
          <a href="/" className="text-sm font-bold text-[#0b4f6c] underline">Toko →</a>
        </div>
        <div className="mt-3"><SyncBadge /></div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <div className="card p-3"><div className="text-xs text-slate-500">Antre</div><div className="text-xl font-extrabold">{pendingCount}</div></div>
          <div className="card p-3"><div className="text-xs text-slate-500">Galon terantar</div><div className="text-xl font-extrabold">{closing.totalGallons}</div></div>
          <div className="card p-3"><div className="text-xs text-slate-500">Komisi hari ini</div><div className="text-xl font-extrabold text-[#0b4f6c]">{formatRupiah(commissionToday)}</div></div>
        </div>
        <p className="mt-2 text-xs text-slate-500">Komisi Rp2.000/galon — cair hanya setelah pengantaran terverifikasi (PIN + foto).</p>
      </header>

      {msg && <div className="card mb-3 border-emerald-300 bg-emerald-50 p-3 text-sm">{msg}</div>}

      {tab === "antar" && (
        <>
          <section className="card p-4">
            <h2 className="font-extrabold">+ Pengantaran baru</h2>
            <div className="mt-3 space-y-3">
              <input className="input" placeholder="Nama pembeli — contoh: Bu Maya" value={name} onChange={(e) => setName(e.target.value)} />
              <input className="input" placeholder="Alamat — contoh: Jl. Bangka Raya 12" value={address} onChange={(e) => setAddress(e.target.value)} />
              <div className="flex items-center gap-3">
                <span className="text-sm font-bold">Jumlah galon</span>
                <button className="h-11 w-11 rounded-full border text-xl font-bold" onClick={() => setGallons(Math.max(1, gallons - 1))}>−</button>
                <span className="w-10 text-center text-xl font-extrabold">{gallons}</span>
                <button className="h-11 w-11 rounded-full bg-[#0b4f6c] text-xl font-bold text-white" onClick={() => setGallons(gallons + 1)}>+</button>
                <span className="ml-auto text-sm">Komisi <b>{formatRupiah(commissionFor(gallons))}</b></span>
              </div>
              <div className="flex gap-2">{(["Tunai", "QRIS", "Transfer"] as const).map((m) => (
                <button key={m} onClick={() => setMethod(m)} className={`flex-1 rounded-full py-2.5 text-sm font-bold ${method === m ? "bg-[#0b4f6c] text-white" : "border bg-white"}`}>{m}</button>
              ))}</div>
              <button onClick={addDelivery} className="btn-primary w-full">Simpan ke antrean</button>
              <p className="text-xs text-slate-500">Bisa dipakai offline — tersimpan di HP, tersinkron otomatis saat online lagi.</p>
            </div>
          </section>

          <section className="mt-5 space-y-3">
            <h2 className="font-extrabold">Antrean pengantaran ({list.length})</h2>
            {list.map((d) => (
              <article key={d.id} className="card p-4">
                <div className="flex justify-between gap-2">
                  <div><b>{d.customerName}</b><div className="text-sm text-slate-600">{d.address}</div></div>
                  <div className="text-right"><b className="text-lg">{d.gallons} galon</b><div className="text-xs text-slate-500">{d.paymentMethod}</div></div>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <span className={`badge ${d.delivered === "diantar" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>Diantar: {d.delivered === "diantar" ? "Ya" : "Belum"}</span>
                  <span className={`badge ${d.verified ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"}`}>{d.verified ? "Terverifikasi ✓" : "Belum terverifikasi"}</span>
                  <span className={`badge ${d.paid === "lunas" ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-700"}`}>Bayar: {d.paid === "lunas" ? "Lunas" : "Belum"}</span>
                  {d.verified && <span className="badge bg-[#0b4f6c] text-white">Komisi {formatRupiah(commissionFor(d.gallons))}</span>}
                </div>
                {!d.verified && (
                  <div className="mt-3 space-y-2">
                    <button onClick={() => setPhotoTaken((s) => ({ ...s, [d.id]: true }))} className={`w-full rounded-xl border-2 py-3 font-bold ${photoTaken[d.id] ? "border-emerald-500 bg-emerald-50" : "border-dashed"}`}>
                      {photoTaken[d.id] ? "✓ Foto bukti sudah diambil (simulasi)" : "📷 Ambil foto bukti pengantaran"}
                    </button>
                    <div className="flex gap-2">
                      <input className="input" inputMode="numeric" maxLength={4} placeholder="PIN 4 digit pembeli" value={pinInput[d.id] ?? ""} onChange={(e) => setPinInput((s) => ({ ...s, [d.id]: e.target.value.replace(/\D/g, "") }))} />
                      <button onClick={() => verify(d.id)} disabled={!photoTaken[d.id] || (pinInput[d.id] ?? "").length !== 4} className="btn-primary shrink-0">Selesaikan</button>
                    </div>
                    <p className="text-xs text-slate-500">Tombol Selesaikan aktif hanya setelah foto + PIN 4 digit terisi. Demo: PIN Pak Haji Umar 5179.</p>
                  </div>
                )}
                {d.verified && d.paid === "belum" && <button onClick={() => markPaid(d.id)} className="mt-3 w-full rounded-full bg-emerald-600 py-3 font-bold text-white">Tandai Lunas{d.paymentMethod === "Tunai" ? ` — terima ${formatRupiah(d.gallons * 6000)}` : ""}</button>}
              </article>
            ))}
          </section>
        </>
      )}

      {tab === "closing" && (
        <section className="card p-4">
          <h2 className="font-extrabold">Closing Harian — {today()}</h2>
          {closed ? (
            <div className="mt-3 rounded-xl bg-slate-100 p-4 text-center font-bold">Sudah Closing — Terkunci Admin 🔒<div className="mt-2 text-sm font-normal text-slate-600">Data hari ini dikunci. Mulai hari baru untuk reset antrean.</div>
            <button className="btn-primary mt-4 w-full" onClick={() => { setClosed(false); setList([]); localDb.deliveries.clear().catch(() => {}); }}>Mulai Hari Baru</button></div>
          ) : (
            <>
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between"><dt>Total order</dt><dd><b>{closing.totalDeliveries}</b></dd></div>
                <div className="flex justify-between"><dt>Galon terverifikasi</dt><dd><b>{closing.totalGallons} galon</b></dd></div>
                <div className="flex justify-between"><dt>Omzet (galon × Rp6.000)</dt><dd><b>{formatRupiah(closing.omzet)}</b></dd></div>
                <div className="flex justify-between"><dt>Komisi pengantar</dt><dd><b>{formatRupiah(closing.commission)}</b></dd></div>
                <div className="flex justify-between"><dt>Tunai diterima</dt><dd><b>{formatRupiah(closing.cashReceived)}</b></dd></div>
                <div className="flex justify-between border-t pt-2 text-base"><dt>Tunai disetor ke toko</dt><dd><b className="text-[#0b4f6c]">{formatRupiah(closing.cashToDeposit)}</b></dd></div>
              </dl>
              <h3 className="mt-4 font-bold">Belum bayar ({closing.unpaid.length})</h3>
              {closing.unpaid.length === 0 ? <p className="text-sm text-slate-500">Tidak ada piutang hari ini.</p> :
                <ul className="mt-1 space-y-1 text-sm">{closing.unpaid.map((u) => <li key={u.name} className="flex justify-between"><span>{u.name} — {u.gallons} galon</span><b>{formatRupiah(u.amount)}</b></li>)}</ul>}
              <button className="btn-primary mt-5 w-full" onClick={() => { if (closing.verifiedDeliveries === 0) { setMsg("Belum ada pengantaran terverifikasi hari ini."); return; } setClosed(true); }}>Tutup Hari Ini (Closing)</button>
              <button className="mt-2 w-full rounded-full border py-3 font-bold" onClick={() => {
                const text = `Closing SegarQua ${today()}\nGalon: ${closing.totalGallons}\nOmzet: ${formatRupiah(closing.omzet)}\nKomisi: ${formatRupiah(closing.commission)}\nSetor tunai: ${formatRupiah(closing.cashToDeposit)}\nBelum bayar: ${closing.unpaid.map((u) => `${u.name} ${formatRupiah(u.amount)}`).join(", ") || "-"}`;
                navigator.clipboard?.writeText(text).catch(() => {}); setMsg("Rekap closing disalin — tempel ke WhatsApp admin.");
              }}>Salin rekap ke WhatsApp</button>
            </>
          )}
        </section>
      )}

      <nav className="fixed inset-x-0 bottom-0 mx-auto flex max-w-md border-t bg-white">
        <button onClick={() => setTab("antar")} className={`flex-1 py-4 text-sm font-bold ${tab === "antar" ? "text-[#0b4f6c]" : "text-slate-400"}`}>🚚 Antar</button>
        <button onClick={() => setTab("closing")} className={`flex-1 py-4 text-sm font-bold ${tab === "closing" ? "text-[#0b4f6c]" : "text-slate-400"}`}>🧾 Closing</button>
        <a href="/" className="flex-1 py-4 text-center text-sm font-bold text-slate-400">🏪 Toko</a>
      </nav>
    </main>
  );
}
