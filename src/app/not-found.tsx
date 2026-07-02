import Link from "next/link";
export default function NotFound() {
  return (
    <div className="mx-auto max-w-md px-6 py-24 text-center">
      <h1 className="font-display text-4xl font-bold">404</h1>
      <p className="mt-2 text-muted">That page wandered off.</p>
      <Link href="/" className="btn-primary mt-6">Back to store</Link>
    </div>
  );
}
