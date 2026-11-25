import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
export const runtime = "nodejs";
export async function POST(request: NextRequest) {
 try {
  const body = await request.json();
  const ids = Array.isArray(body.ids) ? [...new Set(body.ids.map((id:unknown)=>String(id).trim()).filter((id:string)=>/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)))] : [];
  if (!ids.length || ids.length > 50) return NextResponse.json({ error: "Nenhuma solicitação encontrada neste dispositivo." }, { status: 400 });
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL, key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!key) return NextResponse.json({error:"Consulta temporariamente indisponível."},{status:503});
  const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  // A coluna existente no banco foi criada com o nome legado "constomer_update".
  const {data,error}=await db.from("refund_requests").select("id,status,constomer_update,created_at,updated_at,product_name,reason,description").in("id",ids).order("created_at",{ascending:false});
  if(error) throw error;
  const requests=(data||[]).map(row=>({id:row.id,status:row.status||"received",customer_update:row.constomer_update||"",created_at:row.created_at,updated_at:row.updated_at||null,product_name:row.product_name||"",reason:row.reason||"",description:row.description||""}));
  return NextResponse.json({requests});
 } catch(error) {
  console.error("[refund-status]",error);
  return NextResponse.json({error:"Não foi possível consultar agora. Tente novamente mais tarde."},{status:503});
 }
}
