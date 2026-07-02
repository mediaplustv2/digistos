import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { reissue } from "@/lib/fulfillment";

export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { fulfillmentId } = await req.json();
  if (!fulfillmentId) return NextResponse.json({ error: "fulfillmentId required" }, { status: 400 });
  await reissue(fulfillmentId);
  return NextResponse.json({ ok: true });
}
