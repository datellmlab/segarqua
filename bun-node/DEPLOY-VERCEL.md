# Deploy gratis ke Vercel (langkah demi langkah)

Estimasi waktu: ~20 menit (di luar menunggu DNS kalau pakai domain sendiri).
Biaya: **Rp0** — Vercel Hobby + Neon free tier.

## 1. Siapkan repo GitHub
```bash
cd ecommerce-galon
git init; git add bun-node; git commit -m "SegarQua Bun/Node + Vercel"
git remote add origin https://github.com/<username>/segarqua.git
git push -u origin main
```
Root directory di Vercel nanti: `bun-node`.

## 2. Buat database gratis di Neon
1. https://neon.tech → Sign up (GitHub) → Create Project.
2. Region: **Singapore** (paling dekat ke Indonesia) → Create.
3. Copy **Connection string** (`postgresql://...sslmode=require`).
4. Di Neon SQL Editor, jalankan isi `bun-node/drizzle/0001_init.sql`.
5. (Opsional) Jalankan seed lewat `bun run db:seed` dengan `DATABASE_URL` terisi.

## 3. Import ke Vercel
1. https://vercel.com → Add New → Project → Import repo GitHub tadi.
2. **Root Directory:** `bun-node`. Framework Preset: Next.js (otomatis).
3. Environment Variables:
   - `DATABASE_URL` = connection string Neon
   - `WHATSAPP_NUMBER` = nomor WA toko, mis. `6281234567890` (TODO: nomor asli)
   - `ADMIN_TOKEN` = token acak panjang (buat dengan `openssl rand -hex 32`)
4. Deploy. URL: `https://segarqua.vercel.app` (atau nama yang Vercel beri).

## 4. Uji setelah deploy
- Buka `/api/health` → `{"ok":true,"db":"neon-postgres"}`.
- Buka `/` → katalog 12 produk → checkout → link WA terbuka.
- Buka `/driver` → buat pengantaran, verifikasi PIN 5179 + foto, closing.
- Admin: `curl -H "Authorization: Bearer <ADMIN_TOKEN>" https://<app>/api/admin/analytics/summary`
- Tanpa token → harus 401.

## 5. Domain sendiri (opsional)
Vercel → Settings → Domains → tambah domain → ikuti DNS yang diminta
(CNAME). HTTPS otomatis. Domain dibeli terpisah (atau gratis `.vercel.app`).

## 6. Batas Hobby (yang perlu diketahui)
- Bandwidth 100 GB/bulan, build 100 jam/bulan, function timeout 10 detik.
- Kalau toko ramai dan lewat batas, Vercel membatasi/minta upgrade — bukan
  menagih diam-diam. Untuk toko galon, batas ini sangat longgar.
- Neon free: 0.5 GB storage, 1 project — cukup untuk ribuan order.
- Alternatif kalau mau runtime Bun sungguhan: Railway / Fly.io (ada free
  trial/kredit, bukan selamanya gratis) — kode ini tetap jalan karena
  Node-compatible.

## 7. Update berikutnya
Push ke `main` di GitHub → Vercel auto-deploy. Preview deployment untuk
setiap pull request — uji dulu sebelum merge ke production.
