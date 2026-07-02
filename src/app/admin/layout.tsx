import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login?next=/admin");
  if (session.role !== "ADMIN") redirect("/");

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold">Admin</h1>
        <nav className="flex gap-5 text-sm text-white/80">
          <Link href="/admin" className="hover:text-white">Overview</Link>
          <Link href="/admin/orders" className="hover:text-white">Orders</Link>
          <Link href="/admin/products" className="hover:text-white">Products</Link>
          <Link href="/admin/sync" className="hover:text-white">Sync &amp; logs</Link>
        </nav>
      </div>
      {children}
    </div>
  );
}
