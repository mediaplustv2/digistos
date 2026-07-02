export function Footer() {
  return (
    <footer className="mt-24 border-t border-line/60">
      <div className="mx-auto max-w-6xl px-6 py-10 text-sm text-muted">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p>© {new Date().getFullYear()} Voltkey. Instant digital delivery.</p>
          <div className="flex gap-6">
            <a href="/products" className="hover:text-white">Catalog</a>
            <a href="/account/orders" className="hover:text-white">My orders</a>
            <a href="/login" className="hover:text-white">Account</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
