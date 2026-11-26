"use client";

import { useEffect, useState } from "react";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;
function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("O login ainda não foi configurado. Verifique as variáveis públicas do Supabase na Vercel.");
  if (!client) client = createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  return client;
}

function getAvatar(user: User) {
  const meta = user.user_metadata || {};
  return String(meta.avatar_url || meta.picture || meta.photo_url || "");
}

export default function CustomerAuth() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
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

  useEffect(() => {
    if (!user) return;
    setEmail(user.email || "");
    setUsername(String(user.user_metadata?.username || ""));
    setPhone(String(user.user_metadata?.phone_number || ""));
    if (!user.user_metadata?.username) setEditing(true);
  }, [user]);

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
          options: { data: { username: username.trim() }, emailRedirectTo: window.location.origin }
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

  async function oauth(provider: "google" | "apple") {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      const { error } = await getSupabase().auth.signInWithOAuth({
        provider,
        options: { redirectTo: window.location.origin, queryParams: provider === "google" ? { prompt: "select_account" } : undefined }
      });
      if (error) throw error;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível iniciar esse acesso. Verifique se o provedor está habilitado.");
      setBusy(false);
    }
  }

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || busy) return;
    setBusy(true);
    setMessage("");
    try {
      const supabase = getSupabase();
      const nextEmail = email.trim();
      const currentEmail = user.email || "";
      const updates: { email?: string; data: Record<string, string> } = {
        data: { ...(user.user_metadata || {}), username: username.trim(), phone_number: phone.trim() }
      };
      if (nextEmail && nextEmail !== currentEmail) updates.email = nextEmail;
      const { data, error } = await supabase.auth.updateUser(updates);
      if (error) throw error;
      if (data.user) setUser(data.user);
      setEditing(false);
      setMessage(updates.email
        ? "Perfil salvo. Para trocar o e-mail, confirme a alteração na caixa de entrada do novo endereço."
        : "Seu perfil foi atualizado com sucesso.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível salvar seu perfil.");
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
      setEditing(false);
      setMode("login");
      setMessage("Você saiu da sua conta.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível sair.");
    } finally {
      setBusy(false);
    }
  }

  const avatar = user ? getAvatar(user) : "";
  const displayName = username || String(user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email || "CLIENTE").split("@")[0];

  return <section className="section tab-page login-page">
    <div className="customer-auth-wrap">
      <div className="customer-auth-intro">
        <small className="eyebrow">GINGA PES · ÁREA DO CLIENTE</small>
        <h2>SUA CONTA.<br/><em>SEU ESPAÇO.</em></h2>
        <p>Acesse sua conta para acompanhar sua experiência na Ginga PES. Seus dados de perfil podem ser atualizados quando quiser.</p>
        <div className="customer-auth-points"><span>✓ Perfil editável</span><span>✓ Acesso protegido</span><span>✓ Seus dados em um só lugar</span></div>
      </div>
      <div className="login-card customer-auth-card">
        {user ? <>
          <div className="customer-profile-head">
            {avatar ? <img className="customer-avatar" src={avatar} alt="Foto de perfil" referrerPolicy="no-referrer"/> : <div className="customer-avatar customer-avatar-fallback">{displayName.slice(0,1).toUpperCase()}</div>}
            <div><small className="eyebrow">BEM-VINDO DE VOLTA</small><h2>OLÁ, <em>{displayName.split(" ")[0].toUpperCase()}</em></h2><p>Conta conectada com sucesso.</p></div>
          </div>
          {!editing ? <>
            <div className="customer-account-info">
              <small>NOME DE USUÁRIO</small><b>@{username || "Defina seu nome de usuário"}</b>
              <small>E-MAIL</small><b>{user.email || "Não informado"}</b>
              <small>TELEFONE</small><b>{phone || "Não informado"}</b>
              <small>STATUS</small><b className="customer-auth-status">● Conta autenticada</b>
            </div>
            <button className="checkout-btn" type="button" onClick={() => {setEditing(true);setMessage("");}}>EDITAR MEU PERFIL ↗</button>
            <button className="continue-shopping" type="button" onClick={logout} disabled={busy}>{busy ? "AGUARDE..." : "SAIR DA CONTA"}</button>
          </> : <>
            <h3 className="customer-profile-title">EDITAR PERFIL</h3>
            <form className="customer-auth-form" onSubmit={saveProfile}>
              <label>NOME DE USUÁRIO<input value={username} onChange={e=>setUsername(e.target.value)} required minLength={3} maxLength={24} pattern="[A-Za-z0-9._]+" title="Use de 3 a 24 caracteres: letras, números, ponto ou underline." placeholder="ex.: ryan_pes"/></label>
              <label>E-MAIL<input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} required maxLength={200}/></label>
              <label>TELEFONE<input type="tel" autoComplete="tel" value={phone} onChange={e=>setPhone(e.target.value)} maxLength={24} placeholder="(00) 00000-0000"/></label>
              <button className="checkout-btn" type="submit" disabled={busy}>{busy ? "SALVANDO..." : "SALVAR ALTERAÇÕES →"}</button>
            </form>
            <button className="continue-shopping" type="button" onClick={()=>{setEditing(false);setMessage("");}}>CANCELAR</button>
          </>}
        </> : <>
          <div className="login-mark">G<span>P</span></div>
          <small className="eyebrow">ÁREA DO CLIENTE</small>
          <h2>{mode === "login" ? <>ENTRE NA SUA <em>CONTA</em></> : <>CRIE SUA <em>CONTA</em></>}</h2>
          <p>{mode === "login" ? "Acesse seu espaço exclusivo na Ginga PES." : "Crie seu acesso e escolha seu nome de usuário."}</p>
          <div className="customer-oauth">
            <button type="button" onClick={()=>oauth("google")} disabled={busy}><b className="google-g">G</b> Continuar com Google</button>
            <button type="button" onClick={()=>oauth("apple")} disabled={busy}><b className="apple-mark">●</b> Continuar com Apple</button>
          </div>
          <div className="customer-auth-divider"><span>OU USE SEU E-MAIL</span></div>
          <form className="customer-auth-form" onSubmit={submit}>
            {mode === "signup" && <label>NOME DE USUÁRIO<input autoComplete="username" value={username} onChange={e=>setUsername(e.target.value)} required minLength={3} maxLength={24} pattern="[A-Za-z0-9._]+" title="Use de 3 a 24 caracteres: letras, números, ponto ou underline." placeholder="ex.: ryan_pes"/></label>}
            <label>E-MAIL<input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} required maxLength={200} placeholder="voce@email.com"/></label>
            <label>SENHA<input type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={e=>setPassword(e.target.value)} required minLength={8} maxLength={128} placeholder="Mínimo de 8 caracteres"/></label>
            <button className="checkout-btn" type="submit" disabled={busy}>{busy ? "AGUARDE..." : mode === "login" ? "ENTRAR NA CONTA →" : "CRIAR MINHA CONTA →"}</button>
          </form>
          <button className="continue-shopping" type="button" onClick={()=>{setMode(mode === "login" ? "signup" : "login");setMessage("");}}>{mode === "login" ? "AINDA NÃO TEM CONTA? CADASTRE-SE" : "JÁ TEM CONTA? ENTRE"}</button>
        </>}
        {message && <p className="customer-auth-message" role="status">{message}</p>}
        <small className="customer-auth-privacy">A autenticação é processada com segurança pelo Supabase. Nunca compartilhe sua senha.</small>
      </div>
    </div>
  </section>;
}
