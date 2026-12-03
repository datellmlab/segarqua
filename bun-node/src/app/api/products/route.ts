import { NextResponse } from "next/server";
import { getStore } from "@/lib/db/store";
export const dynamic = "force-dynamic";
export async function GET() {
  return NextResponse.json({ products: getStore().products.filter((p) => p.stock >= 0) });
}
