// Seed the database with an admin user, a default pricing rule, and
// a few demo products so the storefront isn't empty before you connect
// a real supplier. Run with:  npm run db:seed
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // Admin user
  const email = process.env.ADMIN_EMAIL ?? "admin@example.com";
  const password = process.env.ADMIN_PASSWORD ?? "changeme123";
  await prisma.user.upsert({
    where: { email },
    update: { role: "ADMIN" },
    create: { email, role: "ADMIN", name: "Store Admin", passwordHash: await bcrypt.hash(password, 12) }
  });
  console.log(`Admin: ${email}`);

  // Default global pricing rule: 25% markup, round to .99
  const rules = await prisma.pricingRule.count();
  if (rules === 0) {
    await prisma.pricingRule.create({
      data: { markupType: "PERCENT", markupValue: 25, roundTo: 100, priority: 0 }
    });
  }

  // Demo category + products (delete these once real sync runs)
  const cat = await prisma.category.upsert({
    where: { slug: "software" },
    update: {},
    create: { name: "Software", slug: "software" }
  });

  const demos = [
    { id: "demo-1", title: "Demo Antivirus Pro (1 Year)", cost: 1500, img: "https://picsum.photos/seed/av/800/600" },
    { id: "demo-2", title: "Demo Game Key — Galaxy Quest", cost: 2999, img: "https://picsum.photos/seed/game/800/600" },
    { id: "demo-3", title: "Demo Office Suite Lifetime", cost: 3999, img: "https://picsum.photos/seed/office/800/600" }
  ];
  for (const d of demos) {
    const sell = Math.ceil((d.cost * 1.25) / 100) * 100 - 1;
    const p = await prisma.product.upsert({
      where: { providerId_providerProductId: { providerId: "demo", providerProductId: d.id } },
      update: {},
      create: {
        slug: d.id,
        title: d.title,
        description:
          "This is a demo product seeded locally. Connect a real supplier adapter and run a sync to replace it with live catalog data.",
        imageUrl: d.img,
        galleryJson: [d.img],
        categoryId: cat.id,
        providerId: "demo",
        providerProductId: d.id,
        costPrice: d.cost,
        sellPrice: sell
      }
    });
    await prisma.variant.upsert({
      where: { productId_providerVariantId: { productId: p.id, providerVariantId: "standard" } },
      update: {},
      create: {
        productId: p.id,
        providerVariantId: "standard",
        name: "Standard",
        costPrice: d.cost,
        sellPrice: sell,
        available: true
      }
    });
  }
  console.log("Seeded demo products.");
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
