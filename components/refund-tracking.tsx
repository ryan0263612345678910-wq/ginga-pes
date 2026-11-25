"use client";
import { useState } from "react";

type Result = { id:string; status:string; customer_update:string|null; created_at:string; updated_at:string|null };
const labels:Record<string,string>={received:"Solicitação recebida",under_review:"Em análise",need_more_info:"Aguardando suas informações",approved:"Solicitação aprovada",denied:"Solicitação não aprovada",closed:"Solicitação encerrada"};
const steps=["received","under_review","approved"];
export default function RefundTracking(){
 const [protocol,setProtocol]=useState("");
 const [email,setEmail]=useState("");
 const [result,setResult]=useState<Result|null>(null);
 const [error,setError]=useState("");
 const [busy,setBusy]=useState(false);
 async function search(e:React.FormEvent){e.preventDefault();setBusy(true);setError("");setResult(null);try{const r=await fetch("/api/refund-status",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({protocol:protocol.trim(),email:email.trim()})});const j=await r.json();if(!r.ok)throw new Error(j.error||"Não foi possível localizar a solicitação.");setResult(j.request);}catch(err){setError(err instanceof Error?err.message:"Falha ao consultar.");}finally{setBusy(false);}}
 const current=result?steps.indexOf(result.status):-1;
 return <section className="section tab-page"><small className="eyebrow">PÓS-VENDA / CONSULTA SEGURA</small><h2>ACOMPANHE SUA <em>SOLICITAÇÃO</em></h2><p className="lead">Consulte o andamento da análise usando o protocolo recebido após enviar o formulário e o mesmo e-mail informado no pedido.</p><form className="refund-form" onSubmit={search}><div className="refund-fields"><label className="refund-full">Protocolo<input required value={protocol} onChange={e=>setProtocol(e.target.value)} placeholder="Cole aqui o código recebido"/></label><label className="refund-full">E-mail utilizado na solicitação<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="voce@email.com"/></label></div><button className="checkout-btn" disabled={busy}>{busy?"CONSULTANDO...":"CONSULTAR ANDAMENTO →"}</button>{error&&<p className="refund-result" role="alert">{error}</p>}</form>{result&&<div className="status-panel" style={{marginTop:24}}><span className="status-icon">↻</span><div><b>{labels[result.status]||"Solicitação atualizada"}</b><p>Protocolo: {result.id}</p><p>Enviada em: {new Date(result.created_at).toLocaleString("pt-BR")}</p>{result.updated_at&&<p>Última atualização: {new Date(result.updated_at).toLocaleString("pt-BR")}</p>}{result.status==="need_more_info"&&<p>A equipe precisa de informações adicionais. Consulte a mensagem abaixo e aguarde o contato pelo canal informado.</p>}{result.customer_update&&<div className="admin-notice" style={{marginTop:12}}><b>Mensagem da equipe</b><p>{result.customer_update}</p></div>}</div></div>}</section>;
}
