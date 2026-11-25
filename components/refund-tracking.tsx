"use client";
import { useCallback, useEffect, useState } from "react";

type Result = { id:string; status:string; customer_update:string|null; created_at:string; updated_at:string|null; product_name?:string; reason?:string; description?:string };
const reasonLabels:Record<string,string>={compatibility:"Requisitos publicados incorretos ou incompatibilidade apesar de atender aos requisitos",wrong_platform:"Plataforma diferente",not_delivered:"Pagamento confirmado, mas não recebi",defective:"Arquivo corrompido ou defeito",different_offer:"Produto diferente do anunciado",withdrawal:"Direito de arrependimento",service:"Problema na instalação / serviço",other:"Outro motivo"};\nconst labels:Record<string,string>={received:"Solicitação recebida",under_review:"Em análise",need_more_info:"Aguardando suas informações",approved:"Solicitação aprovada",denied:"Solicitação não aprovada",closed:"Solicitação encerrada"};
const STORAGE_KEY="ginga_pes_refund_ids";
export default function RefundTracking(){
 const [results,setResults]=useState<Result[]>([]);
 const [error,setError]=useState("");
 const [busy,setBusy]=useState(true);
 const load=useCallback(async()=>{
  setBusy(true);setError("");
  try{
   const ids=JSON.parse(localStorage.getItem(STORAGE_KEY)||"[]");
   if(!Array.isArray(ids)||!ids.length){setResults([]);return;}
   const response=await fetch("/api/refund-status",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({ids})});
   const data=await response.json();
   if(!response.ok)throw new Error(data.error||"Não foi possível carregar suas solicitações.");
   setResults(Array.isArray(data.requests)?data.requests:[]);
  }catch(err){setError(err instanceof Error?err.message:"Falha ao consultar.");}
  finally{setBusy(false);}
 },[]);
 useEffect(()=>{void load();},[load]);
 return <section className="section tab-page"><small className="eyebrow">PÓS-VENDA / ÁREA DO CLIENTE</small><h2>ACOMPANHE SUA <em>SOLICITAÇÃO</em></h2><p className="lead">As solicitações enviadas neste dispositivo aparecem automaticamente aqui. Consulte o status e as mensagens da equipe.</p><button type="button" className="checkout-btn" onClick={()=>void load()} disabled={busy}>{busy?"ATUALIZANDO...":"ATUALIZAR SOLICITAÇÕES ↻"}</button>{error&&<p className="refund-result" role="alert">{error}</p>}{busy&&!results.length&&<p className="admin-empty">Carregando suas solicitações...</p>}{!busy&&!results.length&&!error&&<p className="admin-empty">Nenhuma solicitação vinculada a este dispositivo ainda. Envie o formulário de reembolso e ela aparecerá aqui automaticamente.</p>}{results.map(result=><div className="status-panel" style={{marginTop:24}} key={result.id}><span className="status-icon">↻</span><div><b>{labels[result.status]||"Solicitação atualizada"}</b>{result.product_name&&<p>Produto: {result.product_name}</p>}{result.reason&&<p><b>Motivo informado:</b> {reasonLabels[result.reason]||result.reason}</p>}{result.description&&<p><b>Descrição:</b> {result.description}</p>}<p>Enviada em: {new Date(result.created_at).toLocaleString("pt-BR")}</p>{result.updated_at&&<p>Última atualização: {new Date(result.updated_at).toLocaleString("pt-BR")}</p>}{result.status==="need_more_info"&&<p>A equipe precisa de informações adicionais. Consulte a mensagem abaixo.</p>}{result.customer_update&&<div className="admin-notice" style={{marginTop:12}}><b>Mensagem da equipe</b><p>{result.customer_update}</p></div>}{result.status==="denied"&&!result.customer_update&&<p className="refund-result">A equipe ainda não cadastrou a justificativa desta decisão. Atualize esta página mais tarde.</p>}</div></div>)}</section>;
}
