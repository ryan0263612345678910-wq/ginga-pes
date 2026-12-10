import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
const COOKIE = "ginga_admin_session";
function authorized(request: NextRequest) {
  const secret = process.env.ADMIN_SESSION_SECRET;
  const token = request.cookies.get(COOKIE)?.value || "";
  if (!secret || secret.length < 32) return false;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return false;
  const expected = createHmac("sha256", secret).update(payload).digest("base64url");
  const a = Buffer.from(signature), b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  try { return JSON.parse(Buffer.from(payload, "base64url").toString()).exp > Date.now(); } catch { return false; }
}
function db() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Configure o Supabase na Vercel.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
export async function GET(request: NextRequest) {
  if (!authorized(request)) return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  try {
    const { data, error } = await db().from("site_content").select("*").order("updated_at", { ascending: false });
    if (error) throw error;
    return NextResponse.json({ posts: data || [] }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Falha ao carregar publicações." }, { status: 503 });
  }
}
export async function POST(request: NextRequest) {
  if (!authorized(request)) return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  try {
    const contentType = request.headers.get("content-type") || "";
    const supabase = db();
    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const file = form.get("file");
      if (!(file instanceof File) || file.size < 1 || file.size > 8 * 1024 * 1024) {
        return NextResponse.json({ error: "Selecione uma imagem de até 8 MB." }, { status: 400 });
      }
      const extensions: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };
      const ext = extensions[file.type];
      if (!ext) return NextResponse.json({ error: "Use uma imagem PNG, JPG ou WEBP." }, { status: 400 });
      const path = "content/" + Date.now() + "-" + crypto.randomUUID() + "." + ext;
      const { error } = await supabase.storage.from("site-images").upload(path, Buffer.from(await file.arrayBuffer()), { contentType: file.type, cacheControl: "31536000", upsert: false });
      if (error) throw error;
      const { data } = supabase.storage.from("site-images").getPublicUrl(path);
      return NextResponse.json({ url: data.publicUrl });
    }
    const body = await request.json();
    if (body.action === "delete") {
      if (!body.id) return NextResponse.json({ error: "Publicação não identificada." }, { status: 400 });
      const { error } = await supabase.from("site_content").delete().eq("id", body.id);
      if (error) throw error;
      return NextResponse.json({ ok: true });
    }
    if (body.action !== "save") return NextResponse.json({ error: "Ação inválida." }, { status: 400 });
    const title = String(body.title || "").trim().slice(0, 140);
    const slug = String(body.slug || "").trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "").slice(0, 160);
    const summary = String(body.summary || "").trim().slice(0, 280);
    const content = String(body.content || "").trim().slice(0, 12000);
    const kind = ["news", "announcement", "update"].includes(body.kind) ? body.kind : "news";
    const status = body.status === "published" ? "published" : "draft";
    if (!title || !slug || !content) return NextResponse.json({ error: "Preencha título, endereço e conteúdo." }, { status: 400 });
    const publishedAt = body.published_at ? new Date(body.published_at).toISOString() : new Date().toISOString();
    const row = { title, slug, summary, content, kind, status, image_url: String(body.image_url || "").slice(0, 1200), link_url: String(body.link_url || "").slice(0, 1200), published_at: publishedAt, updated_at: new Date().toISOString() };
    const query = body.id ? supabase.from("site_content").update(row).eq("id", body.id) : supabase.from("site_content").insert(row);
    const { error } = await query;
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Falha ao salvar publicação." }, { status: 503 });
  }
}
