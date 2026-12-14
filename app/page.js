import Link from "next/link";

export default function Home() {
  return (
    <main className="hero">
      <p className="eyebrow">Abuja, Nigeria</p>
      <h1>Lamesty Timeless Fashion</h1>
      <p className="sub">Premium streetwear for men.</p>
      <Link href="/shop" className="btn">Shop now</Link>
    </main>
  );
}
