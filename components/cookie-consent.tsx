"use client";
import { useEffect, useState } from "react";

type Preferences = { necessary: true; analytics: boolean; savedAt: string };
const KEY = "ginga_pes_cookie_preferences";

export default function CookieConsent() {
 const [ready,setReady]=useState(false);
 const [visible,setVisible]=useState(false);
 const [settings,setSettings]=useState(false);
 const [analytics,setAnalytics]=useState(false);
 useEffect(()=>{
  try {
   const raw=localStorage.getItem(KEY);
   if(raw){const value=JSON.parse(raw) as Preferences;setAnalytics(value.analytics===true);}
   else setVisible(true);
  } catch {setVisible(true);}
  setReady(true);
  const open=()=>{setVisible(true);setSettings(true);};
  window.addEventListener("ginga:open-cookie-settings",open);
  return ()=>window.removeEventListener("ginga:open-cookie-settings",open);
 },[]);
 function save(allowAnalytics:boolean){
  const value:Preferences={necessary:true,analytics:allowAnalytics,savedAt:new Date().toISOString()};
  localStorage.setItem(KEY,JSON.stringify(value));
  setAnalytics(allowAnalytics);setVisible(false);setSettings(false);
 }
 if(!ready||!visible)return null;
 return <aside className="cookie-consent" role="dialog" aria-modal="false" aria-labelledby="cookie-title">
  <div className="cookie-copy"><small>PRIVACIDADE E TRANSPARÊNCIA</small><h2 id="cookie-title">Preferências de cookies</h2>
   <p>Usamos armazenamento estritamente necessário para manter preferências e recursos solicitados. Cookies ou tecnologias opcionais de análise não são ativados por padrão. Não encontramos tags do Google Analytics no código revisado.</p>
   {settings&&<div className="cookie-settings"><p><b>Necessários</b> — sempre ativos para funções essenciais e preferências.</p><label><input type="checkbox" checked={analytics} onChange={e=>setAnalytics(e.target.checked)}/> Permitir análises opcionais, caso sejam implementadas futuramente.</label><p className="cookie-note">Atualmente não há ferramenta de analytics configurada no código. Esta escolha não ativa nenhum rastreador por si só.</p></div>}
   <a href="/legal#cookies">Leia a Política de Cookies</a>
  </div>
  <div className="cookie-actions">
   {settings&&<button type="button" onClick={()=>save(analytics)}>Salvar preferências</button>}
   {!settings&&<button type="button" className="cookie-secondary" onClick={()=>setSettings(true)}>Configurar</button>}
   <button type="button" className="cookie-secondary" onClick={()=>save(false)}>Rejeitar opcionais</button>
   {!settings&&<button type="button" onClick={()=>save(false)}>Aceitar somente necessários</button>}
   {settings&&<button type="button" className="cookie-secondary" onClick={()=>save(false)}>Rejeitar todos os opcionais</button>}
  </div>
 </aside>;
}
