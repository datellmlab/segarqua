import type { NextConfig } from "next";

// PWA offline-first: service worker ditulis tangan di public/sw.js
// (setara Serwist/next-pwa untuk kebutuhan ini: app-shell + katalog di-cache,
// API GET di-runtime-cache). next-pwa sudah tidak dirawat, @serwist/next
// butuh konfigurasi build tambahan — sw.js di sini sengaja eksplisit supaya
// perilakunya bisa dibaca & diuji tanpa magic. Lihat public/sw.js.
const nextConfig: NextConfig = {
  reactStrictMode: true,
  experimental: { optimizePackageImports: ["dexie"] },
};
export default nextConfig;
