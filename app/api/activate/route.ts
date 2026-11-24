import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: { serial?: unknown; deviceId?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Envie os dados de ativação em formato válido." }, { status: 400 });
  }

  const serial = typeof body.serial === "string" ? body.serial.trim() : "";
  const deviceId = typeof body.deviceId === "string" ? body.deviceId.trim() : "";
  if (serial.length < 4 || serial.length > 160 || deviceId.length < 4 || deviceId.length > 160) {
    return NextResponse.json({ message: "Serial ou ID do dispositivo inválido." }, { status: 400 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return NextResponse.json({ message: "Central ainda não configurada. As credenciais do Supabase precisam ser adicionadas na Vercel." }, { status: 503 });
  }

  try {
    const supabase = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const serialHash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(serial.toUpperCase()));
    const hash = Array.from(new Uint8Array(serialHash), byte => byte.toString(16).padStart(2, "0")).join("");
    const { data, error } = await supabase.rpc("activate_license", {
      p_serial_hash: hash,
      p_device_id: deviceId,
    });
    if (error) {
      console.error("activate_license:", error.message);
      return NextResponse.json({ message: "Não foi possível validar a licença. Tente novamente mais tarde." }, { status: 500 });
    }
    const result = Array.isArray(data) ? data[0] : data;
    if (!result?.success) {
      return NextResponse.json({ message: result?.message ?? "Serial inválido, revogado ou já vinculado a outro dispositivo." }, { status: 403 });
    }
    return NextResponse.json({ message: "Licença ativada com sucesso! Você já pode voltar ao instalador.", success: true });
  } catch (error) {
    console.error("activation error:", error);
    return NextResponse.json({ message: "Erro interno ao processar a ativação." }, { status: 500 });
  }
}
