"use client";
import "../../content-admin.css";
import { useCallback, useEffect, useState } from "react";

type Post={id:string;title:string;slug:string;summary:string;content:string;kind:"news"|"announcement"|"update";status:"draft"|"published";image_url:string;link_url:string;published_at:string;};
const blank:Omit<Post,"id">={title:"",slug:"",summary:"",content:"",kind:"news",status:"draft",image_url:"",link_url:"",published_at:new Date().toISOString().slice(0,16)};
const slugify=(value:string)=>value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const date=(value:string)=>new Date(value).toLocaleString("pt-BR");
export default function ContentAdminPage(){
 const [posts,setPosts]=useState<Post[]>([]);
 const [form,setForm]=useState<Omit<Post,"id">>(blank);
 const [editing,setEditing]=useState("");
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const [message,setMessage]=useState("");
 const load=useCallback(async()=>{setBusy(true);setError("");try{const r=await fetch("/api/admin/content",{cache:"no-store"});const j=await r.json();if(r.status===401){setError("Sua sessão administrativa expirou. Entre novamente pelo painel principal.");return;}if(!r.ok)throw new Error(j.error||"Não foi possível carregar o conteúdo.");setPosts(j.posts||[]);}catch(e){setError(e instanceof Error?e.message:"Falha de conexão.");}finally{setBusy(false);}},[]);
 useEffect(()=>{void load();},[load]);
 function update<K extends keyof Omit<Post,"id">>(key:K,value:Omit<Post,"id">[K]){setForm(old=>({...old,[key]:value}));}
 function edit(post?:Post){if(!post){setEditing("");setForm({...blank,published_at:new Date().toISOString().slice(0,16)});return;}setEditing(post.id);setForm({...post,published_at:new Date(post.published_at).toISOString().slice(0,16)});window.scrollTo({top:0,behavior:"smooth"});}
 async function upload(file?:File){if(!file)return;setBusy(true);setError("");try{const fd=new FormData();fd.set("file",file);const r=await fetch("/api/admin/content",{method:"POST",body:fd});const j=await r.json();if(!r.ok)throw new Error(j.error||"Falha ao enviar imagem.");update("image_url",j.url);setMessage("Imagem enviada para o armazenamento do site.");}catch(e){setError(e instanceof Error?e.message:"Falha no envio.");}finally{setBusy(false);}}
 async function save(e:React.FormEvent){e.preventDefault();setBusy(true);setError("");setMessage("");try{const r=await fetch("/api/admin/content",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"save",id:editing||undefined,...form,published_at:new Date(form.published_at).toISOString()})});const j=await r.json();if(!r.ok)throw new Error(j.error||"Não foi possível salvar.");setMessage(form.status==="published"?"Publicação salva e publicada.":"Rascunho salvo.");edit();await load();}catch(e){setError(e instanceof Error?e.message:"Falha ao salvar.");}finally{setBusy(false);}}
 async function remove(id:string){if(!window.confirm("Excluir esta publicação permanentemente?"))return;setBusy(true);setError("");try{const r=await fetch("/api/admin/content",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"delete",id})});const j=await r.json();if(!r.ok)throw new Error(j.error||"Não foi possível excluir.");setPosts(old=>old.filter(p=>p.id!==id));if(editing===id)edit();setMessage("Publicação excluída.");}catch(e){setError(e instanceof Error?e.message:"Falha ao excluir.");}finally{setBusy(false);}}
 return <main className="content-admin"><header className="content-admin-head"><div><a href="/admin">← Voltar ao painel</a><small>GINGA PATCH 2K27 / ADMINISTRAÇÃO</small><h1>Gerenciador de <em>conteúdo</em></h1><p>Publique novidades, anúncios e atualizações que aparecem automaticamente na página inicial.</p></div><button onClick={()=>void load()} disabled={busy}>↻ Atualizar</button></header>
 {error&&<p className="content-alert error">{error}</p>}{message&&<p className="content-alert success">{message}</p>}
 <div className="content-admin-grid"><form className="content-editor" onSubmit={save}><div className="content-editor-title"><div><small>{editing?"EDITANDO PUBLICAÇÃO":"NOVA PUBLICAÇÃO"}</small><h2>{editing?"Editar conteúdo":"Criar conteúdo"}</h2></div>{editing&&<button type="button" className="content-secondary" onClick={()=>edit()}>Novo</button>}</div>
 <label>Título<input required maxLength={140} value={form.title} onChange={e=>{update("title",e.target.value);if(!editing)update("slug",slugify(e.target.value));}} placeholder="Ex.: Atualização da temporada 2K27"/></label>
 <label>Endereço (slug)<input required maxLength={160} value={form.slug} onChange={e=>update("slug",slugify(e.target.value))} placeholder="atualizacao-temporada-2k27"/></label>
 <label>Resumo<textarea rows={2} maxLength={280} value={form.summary} onChange={e=>update("summary",e.target.value)} placeholder="Texto curto para o cartão da página inicial."/></label>
 <label>Conteúdo<textarea required rows={7} maxLength={12000} value={form.content} onChange={e=>update("content",e.target.value)} placeholder="Escreva os detalhes da publicação..."/></label>
 <div className="content-fields-two"><label>Categoria<select value={form.kind} onChange={e=>update("kind",e.target.value as Post["kind"])}><option value="news">Novidade</option><option value="announcement">Anúncio</option><option value="update">Atualização do patch</option></select></label><label>Status<select value={form.status} onChange={e=>update("status",e.target.value as Post["status"])}><option value="draft">Rascunho</option><option value="published">Publicado</option></select></label></div>
 <label>Data de publicação<input type="datetime-local" value={form.published_at} onChange={e=>update("published_at",e.target.value)}/></label>
 <label>Imagem da publicação<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>void upload(e.target.files?.[0])}/><small>PNG, JPG ou WEBP · até 8 MB. Também pode colar uma URL abaixo.</small></label>
 <label>URL da imagem<input type="url" value={form.image_url} onChange={e=>update("image_url",e.target.value)} placeholder="https://..."/></label>
 <label>Link opcional<input type="url" value={form.link_url} onChange={e=>update("link_url",e.target.value)} placeholder="https://..."/></label>
 <div className="content-editor-actions"><button className="content-primary" disabled={busy}>{busy?"SALVANDO...":editing?"SALVAR ALTERAÇÕES":"SALVAR PUBLICAÇÃO"}</button><button type="button" className="content-secondary" onClick={()=>edit()}>Limpar</button></div>
 </form>
 <section className="content-list"><div className="content-list-head"><div><small>PUBLICAÇÕES CADASTRADAS</small><h2>Conteúdo do site</h2></div><b>{posts.length}</b></div>
 {posts.map(post=><article className="content-item" key={post.id}>{post.image_url&&<img src={post.image_url} alt=""/>}<div className="content-item-body"><div className="content-item-meta"><span>{post.kind==="news"?"NOVIDADE":post.kind==="announcement"?"ANÚNCIO":"ATUALIZAÇÃO"}</span><b className={post.status}>{post.status==="published"?"PUBLICADO":"RASCUNHO"}</b></div><h3>{post.title}</h3><p>{post.summary||post.content.slice(0,130)}</p><small>{date(post.published_at)}</small><div className="content-item-actions"><button onClick={()=>edit(post)}>Editar</button><button onClick={()=>void remove(post.id)} disabled={busy}>Excluir</button></div></div></article>)}
 {!posts.length&&<div className="content-empty">{busy?"Carregando publicações...":"Ainda não há publicações. Crie a primeira novidade ao lado."}</div>}
 </section></div></main>;
}
