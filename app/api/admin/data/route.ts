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
  const a = Buffer.from(signature); const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  try { return JSON.parse(Buffer.from(payload, "base64url").toString()).exp > Date.now(); } catch { return false; }
}
function errorMessage(error: unknown, fallback: string) {
  if (error instanceof Error) return error.message;
  if (error && typeof error === "object" && "message" in error && typeof (error as { message?: unknown }).message === "string") return (error as { message: string }).message;
  return fallback;
}
function db() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Configure NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY na Vercel.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
export async function GET(request: NextRequest) {
  if (!authorized(request)) return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  try {
    const supabase = db();
    const [products, orders, tickets, feedback, refunds] = await Promise.all([
      supabase.from("store_products").select("*").order("updated_at", { ascending: false }),
      supabase.from("store_orders").select("*").order("created_at", { ascending: false }).limit(100),
      supabase.from("support_tickets").select("*").order("created_at", { ascending: false }).limit(100),
      supabase.from("store_feedback").select("*").order("created_at", { ascending: false }).limit(100),
      supabase.from("refund_requests").select("*").order("created_at", { ascending: false }).limit(100),
    ]);
    const error = products.error || orders.error || tickets.error || feedback.error || refunds.error;
    if (error) throw error;
    const refundRows = await Promise.all((refunds.data || []).map(async (item) => {
      const [payment, issue] = await Promise.all([
        item.payment_proof_path ? supabase.storage.from("refund-evidence").createSignedUrl(item.payment_proof_path, 600) : Promise.resolve({ data: null }),
        item.issue_proof_path ? supabase.storage.from("refund-evidence").createSignedUrl(item.issue_proof_path, 600) : Promise.resolve({ data: null }),
      ]);
      return { ...item, customer_update: item.constomer_update || "", payment_proof_url: payment.data?.signedUrl || "", issue_proof_url: issue.data?.signedUrl || "" };
    }));
    return NextResponse.json({ products: products.data, orders: orders.data, tickets: tickets.data, feedback: feedback.data, refunds: refundRows });
  } catch (error) { console.error("[admin/data GET]", error); return NextResponse.json({ error: errorMessage(error, "Falha ao carregar dados.") }, { status: 503 }); }
}
export async function POST(request: NextRequest) {
  if (!authorized(request)) return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  try {
    const body = await request.json();
    const supabase = db();
    if (body.action === "create_order") {
      const o = body.order || {};
      if (!o.product_name || !Number.isInteger(o.amount_cents) || o.amount_cents < 0) return NextResponse.json({ error: "Informe produto e valor válido." }, { status: 400 });
      const { error } = await supabase.from("store_orders").insert({ customer_name: String(o.customer_name || "").slice(0,120), customer_email: String(o.customer_email || "").slice(0,200), product_name: String(o.product_name).slice(0,160), amount_cents: o.amount_cents, payment_method: String(o.payment_method || "PIX").slice(0,40), payment_reference: String(o.payment_reference || "").slice(0,160), payment_status: "pending" });
      if (error) throw error;
    } else if (body.action === "save_product") {
      const p = body.product || {};
      if (!p.id || !p.name || !Number.isInteger(p.price_cents) || p.price_cents < 0) return NextResponse.json({ error: "Preencha nome, identificador e preço válido." }, { status: 400 });
      const { error } = await supabase.from("store_products").upsert({ id: String(p.id).slice(0,80), name: String(p.name).slice(0,120), description: String(p.description || "").slice(0,2000), price_cents: p.price_cents, image_url: String(p.image_url || "").slice(0,1000), platform: String(p.platform || "PC").slice(0,80), active: Boolean(p.active), updated_at: new Date().toISOString() });
      if (error) throw error;
    } else if (body.action === "delete_product") {
      const { error } = await supabase.from("store_products").delete().eq("id", String(body.id || "")); if (error) throw error;
    } else if (body.action === "order_status") {
      if (!["pending","confirmed","refunded","cancelled"].includes(body.status)) return NextResponse.json({ error: "Status inválido." }, { status: 400 });
      const { error } = await supabase.from("store_orders").update({ payment_status: body.status, updated_at: new Date().toISOString() }).eq("id", body.id); if (error) throw error;
    } else if (body.action === "order_delivery") {
      const url = String(body.download_url || "").trim().slice(0,1200);
      if (url && !/^https:\/\//i.test(url)) return NextResponse.json({ error: "O link de download deve começar com https://." }, { status: 400 });
      const { error } = await supabase.from("store_orders").update({ download_url: url, download_released_at: url ? new Date().toISOString() : null, updated_at: new Date().toISOString() }).eq("id", body.id);
      if (error) throw error;
    } else if (body.action === "ticket_status") {
      if (!["open","in_progress","resolved"].includes(body.status)) return NextResponse.json({ error: "Status inválido." }, { status: 400 });
      const { error } = await supabase.from("support_tickets").update({ status: body.status, admin_note: String(body.admin_note || "").slice(0,2000), updated_at: new Date().toISOString() }).eq("id", body.id); if (error) throw error;
    } else if (body.action === "refund_status") {
      if (!["received","under_review","need_more_info","approved","denied","closed"].includes(body.status)) return NextResponse.json({ error: "Status inválido." }, { status: 400 });
      const publicUpdate = String(body.customer_update || "").trim().slice(0,3000);
      if (body.status === "denied" && !publicUpdate) return NextResponse.json({ error: "Informe a justificativa pública antes de marcar a solicitação como não aprovada." }, { status: 400 });
      const { error } = await supabase.from("refund_requests").update({ status: body.status, admin_note: String(body.admin_note || "").slice(0,3000), constomer_update: publicUpdate, updated_at: new Date().toISOString() }).eq("id", body.id); if (error) throw error;
    } else if (body.action === "feedback_reply") {
      const response = String(body.admin_response || "").trim();
      if (!body.id || response.length < 3 || response.length > 1500) return NextResponse.json({ error: "A resposta deve ter entre 3 e 1.500 caracteres." }, { status: 400 });
      const { data: target, error: targetError } = await supabase.from("store_feedback").select("id,rating").eq("id", body.id).maybeSingle();
      if (targetError) throw targetError;
      if (!target) return NextResponse.json({ error: "Feedback não encontrado." }, { status: 404 });
      const { error } = await supabase.from("store_feedback").update({ admin_response: response }).eq("id", body.id);
      if (error) throw error;
    } else if (body.action === "feedback_status") {
      if (!["new","reviewed","published","hidden"].includes(body.status)) return NextResponse.json({ error: "Status inválido." }, { status: 400 });
      const { error } = await supabase.from("store_feedback").update({ status: body.status }).eq("id", body.id); if (error) throw error;
    } else return NextResponse.json({ error: "Ação desconhecida." }, { status: 400 });
    return NextResponse.json({ ok: true });
  } catch (error) { console.error("[admin/data POST]", error); return NextResponse.json({ error: errorMessage(error, "Falha ao salvar.") }, { status: 503 }); }
}
