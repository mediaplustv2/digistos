import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { stripe } from "@/lib/stripe";
import { getSession } from "@/lib/auth";
import { randomToken } from "@/lib/crypto";

// IMPORTANT: prices are ALWAYS recomputed from the database here.
// Never trust amounts sent by the browser.
const Body = z.object({
  email: z.string().email(),
  items: z.array(z.object({ variantId: z.string(), quantity: z.number().int().min(1).max(10) })).min(1)
});

export async function POST(req: NextRequest) {
  const session = await getSession();
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const { email, items } = parsed.data;

  // Load variants from DB and build trusted line items.
  const variants = await prisma.variant.findMany({
    where: { id: { in: items.map((i) => i.variantId) }, available: true },
    include: { product: true }
  });
  if (variants.length !== new Set(items.map((i) => i.variantId)).size) {
    return NextResponse.json({ error: "Some items are unavailable" }, { status: 409 });
  }

  const lines = items.map((i) => {
    const v = variants.find((x) => x.id === i.variantId)!;
    return { variant: v, quantity: i.quantity, unitPrice: v.sellPrice };
  });
  const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
  const number = "ORD-" + randomToken(4).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);

  // Create a PENDING order; payment webhook flips it to PAID and fulfills.
  const order = await prisma.order.create({
    data: {
      number,
      email,
      userId: session?.id,
      status: "PENDING",
      currency: "usd",
      subtotal,
      total: subtotal,
      paymentProvider: "stripe",
      items: {
        create: lines.map((l) => ({
          variantId: l.variant.id,
          titleSnapshot: `${l.variant.product.title} — ${l.variant.name}`,
          quantity: l.quantity,
          unitPrice: l.unitPrice
        }))
      }
    }
  });

  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  const checkout = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: email,
    line_items: lines.map((l) => ({
      quantity: l.quantity,
      price_data: {
        currency: "usd",
        unit_amount: l.unitPrice,
        product_data: { name: `${l.variant.product.title} — ${l.variant.name}` }
      }
    })),
    // No shipping: digital goods only.
    metadata: { orderId: order.id, orderNumber: number },
    success_url: `${site}/order/${order.id}?paid=1`,
    cancel_url: `${site}/cart`
  });

  await prisma.order.update({ where: { id: order.id }, data: { paymentRef: checkout.id } });
  return NextResponse.json({ url: checkout.url });
}
