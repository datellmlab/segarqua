import { describe, test, expect } from "bun:test";
import { commissionFor, payableCommission, computeClosing, demoClosingCheck } from "../src/lib/commission";
import { formatRupiah, deliveryFeeFor } from "../src/lib/money";
import { validateOrderItems, verifyBuyerPin } from "../src/lib/validation";
import { whatsappUrlForOrder } from "../src/lib/whatsapp";
import { dedupeOutbox, resolveConflict, sortOutbox, type OutboxOp } from "../src/lib/sync";
import { buildRecommendations } from "../src/lib/recommendations";
import { PRODUCTS } from "../src/lib/seed-data";

describe("komisi pengantar Rp2.000/galon", () => {
  test("7 galon = Rp14.000; 0 galon = 0", () => {
    expect(commissionFor(7)).toBe(14000);
    expect(commissionFor(0)).toBe(0);
    expect(commissionFor(4)).toBe(8000); // Pak Haji Umar
  });
  test("komisi hanya cair kalau terverifikasi", () => {
    const base = { id: "x", customerName: "A", address: "-", gallons: 4, paymentMethod: "Tunai" as const, delivered: "diantar" as const, paid: "lunas" as const, cashReceived: 24000, createdAt: "2026-12-03T10:00:00+07:00" };
    expect(payableCommission({ ...base, verified: true })).toBe(8000);
    expect(payableCommission({ ...base, verified: false })).toBe(0);
    expect(payableCommission({ ...base, verified: true, delivered: "belum" })).toBe(0);
  });
});

describe("closing harian", () => {
  test("contoh mockup: 19 galon -> omzet 114.000, komisi 38.000", () => {
    const c = demoClosingCheck();
    expect(c.totalGallons).toBe(19);
    expect(c.omzet).toBe(114000);
    expect(c.commission).toBe(38000);
    expect(c.verifiedDeliveries).toBe(5);
    expect(c.unpaidTotal).toBe(12000); // Bu Dewi 2 galon belum bayar
    expect(c.unpaid[0].name).toBe("Bu Dewi");
    // Tunai terverifikasi: Bu Siti 12rb + Pak Haji Umar 24rb = 36rb; setoran = 36rb - 38rb -> 0 (komisi > tunai)
    expect(c.cashReceived).toBe(36000);
    expect(c.cashToDeposit).toBe(0);
  });
  test("yang belum terverifikasi tidak masuk omzet", () => {
    const c = computeClosing("2026-12-03", [
      { id: "a", customerName: "X", address: "-", gallons: 10, paymentMethod: "Tunai", delivered: "diantar", verified: false, paid: "belum", cashReceived: 0, createdAt: "2026-12-03T08:00:00+07:00" },
    ]);
    expect(c.totalGallons).toBe(0); expect(c.omzet).toBe(0); expect(c.commission).toBe(0);
  });
});

describe("validasi stok & PIN", () => {
  const catalog = PRODUCTS.map((p) => ({ slug: p.slug, name: p.name, price: p.price, stock: p.stock }));
  test("order 2 galon + 1 geprek valid, subtotal 25.000", () => {
    const r = validateOrderItems(catalog, [{ slug: "galon-isi-ulang-19l", qty: 2 }, { slug: "nasi-ayam-geprek", qty: 1 }]);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.subtotal).toBe(25000);
  });
  test("order melebihi stok -> 422 dengan pesan sisa stok", () => {
    const r = validateOrderItems(catalog, [{ slug: "galon-isi-ulang-19l", qty: 200 }]);
    expect(r.ok).toBe(false);
    if (!r.ok) { expect(r.status).toBe(422); expect(r.error).toContain("hanya tersisa 100"); }
  });
  test("PIN 5179 Pak Haji Umar cocok, PIN lain tidak", () => {
    expect(verifyBuyerPin("5179", "5179")).toBe(true);
    expect(verifyBuyerPin("5179", "1234")).toBe(false);
    expect(verifyBuyerPin("5179", "517")).toBe(false);
  });
});

describe("WhatsApp checkout", () => {
  test("URL wa.me berisi total & nama pembeli", () => {
    const url = whatsappUrlForOrder("6281234567890", {
      customerName: "Bu Siti", address: "Jl. Bangka Raya 12",
      items: [{ name: "Galon Isi Ulang 19L", qty: 2, price: 6000 }],
      deliveryFee: 5000,
    });
    expect(url.startsWith("https://wa.me/6281234567890?text=")).toBe(true);
    expect(decodeURIComponent(url)).toContain("Bu Siti");
    expect(decodeURIComponent(url)).toContain("Rp17.000");
  });
  test("ongkir gratis >= Rp50.000", () => {
    expect(deliveryFeeFor(50000)).toBe(0);
    expect(deliveryFeeFor(25000)).toBe(5000);
    expect(formatRupiah(114000)).toBe("Rp114.000");
  });
});

describe("outbox / sync", () => {
  const op = (uuid: string, at: string): OutboxOp => ({ type: "delivery.create", clientUuid: uuid, createdAt: at, deviceId: "d1", payload: {} });
  test("replay berurutan & dedupe UUID yang sudah diterapkan", () => {
    const ops = [op("b", "2026-12-03T10:00:00Z"), op("a", "2026-12-03T09:00:00Z"), op("b", "2026-12-03T10:00:00Z")];
    expect(sortOutbox(ops).map((o) => o.clientUuid)).toEqual(["a", "b", "b"]);
    const { fresh, duplicates } = dedupeOutbox(sortOutbox(ops), new Set(["b"]));
    expect(fresh.map((o) => o.clientUuid)).toEqual(["a"]);
    expect(duplicates.length).toBe(2);
  });
  test("konflik: pengantaran terverifikasi tidak pernah ditimpa yang belum terverifikasi", () => {
    expect(resolveConflict({ serverVerified: true, serverUpdatedAt: "2026-12-03T09:00:00Z", incomingVerified: false, incomingUpdatedAt: "2026-12-03T10:00:00Z" })).toBe("keep-server");
    expect(resolveConflict({ serverVerified: false, serverUpdatedAt: "2026-12-03T09:00:00Z", incomingVerified: true, incomingUpdatedAt: "2026-12-03T10:00:00Z" })).toBe("apply-incoming");
    expect(resolveConflict({ serverVerified: false, serverUpdatedAt: "2026-12-03T10:00:00Z", incomingVerified: false, incomingUpdatedAt: "2026-12-03T09:00:00Z" })).toBe("keep-server");
  });
});

describe("rekomendasi", () => {
  test("stok menipis + laku -> restock; stok menumpuk + sepi -> promo", () => {
    const recs = buildRecommendations(
      [{ ...PRODUCTS[0], stock: 3 }, { ...PRODUCTS[1], stock: 40 }, PRODUCTS[4] ],
      { "galon-isi-ulang-19l": 90, "galon-baru-isi-19l": 1 },
      ["Bu Siti"],
    );
    expect(recs.some((r) => r.kind === "restock" && r.title.includes("Galon Isi Ulang"))).toBe(true);
    expect(recs.some((r) => r.kind === "promo")).toBe(true);
    expect(recs.some((r) => r.kind === "bundle")).toBe(true);
    expect(recs.some((r) => r.kind === "loyalty")).toBe(true);
  });
});
