import { NextRequest, NextResponse } from "next/server";
import { getProvider } from "@/providers/registry";
import { logEvent } from "@/lib/logger";

export const runtime = "nodejs";

export async function POST(req: NextRequest, { params }: { params: { provider: string } }) {
  const raw = await req.text();
  let provider;
  try {
    provider = getProvider(params.provider);
  } catch {
    return NextResponse.json({ error: "Unknown provider" }, { status: 404 });
  }

  const headers: Record<string, string> = {};
  req.headers.forEach((v, k) => (headers[k] = v));

  if (provider.verifyWebhook && !provider.verifyWebhook(raw, headers)) {
    await logEvent("webhook", "warn", `Bad signature from ${params.provider}`);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    const event = raw ? JSON.parse(raw) : {};
    await provider.handleWebhook?.(event);
  } catch (err: any) {
    await logEvent("webhook", "error", `${params.provider} webhook error: ${err.message}`);
  }
  return NextResponse.json({ received: true });
}
