import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
export const runtime = "nodejs";
export async function POST(request: NextRequest) {
 try {
  const body = await request.json();
  const protocol = String(body.protocol || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(protocol) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
   return NextResponse.json({ error: "Informe um protocolo e e-mail válidos." }, { status: 400 });
  }
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL, key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!key) return NextResponse.json({error:"Consulta temporariamente indisponível."},{status:503});
  const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error}=await db.from("refund_requests").select("id,customer_email,status,customer_update,created_at,updated_at").eq("id",protocol).ilike("customer_email",email).maybeSingle();
  if(error) throw error;
  if(!data) return NextResponse.json({error:"Não encontramos uma solicitação com esses dados. Confira o protocolo e o e-mail."},{status:404});
  return NextResponse.json({request:{id:data.id,status:data.status||"received",customer_update:data.customer_update||"",created_at:data.created_at,updated_at:data.updated_at||null}});
 } catch(error) {
  console.error("[refund-status]",error);
  return NextResponse.json({error:"Não foi possível consultar agora. Tente novamente mais tarde."},{status:503});
 }
}
