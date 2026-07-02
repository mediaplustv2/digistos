"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function SyncButton() {
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const router = useRouter();
  return (
    <div className="flex items-center gap-3">
      <button
        className="btn-primary"
        disabled={loading}
        onClick={async () => {
          setLoading(true);
          setMsg(null);
          const res = await fetch("/api/admin/sync", { method: "POST" });
          const data = await res.json();
          setMsg(res.ok ? `Synced ${data.imported} products.` : data.error ?? "Failed");
          setLoading(false);
          router.refresh();
        }}
      >
        {loading ? "Syncing…" : "Sync now"}
      </button>
      {msg && <span className="text-sm text-muted">{msg}</span>}
    </div>
  );
}
