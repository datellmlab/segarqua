/** Data katalog & contoh — SAMA dengan Laravel Rust (12 produk) + contoh pengantaran mockup. */
export interface SeedProduct { name: string; slug: string; category: "galon" | "masakan" | "minuman"; price: number; stock: number; unit: string; description: string; }
export const PRODUCTS: SeedProduct[] = [
  { name: "Galon Isi Ulang 19L", slug: "galon-isi-ulang-19l", category: "galon", price: 6000, stock: 100, unit: "galon", description: "Air minum isi ulang RO 19 liter, galon ditukar." },
  { name: "Galon Baru + Isi 19L", slug: "galon-baru-isi-19l", category: "galon", price: 55000, stock: 20, unit: "galon", description: "Galon baru beserta isi air RO 19 liter." },
  { name: "Air Mineral Cup 240ml (1 Dus)", slug: "air-mineral-cup-240ml-1-dus", category: "galon", price: 22000, stock: 30, unit: "dus", description: "Cup 240ml, isi 48 cup per dus." },
  { name: "Air Mineral Botol 600ml (1 Dus)", slug: "air-mineral-botol-600ml-1-dus", category: "galon", price: 45000, stock: 25, unit: "dus", description: "Botol 600ml, isi 24 botol per dus." },
  { name: "Nasi Ayam Geprek", slug: "nasi-ayam-geprek", category: "masakan", price: 13000, stock: 50, unit: "porsi", description: "Nasi + ayam geprek sambal bawang + lalapan." },
  { name: "Nasi Goreng Spesial", slug: "nasi-goreng-spesial", category: "masakan", price: 15000, stock: 40, unit: "porsi", description: "Nasi goreng telur, ayam suwir, kerupuk." },
  { name: "Mie Goreng", slug: "mie-goreng", category: "masakan", price: 13000, stock: 40, unit: "porsi", description: "Mie goreng telur + sayuran + ayam." },
  { name: "Sayur Sop + Ayam Goreng", slug: "sayur-sop-ayam-goreng", category: "masakan", price: 12000, stock: 30, unit: "porsi", description: "Nasi + sayur sop + ayam goreng + sambal." },
  { name: "Nasi Telur Balado", slug: "nasi-telur-balado", category: "masakan", price: 10000, stock: 40, unit: "porsi", description: "Nasi + telur balado + sayur." },
  { name: "Ayam Bakar + Nasi", slug: "ayam-bakar-nasi", category: "masakan", price: 16000, stock: 25, unit: "porsi", description: "Nasi + ayam bakar kecap + lalapan + sambal." },
  { name: "Es Teh Manis", slug: "es-teh-manis", category: "minuman", price: 4000, stock: 60, unit: "gelas", description: "Es teh manis segar." },
  { name: "Es Teh Jumbo", slug: "es-teh-jumbo", category: "minuman", price: 6000, stock: 60, unit: "gelas", description: "Es teh manis ukuran jumbo." },
];
export const STORE = {
  name: "SegarQua",
  tagline: "Depot Air Isi Ulang RO & Dapur Rumahan",
  address: "Jl. Mampang Prapatan Raya No. 27, Jakarta Selatan",
  hours: "Buka setiap hari 07.00–20.00 WIB",
  zones: ["Mampang", "Bangka", "Tendean", "Kemang"],
  whatsappNumber: "6281234567890", // TODO ganti nomor asli di .env (WHATSAPP_NUMBER)
};
