"use client";
import { useEffect, useMemo, useState } from "react";
import { PRODUCTS, STORE, type SeedProduct } from "@/lib/seed-data";
import { formatRupiah, deliveryFeeFor } from "@/lib/money";
import { localDb } from "@/lib/offline/db";

type Cart = Record<string, number>;

export default function Landing() {
  const [products, setProducts] = useState<SeedProduct[]>(PRODUCTS);
  const [filter, setFilter] = useState<"semua" | "galon" | "masakan" | "minuman">("semua");
  const [cart, setCart] = useState<Cart>({});
  const [name, setName] = useState(""); const [address, setAddress] = useState(""); const [phone, setPhone] = useState("");
  const [waUrl, setWaUrl] = useState(""); const [sending, setSending] = useState(false); const [note, setNote] = useState("");

  useEffect(() => {
    // Katalog dari API kalau online, dari IndexedDB/kode kalau offline.
    fetch("/api/products").then((r) => r.json()).then((d) => {
      if (d.products?.length) { setProducts(d.products); localDb.products.bulkPut(d.products).catch(() => {}); }
    }).catch(async () => { const cached = await localDb.products.toArray().catch(() => []); if (cached.length) setProducts(cached); });
  }, []);

  const items = useMemo(() => products.filter((p) => filter === "semua" || p.category === filter), [products, filter]);
  const subtotal = useMemo(() => Object.entries(cart).reduce((s, [slug, q]) => s + (products.find((p) => p.slug === slug)?.price ?? 0) * q, 0), [cart, products]);
  const fee = deliveryFeeFor(subtotal);

  async function checkout() {
    if (!name.trim() || !address.trim()) { setNote("Isi nama dan alamat dulu ya."); return; }
    if (subtotal === 0) { setNote("Keranjang masih kosong."); return; }
    setSending(true); setNote("");
    const payload = { customerName: name, address, phone, items: Object.entries(cart).map(([slug, qty]) => ({ slug, qty })), paymentMethod: "Tunai" };
    try {
      const res = await fetch("/api/orders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Gagal membuat order.");
      setWaUrl(data.order.whatsappUrl); setCart({});
    } catch (e) {
      // Offline: simpan order ke outbox, tetap tampilkan link WA dari data lokal.
      const { enqueue } = await import("@/lib/offline/outbox");
      const { whatsappUrlForOrder } = await import("@/lib/whatsapp");
      await enqueue({ type: "order.create", payload: payload as unknown as Record<string, unknown> });
      setWaUrl(whatsappUrlForOrder(STORE.whatsappNumber, {
        customerName: name, address, phone,
        items: Object.entries(cart).map(([slug, qty]) => { const p = products.find((x) => x.slug === slug)!; return { name: p.name, qty, price: p.price }; }),
        deliveryFee: fee,
      }));
      setNote("Kamu sedang offline — order disimpan dan akan tersinkron saat online. Link WA di bawah tetap bisa dibuka.");
      setCart({});
    } finally { setSending(false); }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 pb-24">
      <header className="py-6 flex items-center justify-between">
        <div><div className="text-2xl font-extrabold text-[#0b4f6c]">SegarQua</div><div className="text-xs text-slate-500">Depot Air Isi Ulang RO &amp; Dapur Rumahan</div></div>
        <a href="/driver" className="text-sm font-bold text-[#0b4f6c] underline">Panel Pengantar →</a>
      </header>

      <section className="card p-6 md:p-8" style={{ background: "linear-gradient(135deg,#0b4f6c,#16a3b8)", color: "#fff", border: "none" }}>
        <h1 className="text-3xl md:text-4xl font-extrabold leading-tight">Galon isi ulang RO 19L — Rp6.000, diantar hari ini.</h1>
        <p className="mt-3 text-white/90">Air RO yang disaring, galon bersih, diantar ke rumah/kost/warung di Mampang, Bangka, Tendean, dan Kemang. Pesan lewat WhatsApp, bayar tunai, QRIS, atau transfer.</p>
        <p className="mt-3 text-sm font-semibold">📍 {STORE.address} · 🕖 {STORE.hours}</p>
        <p className="mt-1 text-sm">Gratis ongkir untuk pembelian minimal Rp50.000 — di bawah itu ongkir Rp5.000.</p>
        <a href="#katalog" className="mt-5 inline-block rounded-full bg-white px-5 py-3 font-bold text-[#0b4f6c]">Lihat katalog ↓</a>
      </section>

      <section id="katalog" className="mt-8">
        <h2 className="text-xl font-extrabold">Katalog hari ini</h2>
        <div className="mt-3 flex gap-2">{(["semua", "galon", "masakan", "minuman"] as const).map((f) => (
          <button key={f} onClick={() => setFilter(f)} className={`rounded-full px-4 py-2 text-sm font-bold capitalize ${filter === f ? "bg-[#0b4f6c] text-white" : "bg-white border"}`}>{f}</button>
        ))}</div>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((p) => (
            <article key={p.slug} className="card p-4">
              <div className="text-xs font-bold uppercase tracking-wide text-[#16a3b8]">{p.category} · per {p.unit}</div>
              <h3 className="mt-1 font-bold text-lg">{p.name}</h3>
              <p className="text-sm text-slate-600">{p.description}</p>
              <div className="mt-3 flex items-center justify-between">
                <span className="text-xl font-extrabold text-[#0b4f6c]">{formatRupiah(p.price)}</span>
                <span className="text-xs text-slate-500">Stok: {p.stock}</span>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <button aria-label={`Kurangi ${p.name}`} className="h-10 w-10 rounded-full border font-bold" onClick={() => setCart((c) => ({ ...c, [p.slug]: Math.max(0, (c[p.slug] ?? 0) - 1) }))}>−</button>
                <span className="w-8 text-center font-bold">{cart[p.slug] ?? 0}</span>
                <button aria-label={`Tambah ${p.name}`} className="h-10 w-10 rounded-full bg-[#0b4f6c] text-white font-bold" onClick={() => setCart((c) => ({ ...c, [p.slug]: (c[p.slug] ?? 0) + 1 }))}>+</button>
                <span className="ml-auto text-sm font-bold">{cart[p.slug] ? formatRupiah((cart[p.slug] ?? 0) * p.price) : ""}</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="card mt-8 p-5">
        <h2 className="text-xl font-extrabold">Checkout via WhatsApp</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          <input className="input" placeholder="Nama kamu — contoh: Bu Siti" value={name} onChange={(e) => setName(e.target.value)} />
          <input className="input" placeholder="Alamat — contoh: Jl. Bangka Raya 12" value={address} onChange={(e) => setAddress(e.target.value)} />
          <input className="input" placeholder="No. HP (opsional)" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <div className="mt-4 space-y-1 text-sm">
          <div className="flex justify-between"><span>Subtotal</span><b>{formatRupiah(subtotal)}</b></div>
          <div className="flex justify-between"><span>Ongkir</span><b>{fee === 0 ? "GRATIS" : formatRupiah(fee)}</b></div>
          <div className="flex justify-between text-lg"><span>Total</span><b className="text-[#0b4f6c]">{formatRupiah(subtotal + fee)}</b></div>
        </div>
        <button onClick={checkout} disabled={sending} className="btn-primary mt-4 w-full">{sending ? "Memproses…" : "Pesan via WhatsApp"}</button>
        {note && <p className="mt-2 text-sm text-amber-700">{note}</p>}
        {waUrl && <a href={waUrl} target="_blank" rel="noreferrer" className="mt-3 block rounded-full bg-emerald-600 px-5 py-3 text-center font-bold text-white">Buka WhatsApp — pesanan sudah terisi ✓</a>}
        <p className="mt-3 text-xs text-slate-500">Cara pesan: pilih produk → isi nama &amp; alamat → tekan tombol → WhatsApp terbuka dengan rincian pesanan. Tidak perlu daftar akun.</p>
      </section>

      <section className="mt-8 grid gap-4 md:grid-cols-3 text-sm">
        <div className="card p-4"><b>Antar hari ini</b><p className="text-slate-600">Order sebelum 17.00 diantar di hari yang sama untuk zona Mampang–Bangka.</p></div>
        <div className="card p-4"><b>Galon ditukar</b><p className="text-slate-600">Isi ulang Rp6.000 dengan tukar galon kosong. Galon baru + isi Rp55.000.</p></div>
        <div className="card p-4"><b>Langganan warung &amp; kost</b><p className="text-slate-600">Warung Bu Ani pesan 8 galon tiap pengiriman. Jadwal rutin bisa diatur via WA.</p></div>
      </section>
      <footer className="mt-10 text-center text-xs text-slate-500">{STORE.name} · {STORE.address} · {STORE.hours}</footer>
    </main>
  );
}
