const items = [
  { icon: "⚡", title: "Instant delivery", desc: "Items arrive the moment your payment clears." },
  { icon: "🔒", title: "Secure checkout", desc: "Stripe-encrypted payments. We never store cards." },
  { icon: "🔁", title: "Re-download anytime", desc: "Your keys & files live safely in your account." },
  { icon: "🛟", title: "Delivery guarantee", desc: "If a key fails, we auto-retry and re-issue." }
];
export function TrustBadges() {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {items.map((i) => (
        <div key={i.title} className="card p-4">
          <div className="text-2xl">{i.icon}</div>
          <p className="mt-2 font-semibold">{i.title}</p>
          <p className="text-sm text-muted">{i.desc}</p>
        </div>
      ))}
    </div>
  );
}
