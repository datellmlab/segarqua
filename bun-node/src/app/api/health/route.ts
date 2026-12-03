import { NextResponse } from "next/server";
import { usingPostgres } from "@/lib/db/store";
export const dynamic = "force-dynamic";
export async function GET() {
  return NextResponse.json({ ok: true, app: "segarqua", db: usingPostgres() ? "neon-postgres" : "memory-dev", time: new Date().toISOString() });
}
