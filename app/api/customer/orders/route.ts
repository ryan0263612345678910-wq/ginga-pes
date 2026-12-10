import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
export const runtime="nodejs";
export async function GET(request:NextRequest){
 const token=(request.headers.get("authorization")||"").replace(/^Bearer\s+/i,"");
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,service=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!token||!url||!anon||!service)return NextResponse.json({error:"Entre na sua conta para consultar os pedidos."},{status:401});
 const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error:authError}=await auth.auth.getUser(token);
 if(authError||!user?.email)return NextResponse.json({error:"Sessão inválida. Entre novamente."},{status:401});
 const db=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data,error}=await db.from("store_orders").select("id,product_name,amount_cents,payment_status,created_at,download_url,download_released_at").eq("customer_email",user.email).order("created_at",{ascending:false}).limit(100);
 if(error)return NextResponse.json({error:"Não foi possível carregar seus pedidos."},{status:503});
 return NextResponse.json({orders:data||[]},{headers:{"Cache-Control":"no-store"}});
}
