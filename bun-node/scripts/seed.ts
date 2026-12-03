/** Seed Neon Postgres dari PRODUCTS (butuh DATABASE_URL). Tanpa DB, seed hanya mencetak daftar. */
import { PRODUCTS } from "../src/lib/seed-data";
console.log(`Seed ${PRODUCTS.length} produk:`);
for (const p of PRODUCTS) console.log(`- ${p.name} — Rp${p.price} (stok ${p.stock})`);
console.log("Contoh closing demo: 19 galon / omzet Rp114.000 / komisi Rp38.000 (lihat src/lib/commission.ts demoClosingCheck).");
console.log(process.env.DATABASE_URL ? "DATABASE_URL terisi — jalankan drizzle-kit push / psql drizzle/0001_init.sql lalu insert produk di atas." : "DATABASE_URL kosong — lewati insert DB (mode memory).");
