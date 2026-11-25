import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
export const runtime = "nodejs";
export async function GET() {
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL, key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!key) return NextResponse.json({products:[]});
  const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error}=await db.from("store_products").select("id,name,description,price_cents,image_url,platform,active").eq("active",true).order("updated_at",{ascending:false});
  if(error) return NextResponse.json({products:[]},{status:503});
  const products=(data||[]).map((product:any)=>{
    if(product.id==="bundle") return {...product,name:"Ginga PES Patch para PES 2021 (PC)",description:"Patch independente para PES 2021 no PC. Não inclui cópia do jogo base; utilize uma cópia legítima. Venda e entrega dependem da confirmação de disponibilidade e dos direitos necessários."};
    if(product.id==="remote") return {...product,active:false,price_cents:0,description:"Serviço ainda indisponível para contratação. Escopo, agenda e preço serão publicados somente quando confirmados."};
    return product;
  });
  return NextResponse.json({products},{headers:{"Cache-Control":"no-store"}});
}
