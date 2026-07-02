import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { hashPassword, verifyPassword, createSession, clearSession } from "@/lib/auth";

const Body = z.object({
  action: z.enum(["register", "login", "logout"]),
  email: z.string().email().optional(),
  password: z.string().min(8).optional(),
  name: z.string().optional()
});

export async function POST(req: NextRequest) {
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const { action, email, password, name } = parsed.data;

  if (action === "logout") {
    clearSession();
    return NextResponse.json({ ok: true });
  }
  if (!email || !password) return NextResponse.json({ error: "Email and password required" }, { status: 400 });

  if (action === "register") {
    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) return NextResponse.json({ error: "Email already registered" }, { status: 409 });
    const user = await prisma.user.create({
      data: { email, name, passwordHash: await hashPassword(password) }
    });
    await createSession({ id: user.id, email: user.email, role: "CUSTOMER" });
    return NextResponse.json({ ok: true });
  }

  // login
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
  }
  await createSession({ id: user.id, email: user.email, role: user.role as any });
  return NextResponse.json({ ok: true });
}
