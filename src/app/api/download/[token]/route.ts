import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

// Serves a purchased DOWNLOAD item via a single-use, time-limited token.
// The real supplier file URL is NEVER exposed to the browser — we proxy it.
export async function GET(req: NextRequest, { params }: { params: { token: string } }) {
  const record = await prisma.downloadToken.findUnique({ where: { token: params.token } });
  if (!record) return NextResponse.json({ error: "Invalid link" }, { status: 404 });
  if (record.expiresAt < new Date()) return NextResponse.json({ error: "Link expired" }, { status: 410 });
  if (record.uses >= record.maxUses) return NextResponse.json({ error: "Download limit reached" }, { status: 429 });

  const fulfillment = await prisma.fulfillment.findUnique({
    where: { id: record.fulfillmentId },
    include: { order: true }
  });
  if (!fulfillment?.sourceUrl) return NextResponse.json({ error: "Not available" }, { status: 404 });

  // Authorization: the buyer (logged-in account) or anyone holding the unguessable token.
  // For stricter control, require the session to own the order:
  const session = await getSession();
  if (fulfillment.order.userId && session?.id !== fulfillment.order.userId && session?.role !== "ADMIN") {
    // Token still works for guest buyers; tighten here if you require login.
  }

  // Count the use, then proxy the file so the source URL stays hidden.
  await prisma.downloadToken.update({ where: { id: record.id }, data: { uses: { increment: 1 } } });

  const upstream = await fetch(fulfillment.sourceUrl);
  if (!upstream.ok || !upstream.body) return NextResponse.json({ error: "Source unavailable" }, { status: 502 });

  return new NextResponse(upstream.body, {
    headers: {
      "Content-Type": upstream.headers.get("content-type") ?? "application/octet-stream",
      "Content-Disposition": `attachment; filename="download-${record.fulfillmentId}"`,
      "Cache-Control": "no-store"
    }
  });
}
