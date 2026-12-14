"use client";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

function makeSlug(name) {
  return (
    name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") +
    "-" +
    Math.random().toString(36).slice(2, 6)
  );
}

const emptyForm = {
  name: "", category_id: "", price: "", sale_price: "",
  description: "", sizes: "", colour: "", stock: "",
  is_featured: false, is_new: true,
};

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [files, setFiles] = useState([]);
  const [fileKey, setFileKey] = useState(0);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    const { data: p } = await supabase
      .from("products")
      .select("*, product_variants(*), categories(name)")
      .order("created_at", { ascending: false });
    const { data: c } = await supabase.from("categories").select("*").order("sort_order");
    setProducts(p || []);
    setCategories(c || []);
  }

  useEffect(() => { load(); }, []);

  function set(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function addProduct(e) {
    e.preventDefault();
    setMsg("");
    const price = Number(form.price);
    if (!form.name.trim() || !price || price <= 0) {
      setMsg("Please enter a product name and a price.");
      return;
    }
    if (files.length === 0) {
      setMsg("Please add at least one photo.");
      return;
    }
    setBusy(true);
    try {
      const slug = makeSlug(form.name);
      const urls = [];
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        if (f.size > 10 * 1024 * 1024) throw new Error(f.name + " is bigger than 10MB.");
        const ext = (f.name.split(".").pop() || "jpg").toLowerCase();
        const path = slug + "-" + i + "." + ext;
        const { error } = await supabase.storage
          .from("product-images")
          .upload(path, f, { contentType: f.type });
        if (error) throw error;
        urls.push(supabase.storage.from("product-images").getPublicUrl(path).data.publicUrl);
      }
      const { data: prod, error: pe } = await supabase
        .from("products")
        .insert({
          name: form.name.trim(),
          slug,
          description: form.description,
          price,
          sale_price: form.sale_price ? Number(form.sale_price) : null,
          category_id: form.category_id || null,
          images: urls,
          is_featured: form.is_featured,
          is_new: form.is_new,
          is_active: true,
        })
        .select()
        .single();
      if (pe) throw pe;

      const sizes = form.sizes.split(",").map((s) => s.trim()).filter(Boolean);
      const list = sizes.length ? sizes : ["One size"];
      const rows = list.map((size) => ({
        product_id: prod.id,
        size,
        colour: form.colour.trim(),
        stock: Number(form.stock) || 0,
      }));
      const { error: ve } = await supabase.from("product_variants").insert(rows);
      if (ve) throw ve;

      setForm(emptyForm);
      setFiles([]);
      setFileKey((k) => k + 1);
      setMsg("Product added.");
      load();
    } catch (err) {
      setMsg("Something went wrong: " + err.message);
    }
    setBusy(false);
  }

  async function update(id, fields) {
    const { error } = await supabase.from("products").update(fields).eq("id", id);
    setMsg(error ? "Could not save: " + error.message : "Saved.");
    load();
  }

  async function saveStock(v, value) {
    const stock = Math.max(0, Math.floor(Number(value) || 0));
    if (stock === v.stock) return;
    const { error } = await supabase.from("product_variants").update({ stock }).eq("id", v.id);
    setMsg(error ? "Could not save: " + error.message : "Stock saved.");
    load();
  }

  async function remove(p) {
    if (!confirm('Delete "' + p.name + '"? This cannot be undone.')) return;
    const { error } = await supabase.from("products").delete().eq("id", p.id);
    setMsg(error ? "Could not delete: " + error.message : "Product deleted.");
    load();
  }

  return (
    <div>
      {msg && <div className="msg">{msg}</div>}

      <form className="card" onSubmit={addProduct}>
        <h2>Add a product</h2>

        <label>Product name</label>
        <input value={form.name} onChange={(e) => set("name", e.target.value)} />

        <label>Category</label>
        <select value={form.category_id} onChange={(e) => set("category_id", e.target.value)}>
          <option value="">Choose a category</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>

        <div className="row">
          <div>
            <label>Price (₦)</label>
            <input type="number" min="0" value={form.price} onChange={(e) => set("price", e.target.value)} />
          </div>
          <div>
            <label>Sale price (₦, optional)</label>
            <input type="number" min="0" value={form.sale_price} onChange={(e) => set("sale_price", e.target.value)} />
          </div>
        </div>

        <label>Description</label>
        <textarea rows="3" value={form.description} onChange={(e) => set("description", e.target.value)} />

        <label>Sizes (separate with commas, e.g. S, M, L, XL)</label>
        <input value={form.sizes} onChange={(e) => set("sizes", e.target.value)} />

        <div className="row">
          <div>
            <label>Colour (optional)</label>
            <input value={form.colour} onChange={(e) => set("colour", e.target.value)} />
          </div>
          <div>
            <label>Stock for each size</label>
            <input type="number" min="0" value={form.stock} onChange={(e) => set("stock", e.target.value)} />
          </div>
        </div>

        <label>Photos (you can pick several)</label>
        <input
          key={fileKey}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={(e) => setFiles(Array.from(e.target.files))}
        />

        <label className="check">
          <input type="checkbox" checked={form.is_new} onChange={(e) => set("is_new", e.target.checked)} />
          Mark as new arrival
        </label>
        <label className="check">
          <input type="checkbox" checked={form.is_featured} onChange={(e) => set("is_featured", e.target.checked)} />
          Mark as featured
        </label>

        <p style={{ marginTop: 16 }}>
          <button className="btn" disabled={busy}>{busy ? "Uploading..." : "Add product"}</button>
        </p>
      </form>

      <h2>Your products ({products.length})</h2>
      {products.length === 0 && <p>No products yet. Add your first one above.</p>}

      {products.map((p) => (
        <div className="card" key={p.id}>
          <div className="prod">
            <img src={p.images && p.images[0]} alt={p.name} />
            <div className="prod-info">
              <strong>{p.name}</strong>
              <div className="muted">
                {p.categories ? p.categories.name : "No category"} · {p.is_active ? "Visible" : "Hidden"}
              </div>
              <div className="row">
                <div>
                  <label>Price (₦)</label>
                  <input
                    type="number"
                    min="0"
                    key={p.id + "-" + p.price}
                    defaultValue={p.price}
                    onBlur={(e) => {
                      const v = Number(e.target.value);
                      if (v > 0 && v !== Number(p.price)) update(p.id, { price: v });
                    }}
                  />
                </div>
                <div>
                  <label>Sale price (₦)</label>
                  <input
                    type="number"
                    min="0"
                    key={p.id + "-sale-" + p.sale_price}
                    defaultValue={p.sale_price || ""}
                    onBlur={(e) => {
                      const v = e.target.value === "" ? null : Number(e.target.value);
                      if (v !== (p.sale_price === null ? null : Number(p.sale_price))) {
                        update(p.id, { sale_price: v });
                      }
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          <label>Stock</label>
          {(p.product_variants || []).map((v) => (
            <div className="stock-row" key={v.id + "-" + v.stock}>
              <span style={{ minWidth: 100 }}>
                {v.size}{v.colour ? " · " + v.colour : ""}
              </span>
              <input
                type="number"
                min="0"
                defaultValue={v.stock}
                onBlur={(e) => saveStock(v, e.target.value)}
              />
            </div>
          ))}

          <label className="check">
            <input type="checkbox" checked={p.is_new} onChange={(e) => update(p.id, { is_new: e.target.checked })} />
            New arrival
          </label>
          <label className="check">
            <input type="checkbox" checked={p.is_featured} onChange={(e) => update(p.id, { is_featured: e.target.checked })} />
            Featured
          </label>

          <p style={{ marginTop: 16, display: "flex", gap: 8 }}>
            <button className="btn ghost" onClick={() => update(p.id, { is_active: !p.is_active })}>
              {p.is_active ? "Hide from shop" : "Show in shop"}
            </button>
            <button className="btn danger" onClick={() => remove(p)}>Delete</button>
          </p>
        </div>
      ))}
    </div>
  );
        }
