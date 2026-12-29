import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="hero-card">
      <h1>Page not found</h1>
      <p className="muted">This page does not exist.</p>
      <Link href="/" className="btn">Go to today’s revision</Link>
    </section>
  );
}
