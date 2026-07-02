import { NextRequest, NextResponse } from "next/server";
import { syncAll } from "@/lib/sync";

// Called on a schedule (e.g. Vercel Cron or any external scheduler).
// Protected by a shared secret so the public can't trigger it.
export async function GET(req: NextRequest) {
  const auth = req.headers.get("authorization");
  const secret = process.env.CRON_SECRET;
  // Vercel Cron sends `Authorization: Bearer <CRON_SECRET>` automatically when configured.
  if (!secret || auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const count = await syncAll();
  return NextResponse.json({ ok: true, imported: count });
}
