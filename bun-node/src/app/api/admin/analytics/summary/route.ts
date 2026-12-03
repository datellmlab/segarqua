import { NextResponse } from "next/server";
import { getStore } from "@/lib/db/store";
import { adminGuard } from "@/lib/auth";
export async function GET(req: Request) {
  const guard = adminGuard(req); if (guard) return guard;
  const store = getStore();
  const revenue = store.orders.reduce((s, o) => s + o.total, 0);
  const byCustomer = new Map<string, number>();
  for (const o of store.orders) byCustomer.set(o.customerName, (byCustomer.get(o.customerName) ?? 0) + 1);
  const repeat = [...byCustomer.values()].filter((n) => n > 1).length;
  const sold = new Map<string, { name: string; qty: number; revenue: number }>();
  for (const o of store.orders) for (const i of o.items) {
    const e = sold.get(i.slug) ?? { name: i.name, qty: 0, revenue: 0 };
    e.qty += i.qty; e.revenue += i.subtotal; sold.set(i.slug, e);
  }
  return NextResponse.json({
    totalRevenue: revenue, orderCount: store.orders.length,
    totalCustomers: byCustomer.size, repeatCustomers: repeat,
    repeatCustomerRate: byCustomer.size ? repeat / byCustomer.size : 0,
    topProducts: [...sold.values()].sort((a, b) => b.qty - a.qty).slice(0, 5),
    deliveriesToday: store.deliveries.length,
  });
}
