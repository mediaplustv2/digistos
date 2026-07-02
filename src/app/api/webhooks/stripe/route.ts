import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/db";
import { fulfillOrder } from "@/lib/fulfillment";
import { logEvent } from "@/lib/logger";

// Stripe needs the RAW body to verify the signature, so disable body parsing.
export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const sig = req.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const raw = await req.text();

  let event;
  try {
    if (!sig || !secret) throw new Error("Missing Stripe signature/secret");
    event = stripe.webhooks.constructEvent(raw, sig, secret);
  } catch (err: any) {
    await logEvent("webhook", "error", `Stripe signature failed: ${err.message}`);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as any;
    const orderId = session.metadata?.orderId;
    if (orderId) {
      const order = await prisma.order.findUnique({ where: { id: orderId } });
      if (order && order.status === "PENDING") {
        await prisma.order.update({
          where: { id: orderId },
          data: { status: "PAID", paidAt: new Date(), paymentRef: session.payment_intent ?? session.id }
        });
        await logEvent("webhook", "info", `Order ${order.number} paid — fulfilling`);
        // Fulfill immediately. (For high volume, push to a queue instead.)
        try {
          await fulfillOrder(orderId);
        } catch (err: any) {
          await logEvent("fulfillment", "error", `fulfillOrder threw: ${err.message}`, { orderId });
        }
      }
    }
  }

  return NextResponse.json({ received: true });
}
