import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SwRegister } from "@/components/SwRegister";

export const metadata: Metadata = {
  title: "SegarQua — Galon Isi Ulang RO & Dapur Rumahan",
  description: "Pesan galon isi ulang 19L Rp6.000 dan masakan rumahan di Mampang, Jakarta Selatan. Antar cepat, bayar tunai/QRIS/transfer.",
  manifest: "/manifest.webmanifest",
};
export const viewport: Viewport = { themeColor: "#0b4f6c", width: "device-width", initialScale: 1 };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id"><body><SwRegister />{children}</body></html>
  );
}
