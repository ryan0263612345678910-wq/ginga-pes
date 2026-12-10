import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
export const runtime = "nodejs";
export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return NextResponse.json({ posts: [] }, { headers: { "Cache-Control": "no-store" } });
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await db.from("site_content").select("id,title,slug,summary,content,kind,image_url,link_url,published_at").eq("status", "published").lte("published_at", new Date().toISOString()).order("published_at", { ascending: false }).limit(12);
  if (error) return NextResponse.json({ posts: [] }, { headers: { "Cache-Control": "no-store" } });
  return NextResponse.json({ posts: data || [] }, { headers: { "Cache-Control": "no-store" } });
}
