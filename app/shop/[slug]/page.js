import Link from "next/link";
import { notFound } from "next/navigation";
import { supabase } from "../../../lib/supabase";
import { naira } from "../../../lib/format";

export const dynamic = "force-dynamic";

export default async function ProductPage({ params }) {
  const { data: p } = await supabase
    .from("products")
    .select("*, product_variants(*), categories(name)")
    .eq("slug", params.slug)
    .maybeSingle();

  if (!p) notFound();

  const { data: settings } = await supabase
    .from("store_settings")
    .select("whatsapp")
    .eq("id", 1)
    .maybeSingle();

  const wa =
    "https://wa.me/" +
    (settings ? settings.whatsapp : "2348085094621") +
    "?text=" +
    encodeURIComponent("Hello Lamesty, I'm interested in: " + p.name);

  return (
    <main className="shop">
      <header className="topbar">
        <Link href="/" className="logo">Lamesty</Link>
        <Link href="/shop">Shop</Link>
      </header>

      <div className="gallery">
        {(p.images || []).map((src, i) => (
          <img key={i} src={src} alt={p.name + " photo " + (i + 1)} />
        ))}
      </div>

      <p className="muted">{p.categories ? p.categories.name : ""}</p>
      <h1>{p.name}</h1>
      <div className="pprice big">
        {p.sale_price ? (
          <>
            {naira(p.sale_price)} <s>{naira(p.price)}</s>
          </>
        ) : (
          naira(p.price)
        )}
      </div>

      {p.description && <p className="desc">{p.description}</p>}

      <h3>Sizes</h3>
      <div className="sizes">
        {(p.product_variants || []).map((v) => (
          <span key={v.id} className={v.stock > 0 ? "size" : "size out"}>
            {v.size}
            {v.colour ? " · " + v.colour : ""}
          </span>
        ))}
      </div>

      <p>
        <a className="btn" href={wa} target="_blank" rel="noopener noreferrer">
          Order on WhatsApp
        </a>
      </p>
      <p className="muted">Online cart and checkout are coming next.</p>
    </main>
  );
}
