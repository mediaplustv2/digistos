import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

// GET /api/products?q=&category=  -> public product JSON (no secrets)
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") ?? undefined;
  const category = searchParams.get("category") ?? undefined;

  const products = await prisma.product.findMany({
    where: {
      active: true,
      ...(q ? { title: { contains: q, mode: "insensitive" } } : {}),
      ...(category ? { category: { slug: category } } : {})
    },
    select: { id: true, slug: true, title: true, imageUrl: true, sellPrice: true, currency: true },
    take: 60
  });
  return NextResponse.json({ products });
}
