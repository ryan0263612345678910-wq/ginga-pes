"use client";

import { useEffect, useState } from "react";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;
function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("O login ainda não foi configurado. Adicione NEXT_PUBLIC_SUPABASE_ANON_KEY na Vercel.");
  if (!client) client = createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  return client;
}

export default function CustomerAuth() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    try {
      const supabase = getSupabase();
      supabase.auth.getUser().then(({ data }) => setUser(data.user));
      const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
      return () => listener.subscription.unsubscribe();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível iniciar o login.");
    }
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      const supabase = getSupabase();
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { full_name: name.trim() }, emailRedirectTo: window.location.origin }
        });
        if (error) throw error;
        if (data.session) setUser(data.user);
        else setMessage("Cadastro iniciado! Confira seu e-mail para confirmar a conta antes de entrar.");
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        setUser(data.user);
        setMessage("Login realizado com sucesso.");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível concluir. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    setBusy(true);
    try {
      const { error } = await getSupabase().auth.signOut();
      if (error) throw error;
      setUser(null);
      setMessage("Você saiu da sua conta.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível sair.");
    } finally {
      setBusy(false);
    }
  }

  return <section className="section tab-page login-page">
    <div className="login-card customer-auth-card">
      <div className="login-mark">G<span>P</span></div>
      <small className="eyebrow">ÁREA DO CLIENTE</small>
      {user ? <>
        <h2>OLÁ, <em>{String(user.user_metadata?.full_name || user.email || "CLIENTE").split(" ")[0].toUpperCase()}</em></h2>
        <p>Sua conta Ginga PES está conectada.</p>
        <div className="customer-account-info"><small>E-MAIL DA CONTA</small><b>{user.email}</b><small>STATUS</small><b className="customer-auth-status">● Conta autenticada</b></div>
        <button className="checkout-btn" onClick={logout} disabled={busy}>{busy ? "AGUARDE..." : "SAIR DA CONTA"}</button>
      </> : <>
        <h2>{mode === "login" ? <>ENTRE NA SUA <em>CONTA</em></> : <>CRIE SUA <em>CONTA</em></>}</h2>
        <p>{mode === "login" ? "Entre para acessar sua área de cliente." : "Cadastre seu e-mail para criar sua conta Ginga PES."}</p>
        <form className="customer-auth-form" onSubmit={submit}>
          {mode === "signup" && <label>NOME COMPLETO<input autoComplete="name" value={name} onChange={e => setName(e.target.value)} required maxLength={120} placeholder="Seu nome" /></label>}
          <label>E-MAIL<input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required maxLength={200} placeholder="voce@email.com" /></label>
          <label>SENHA<input type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={e => setPassword(e.target.value)} required minLength={8} maxLength={128} placeholder="Mínimo de 8 caracteres" /></label>
          <button className="checkout-btn" type="submit" disabled={busy}>{busy ? "AGUARDE..." : mode === "login" ? "ENTRAR →" : "CRIAR CONTA →"}</button>
        </form>
        <button className="continue-shopping" onClick={() => { setMode(mode === "login" ? "signup" : "login"); setMessage(""); }}>{mode === "login" ? "AINDA NÃO TEM CONTA? CADASTRE-SE" : "JÁ TEM CONTA? ENTRE"}</button>
      </>}
      {message && <p className="customer-auth-message" role="status">{message}</p>}
      <small className="customer-auth-privacy">Sua autenticação é processada pelo Supabase. Nunca compartilhe sua senha.</small>
    </div>
  </section>;
}
