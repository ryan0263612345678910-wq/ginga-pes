import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
const COOKIE = "ginga_admin_session";
function sign(value: string) {
  return createHmac("sha256", process.env.ADMIN_SESSION_SECRET!).update(value).digest("base64url");
}
export async function POST(request: Request) {
  const password = process.env.ADMIN_PASSWORD;
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!password || !secret || secret.length < 32) {
    return NextResponse.json({ error: "Configure ADMIN_PASSWORD e ADMIN_SESSION_SECRET (mínimo 32 caracteres) na Vercel." }, { status: 503 });
  }
  let submitted = "";
  try { submitted = String((await request.json()).password || ""); } catch { return NextResponse.json({ error: "Solicitação inválida." }, { status: 400 }); }
  const a = Buffer.from(submitted);
  const b = Buffer.from(password);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return NextResponse.json({ error: "Senha incorreta." }, { status: 401 });
  const payload = Buffer.from(JSON.stringify({ exp: Date.now() + 8 * 60 * 60 * 1000 })).toString("base64url");
  const token = payload + "." + sign(payload);
  const response = NextResponse.json({ ok: true });
  response.cookies.set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/api/admin", maxAge: 8 * 60 * 60 });
  return response;
}
export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(COOKIE, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/api/admin", maxAge: 0 });
  return response;
}
