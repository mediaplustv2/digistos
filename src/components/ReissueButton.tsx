"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function ReissueButton({ fulfillmentId }: { fulfillmentId: string }) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  return (
    <button
      className="btn-ghost py-2 text-sm"
      disabled={loading}
      onClick={async () => {
        setLoading(true);
        await fetch("/api/admin/reissue", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fulfillmentId })
        });
        setLoading(false);
        router.refresh();
      }}
    >
      {loading ? "Re-issuing…" : "Re-issue"}
    </button>
  );
}
