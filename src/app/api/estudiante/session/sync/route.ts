import { NextResponse } from "next/server";
import { applyStudentSessionToken } from "@/lib/student-session";

export async function POST(request: Request) {
  let body: { token?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const token = body.token?.trim();
  if (!token) {
    return NextResponse.json({ error: "Falta token de sesión." }, { status: 400 });
  }

  const ok = await applyStudentSessionToken(token);
  if (!ok) {
    return NextResponse.json({ error: "Sesión inválida o expirada." }, { status: 401 });
  }

  return NextResponse.json({ ok: true });
}
