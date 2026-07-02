import { prisma } from "@/lib/db";
import { SyncButton } from "@/components/SyncButton";
import { listProviders } from "@/providers/registry";

export const dynamic = "force-dynamic";

export default async function AdminSync() {
  const logs = await prisma.eventLog.findMany({ orderBy: { createdAt: "desc" }, take: 50 });
  const providers = listProviders();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl font-bold">Sync &amp; logs</h2>
        <SyncButton />
      </div>

      <div className="card p-5">
        <h3 className="font-semibold">Connected providers</h3>
        <ul className="mt-2 space-y-1 text-sm">
          {providers.map((p) => (
            <li key={p.id} className="flex justify-between">
              <span>{p.displayName}</span>
              <code className="font-mono text-muted">{p.id}</code>
            </li>
          ))}
        </ul>
      </div>

      <div className="card p-5">
        <h3 className="font-semibold">Event log</h3>
        <div className="mt-3 space-y-1 font-mono text-xs">
          {logs.map((l) => (
            <div key={l.id} className="flex gap-3">
              <span className="text-muted">{new Date(l.createdAt).toLocaleTimeString()}</span>
              <span className={l.level === "error" ? "text-red-400" : l.level === "warn" ? "text-yellow-400" : "text-muted"}>
                [{l.scope}:{l.level}]
              </span>
              <span className="text-white/90">{l.message}</span>
            </div>
          ))}
          {logs.length === 0 && <p className="text-muted">No events yet.</p>}
        </div>
      </div>
    </div>
  );
}
