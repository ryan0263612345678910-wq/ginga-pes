import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
export const runtime = "nodejs";
export async function GET() {
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL, key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!key) return NextResponse.json({products:[]});
  const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error}=await db.from("store_products").select("id,name,description,price_cents,image_url,platform,active").eq("active",true).order("updated_at",{ascending:false});
  if(error) return NextResponse.json({products:[]},{status:503});
  return NextResponse.json({products:data||[]},{headers:{"Cache-Control":"no-store"}});
}
