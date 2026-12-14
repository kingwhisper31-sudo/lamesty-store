"use client";
import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import AdminProducts from "../../components/AdminProducts";

function AdminBank() {
  const [f, setF] = useState({ bank_name: "", account_name: "", account_number: "" });
  const [msg, setMsg] = useState("");

  useEffect(() => {
    supabase
      .from("bank_details")
      .select("*")
      .eq("id", 1)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setF(data);
      });
  }, []);

  async function save(e) {
    e.preventDefault();
    if (!/^\d{10}$/.test(f.account_number)) {
      setMsg("The account number must be exactly 10 digits.");
      return;
    }
    if (!f.bank_name.trim() || !f.account_name.trim()) {
      setMsg("Please fill in the bank name and the account name.");
      return;
    }
    const { error } = await supabase
      .from("bank_details")
      .update({
        bank_name: f.bank_name.trim(),
        account_name: f.account_name.trim(),
        account_number: f.account_number,
      })
      .eq("id", 1);
    setMsg(error ? "Could not save: " + error.message : "Bank details saved.");
  }

  return (
    <form className="card" onSubmit={save}>
      <h2>Bank account for customer payments</h2>
      <p className="muted">Customers will see these details after they place an order. Check them carefully.</p>
      {msg && <div className="msg">{msg}</div>}

      <label>Bank name</label>
      <input value={f.bank_name} onChange={(e) => setF({ ...f, bank_name: e.target.value })} />

      <label>Account name</label>
      <input value={f.account_name} onChange={(e) => setF({ ...f, account_name: e.target.value })} />

      <label>Account number (10 digits)</label>
      <input
        inputMode="numeric"
        maxLength={10}
        value={f.account_number}
        onChange={(e) => setF({ ...f, account_number: e.target.value.replace(/\D/g, "") })}
      />

      <p style={{ marginTop: 16 }}>
        <button className="btn">Save bank details</button>
      </p>
    </form>
  );
}

export default function AdminPage() {
  const [session, setSession] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [tab, setTab] = useState("products");

  async function checkAdmin(s) {
    setSession(s);
    if (!s) {
      setIsAdmin(false);
      setLoading(false);
      return;
    }
    const { data, error: adminError } = await supabase
      .from("admins")
      .select("user_id")
      .eq("user_id", s.user.id)
      .maybeSingle();
    if (adminError) setError(adminError.message);
    setIsAdmin(!!data);
    setLoading(false);
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => checkAdmin(data.session));
  }, []);

  async function login(e) {
    e.preventDefault();
    setError("");
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setError("Wrong email or password.");
      return;
    }
    setPassword("");
    checkAdmin(data.session);
  }

  async function logout() {
    await supabase.auth.signOut();
    setError("");
    checkAdmin(null);
  }

  if (loading) return <main className="admin"><p>Loading...</p></main>;

  if (!session) {
    return (
      <main className="admin">
        <h1>Lamesty Admin</h1>
        <form className="card" onSubmit={login}>
          <label>Email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <label>Password</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          {error && <div className="msg">{error}</div>}
          <p style={{ marginTop: 16 }}><button className="btn">Log in</button></p>
        </form>
      </main>
    );
  }

  if (!isAdmin) {
    return (
      <main className="admin">
        <h1>Lamesty Admin</h1>
        <div className="msg">This account is not allowed to manage the store.</div>
        {error && <div className="msg">{error}</div>}
        <p className="muted">Signed in as: {session.user.email}</p>
        <button className="btn ghost" onClick={logout}>Log out</button>
      </main>
    );
  }

  return (
    <main className="admin">
      <h1>Lamesty Admin</h1>
      <div className="tabs">
        <button className={tab === "products" ? "btn" : "btn ghost"} onClick={() => setTab("products")}>Products</button>
        <button className={tab === "bank" ? "btn" : "btn ghost"} onClick={() => setTab("bank")}>Bank account</button>
        <button className="btn ghost" onClick={logout}>Log out</button>
      </div>
      {tab === "products" ? <AdminProducts /> : <AdminBank />}
    </main>
  );
                                         }
