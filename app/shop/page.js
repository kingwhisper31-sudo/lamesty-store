import Link from "next/link";
import { supabase } from "../../lib/supabase";
import { naira } from "../../lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Shop | Lamesty Timeless Fashion" };

export default async function Shop({ searchParams }) {
  const { data: categories } = await supabase
    .from("categories")
    .select("*")
    .order("sort_order");

  const active = (categories || []).find((c) => c.slug === searchParams.category);

  let query = supabase
    .from("products")
    .select("*, product_variants(stock)")
    .order("created_at", { ascending: false });

  if (active) query = query.eq("category_id", active.id);

  const { data: products, error } = await query;

  return (
    <main className="shop">
      <header className="topbar">
        <Link href="/" className="logo">Lamesty</Link>
        <Link href="/shop">Shop</Link>
      </header>

      <h1>{active ? active.name : "Shop all"}</h1>

      <nav className="chips">
        <Link href="/shop" className={!active ? "chip on" : "chip"}>All</Link>
        {(categories || []).map((c) => (
          <Link
            key={c.id}
            href={"/shop?category=" + c.slug}
            className={active && active.id === c.id ? "chip on" : "chip"}
          >
            {c.name}
          </Link>
        ))}
      </nav>

      {error && <p className="msg">Shop error: {error.message}</p>}

      {!error && (!products || products.length === 0) && (
        <p className="muted">No products here yet. Check back soon.</p>
      )}

      <div className="grid">
        {(products || []).map((p) => {
          const total = (p.product_variants || []).reduce((s, v) => s + v.stock, 0);
          return (
            <Link href={"/shop/" + p.slug} className="pcard" key={p.id}>
              <div className="pimg">
                <img src={p.images && p.images[0]} alt={p.name} loading="lazy" />
                {total === 0 && <span className="tag">Sold out</span>}
                {total > 0 && p.is_new && <span className="tag gold">New</span>}
              </div>
              <div className="pname">{p.name}</div>
              <div className="pprice">
                {p.sale_price ? (
                  <>
                    {naira(p.sale_price)} <s>{naira(p.price)}</s>
                  </>
                ) : (
                  naira(p.price)
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </main>
  );
        }
