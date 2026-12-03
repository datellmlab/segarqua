import { NextResponse } from "next/server";
import { getStore } from "@/lib/db/store";
import { adminGuard } from "@/lib/auth";
import { buildRecommendations } from "@/lib/recommendations";
export async function GET(req: Request) {
  const guard = adminGuard(req); if (guard) return guard;
  const store = getStore();
  const sold: Record<string, number> = {};
  for (const o of store.orders) for (const i of o.items) sold[i.slug] = (sold[i.slug] ?? 0) + i.qty;
  const byCustomer = new Map<string, number>();
  for (const o of store.orders) byCustomer.set(o.customerName, (byCustomer.get(o.customerName) ?? 0) + 1);
  const repeat = [...byCustomer.entries()].filter(([, n]) => n > 1).map(([n]) => n);
  return NextResponse.json({ recommendations: buildRecommendations(store.products, sold, repeat) });
}
