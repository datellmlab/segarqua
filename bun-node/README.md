# SegarQua — Bun / Node.js + Vercel (versi operasional yang direkomendasikan)

Depot air isi ulang RO & dapur rumahan — **versi operasional**: Next.js 15 +
TypeScript + Tailwind, di-host gratis di Vercel, **offline-first** (PWA +
IndexedDB + outbox sync). Ini menggantikan Laravel Rust sebagai versi yang
dipakai sehari-hari; Laravel PHP tetap fallback, Laravel Rust tetap eksperimen.

> Status di VM ini: `bun test` 12/12 lolos, `bun install` + `bun run build`
> — lihat "Verifikasi di VM ini" di bawah. Server dev tidak dijalankan
> permanen; jalankan sendiri dengan `bun run dev`.

## Keputusan stack — jujur

| Keputusan | Alasan | Konsekuensi |
|---|---|---|
| Next.js 15 App Router (bukan framework Bun murni) | Vercel-native, Hobby gratis, deploy dari GitHub 1 klik, Edge/ISR siap | Butuh Node di server |
| Bun sebagai package manager & dev runtime | Install & test jauh lebih cepat dari npm | **Vercel menjalankan Node, BUKAN runtime Bun.** Kode server di sini sengaja Node-compatible (tidak ada `Bun.*` API). Kalau mau runtime Bun sungguhan: Railway / Fly.io |
| Neon Postgres free tier + Drizzle ORM | Postgres gratis, serverless, cocok untuk Vercel | Free tier ada batas storage/compute — cukup untuk toko galon |
| Fallback Turso/libSQL | Kalau Neon bermasalah | Perlu ganti driver Drizzle (`drizzle-orm/libsql`) — skema sama |
| Tanpa DATABASE_URL = store in-memory | Demo/lokal jalan tanpa akun Neon | Data reset tiap restart serverless — JANGAN pakai mode ini untuk data asli |

## Arsitektur

```
HP pelanggan / HP pengantar (PWA, offline)
  ├─ IndexedDB (Dexie): products, deliveries, orders, outbox
  ├─ Service worker (public/sw.js): app-shell + katalog di-cache,
  │   GET /api/products stale-while-revalidate
  └─ SyncBadge: Offline — N menunggu / Menyinkronkan / Tersinkron HH:MM
        │ online / visibilitychange / tombol "Sync Sekarang"
        ▼  POST /api/sync (satu op per request, berurutan)
Vercel (Next.js, Node) ── API routes ── Neon Postgres (Drizzle)
  GET  /api/products, /api/health
  POST /api/orders        -> validasi stok, 422 kalau kurang, return wa.me URL
  GET/POST /api/deliveries
  POST /api/deliveries/[id]/verify   (PIN 4 digit + foto wajib)
  POST /api/deliveries/[id]/paid
  GET  /api/admin/analytics/summary, /api/admin/recommendations (Bearer ADMIN_TOKEN)
  POST /api/sync          (idempotency via clientUuid)
```

## Offline-first & sync — desain

```
Aksi pengantar (selalu, online maupun offline)
  1. Tulis ke IndexedDB (deliveries) + outbox (clientUuid, createdAt, deviceId)
  2. UI langsung berubah (optimistic) — pengantar tidak pernah menunggu sinyal
  3. Saat online: replay outbox berurutan ke POST /api/sync
  4. Server: clientUuid sudah ada di sync_log -> "duplicate" (dilewati, bukan error)
     belum ada -> terapkan -> catat -> "accepted"
```

**Aturan konflik (diuji di `tests/domain.test.ts`):**
- Status biasa: timestamp server menang — data yang lebih baru menang.
- **Pengantaran terverifikasi (PIN + foto) tidak pernah ditimpa oleh data yang
  belum terverifikasi.** Verifikasi adalah fakta yang sudah terjadi di lapangan.
- Komisi hanya dihitung dari pengantaran terverifikasi: Rp2.000/galon.

**Yang TIDAK di-cache:** POST order/delivery/sync. Kalau di-cache, order bisa
ganda. Semua tulis lewat outbox.

## Menjalankan lokal

```bash
cd bun-node
bun install
cp .env.example .env.local   # isi DATABASE_URL (opsional), WHATSAPP_NUMBER, ADMIN_TOKEN
bun run dev                  # http://localhost:3000  (toko)  /driver (pengantar)
bun test                     # 12 tes domain
bun run build && bun run start
```

Tanpa `DATABASE_URL`, API memakai data contoh in-memory (12 produk + 5
pengantaran demo). Dengan Neon, jalankan `drizzle/0001_init.sql` lalu
`bun run db:seed`.

## Tes offline (Chrome DevTools + HP asli)

1. Buka `/driver`, matikan internet (DevTools > Network > Offline, atau mode
   pesawat di HP).
2. Buat pengantaran baru, verifikasi dengan PIN demo 5179 + foto — semua harus
   tetap jalan, badge berubah "Offline — N perubahan menunggu".
3. Nyalakan internet lagi — badge "Menyinkronkan…" lalu "Tersinkron HH:MM",
   outbox kosong.
4. Refresh halaman saat offline: katalog & halaman pengantar tetap terbuka
   (service worker).

## Deploy gratis

Lihat **[DEPLOY-VERCEL.md](DEPLOY-VERCEL.md)** — GitHub → Vercel import →
env vars → Neon free DB. Estimasi biaya: Rp0 di Hobby (batas: 100 GB bandwidth/
bulan, 100 jam build, serverless function 10 dtk — lebih dari cukup untuk toko
galon; kalau lewat, Vercel akan membatasi, bukan menagih diam-diam di Hobby).

## Yang masih TODO sebelum data asli masuk

1. **Nomor WhatsApp asli** — ganti `6281234567890` di env (`WHATSAPP_NUMBER`).
2. **ADMIN_TOKEN** — isi token acak panjang; lalu ganti guard Bearer ini
   dengan auth sungguhan (NextAuth / Clerk) sebelum data pelanggan asli masuk.
3. **Upload foto bukti asli** — saat ini `photoRef` hanya referensi string
   (simulasi di UI). Produksi: Vercel Blob / Cloudflare R2.
4. **Transaksi DB** — checkout + pengurangan stok harus dalam satu transaksi
   Drizzle saat memakai Postgres (mode memory saat ini berurutan).
5. **Ikon PWA asli** — ganti `public/icons/icon-192.png` & `icon-512.png`.
6. **PIN pembeli asli** — demo memakai PIN 5179 untuk semua; produksi: PIN
   acak per order, dikirim via WA ke pembeli.
