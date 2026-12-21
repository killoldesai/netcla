import { isStaging } from "@/staging";
import { NextResponse } from "next/server";
import { query } from "@/db";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    await query("SELECT 1");
    return NextResponse.json({ ok: true, indexing: !isStaging() });
  } catch {
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}
