import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

function service() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase não configurado.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

// Escape SQL LIKE wildcards so an email containing "%" or "_" cannot match
// another customer's address when using a case-insensitive comparison.
function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, "\\$&");
}

export async function GET() {
  try {
    const { data, error } = await service()
      .from("store_feedback")
      .select("id,customer_name,rating,message,created_at")
      .eq("status", "published")
      .order("created_at", { ascending: false })
      .limit(30);
    if (error) throw error;
    return NextResponse.json(
      { feedback: data || [] },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json({ feedback: [] }, { headers: { "Cache-Control": "no-store" } });
  }
}

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization") || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
    if (!token) {
      return NextResponse.json({ error: "Entre na sua conta para continuar." }, { status: 401 });
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !anon) {
      return NextResponse.json({ error: "Autenticação indisponível." }, { status: 503 });
    }

    const authClient = createClient(url, anon, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: userData, error: userError } = await authClient.auth.getUser(token);
    const user = userData.user;
    if (userError || !user?.email) {
      return NextResponse.json({ error: "Sessão inválida. Entre novamente." }, { status: 401 });
    }

    // A matching order email alone is not proof of ownership. Require Supabase
    // to confirm that the authenticated user controls that email address.
    if (!user.email_confirmed_at) {
      return NextResponse.json(
        { error: "Confirme o e-mail da sua conta antes de enviar feedback." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const rating = Number(body.rating);
    const message = String(body.message || "").trim();
    if (!Number.isInteger(rating) || rating < 1 || rating > 5 || message.length < 10 || message.length > 1500) {
      return NextResponse.json(
        { error: "Informe uma nota de 1 a 5 e uma mensagem entre 10 e 1.500 caracteres." },
        { status: 400 }
      );
    }

    const db = service();
    const email = user.email.trim().toLowerCase();
    const { data: orders, error: orderError } = await db
      .from("store_orders")
      .select("id,product_name")
      .eq("payment_status", "confirmed")
      .ilike("customer_email", escapeLike(email))
      .limit(20);
    if (orderError) throw orderError;
    if (!orders?.length) {
      return NextResponse.json(
        { error: "Ainda não encontramos uma compra confirmada vinculada ao e-mail verificado da sua conta." },
        { status: 403 }
      );
    }

    // The production store_feedback table does not have order_id. Use the
    // existing customer_email field to allow one feedback per verified buyer.
    const { data: existing, error: existingError } = await db
      .from("store_feedback")
      .select("id")
      .eq("customer_email", email)
      .limit(1);
    if (existingError) throw existingError;
    if (existing?.length) {
      return NextResponse.json(
        { error: "Esta conta já enviou um feedback. Obrigado pela avaliação!" },
        { status: 409 }
      );
    }

    const matchingOrder = orders[0];
    const displayName = String(user.user_metadata?.username || user.user_metadata?.full_name || "Cliente").trim().slice(0, 80) || "Cliente";
    const { error } = await db.from("store_feedback").insert({
      customer_name: displayName,
      customer_email: email,
      product_name: matchingOrder.product_name,
      rating,
      message,
      status: "new",
    });
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[feedback POST]", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Não foi possível enviar o feedback." },
      { status: 503 }
    );
  }
}
