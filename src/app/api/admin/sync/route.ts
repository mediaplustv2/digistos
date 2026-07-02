import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { syncAll } from "@/lib/sync";

export async function POST() {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const count = await syncAll();
  return NextResponse.json({ ok: true, imported: count });
}
