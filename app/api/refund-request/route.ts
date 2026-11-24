import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
const MAX = 8 * 1024 * 1024;
const allowed = new Set(["application/pdf", "image/jpeg", "image/png", "video/mp4", "video/webm"]);

export async function POST(request: NextRequest) {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) {
      return NextResponse.json(
        { error: "O recebimento de solicitações ainda está sendo configurado. Tente novamente mais tarde." },
        { status: 503 }
      );
    }

    const form = await request.formData();
    if (String(form.get("website") || "").trim()) {
      return NextResponse.json({ error: "Não foi possível validar a solicitação." }, { status: 400 });
    }

    const name = String(form.get("customer_name") || "").trim();
    const email = String(form.get("customer_email") || "").trim();
    const reference = String(form.get("order_reference") || "").trim();
    const product = String(form.get("product_name") || "").trim();
    const reason = String(form.get("reason") || "").trim();
    const description = String(form.get("description") || "").trim();

    if (!name || !email || !reference || !product || !reason || description.length < 20) {
      return NextResponse.json(
        { error: "Preencha todos os campos obrigatórios e explique o ocorrido com pelo menos 20 caracteres." },
        { status: 400 }
      );
    }
    if (name.length > 120 || email.length > 200 || reference.length > 160 || product.length > 160 || description.length > 4000) {
      return NextResponse.json({ error: "Um ou mais campos excedem o limite permitido." }, { status: 400 });
    }
    if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Informe um e-mail válido." }, { status: 400 });
    }

    const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const id = randomUUID();

    const saveFile = async (entry: FormDataEntryValue | null, folder: string): Promise<string> => {
      if (!(entry instanceof File) || entry.size === 0) return "";
      if (entry.size > MAX || !allowed.has(entry.type)) {
        throw new Error("Anexo inválido. Use PDF, JPG, PNG, MP4 ou WEBM de até 8 MB por arquivo.");
      }
      const extensions: Record<string, string> = {
        "application/pdf": "pdf",
        "image/jpeg": "jpg",
        "image/png": "png",
        "video/mp4": "mp4",
        "video/webm": "webm",
      };
      const path = folder + "/" + randomUUID() + "." + extensions[entry.type];
      const { error } = await db.storage.from("refund-evidence").upload(path, entry, {
        contentType: entry.type,
        upsert: false,
      });
      if (error) throw error;
      return path;
    };

    const payment = await saveFile(form.get("payment_proof"), id);
    const issue = await saveFile(form.get("issue_proof"), id);
    const { error } = await db.from("refund_requests").insert({
      id,
      customer_name: name,
      customer_email: email,
      order_reference: reference,
      product_name: product,
      reason,
      description,
      payment_proof_path: payment,
      issue_proof_path: issue,
    });
    if (error) throw error;

    return NextResponse.json({ ok: true, id }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Não foi possível registrar a solicitação." },
      { status: 400 }
    );
  }
}
