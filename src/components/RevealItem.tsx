"use client";
import { useState } from "react";

type Props = {
  itemType: string;
  // For keys/tokens we fetch the value on demand (one-time reveal).
  revealEndpoint?: string;   // e.g. /api/... (optional; here we pass value directly for keys already revealed)
  value?: string | null;     // license key / token if already revealed server-side
  downloadUrl?: string | null; // signed /api/download/<token> link
  accessUrl?: string | null;
};

export function RevealItem({ itemType, value, downloadUrl, accessUrl }: Props) {
  const [shown, setShown] = useState(false);
  const [copied, setCopied] = useState(false);

  if (itemType === "DOWNLOAD" && downloadUrl) {
    return (
      <a href={downloadUrl} className="btn-primary">
        Download file
      </a>
    );
  }
  if (itemType === "ACCESS_URL" && accessUrl) {
    return (
      <a href={accessUrl} target="_blank" rel="noreferrer" className="btn-primary">
        Open access link
      </a>
    );
  }

  // LICENSE_KEY / ACCESS_TOKEN: one-time reveal
  return (
    <div className="space-y-2">
      {!shown ? (
        <button className="btn-ghost" onClick={() => setShown(true)}>
          Reveal {itemType === "ACCESS_TOKEN" ? "token" : "key"}
        </button>
      ) : (
        <div className="flex items-center gap-2">
          <code className="rounded-lg bg-ink px-3 py-2 font-mono text-mint">{value ?? "—"}</code>
          <button
            className="btn-ghost py-2"
            onClick={() => {
              if (value) navigator.clipboard.writeText(value);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
          >
            {copied ? "Copied ✓" : "Copy"}
          </button>
        </div>
      )}
      <p className="text-xs text-muted">Keep this safe — treat it like a password.</p>
    </div>
  );
}
