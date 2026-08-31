import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

type DirectorAuth =
  | { ok: true }
  | { ok: false; response: NextResponse };

async function requireDirector(): Promise<DirectorAuth> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, response: NextResponse.json({ error: "No autorizado" }, { status: 401 }) };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "director") {
    return { ok: false, response: NextResponse.json({ error: "Solo el director" }, { status: 403 }) };
  }

  return { ok: true };
}

function defaultPassword() {
  return `Benfra${Math.random().toString(36).slice(2, 8)}!`;
}

export async function POST(request: Request) {
  const auth = await requireDirector();
  if (!auth.ok) return auth.response;

  let body: { rows?: { full_name?: string; email?: string; password?: string }[] };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const rows = body.rows ?? [];
  if (!rows.length) {
    return NextResponse.json({ error: "La lista está vacía." }, { status: 400 });
  }

  if (rows.length > 200) {
    return NextResponse.json({ error: "Máximo 200 profesores por archivo." }, { status: 400 });
  }

  try {
    const admin = createAdminClient();
    const { data: existingUsers } = await admin.auth.admin.listUsers({ perPage: 1000 });
    const emailSet = new Set(
      (existingUsers?.users ?? [])
        .map((u) => u.email?.trim().toLowerCase())
        .filter(Boolean) as string[]
    );

    const created: { full_name: string; email: string; password: string }[] = [];
    const errors: { row: number; message: string }[] = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const full_name = row.full_name?.trim();
      const email = row.email?.trim().toLowerCase();
      const password = row.password?.trim() || defaultPassword();

      if (!full_name || !email) {
        errors.push({ row: i + 2, message: "Faltan nombre o correo." });
        continue;
      }

      if (password.length < 8) {
        errors.push({ row: i + 2, message: "La contraseña debe tener al menos 8 caracteres." });
        continue;
      }

      if (emailSet.has(email)) {
        errors.push({ row: i + 2, message: `El correo ${email} ya existe.` });
        continue;
      }

      const { data, error: createError } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name, role: "teacher" },
      });

      if (createError || !data.user) {
        errors.push({ row: i + 2, message: createError?.message ?? "No se pudo crear el usuario." });
        continue;
      }

      await admin.from("profiles").upsert({
        id: data.user.id,
        full_name,
        role: "teacher",
        is_active: true,
      });

      emailSet.add(email);
      created.push({ full_name, email, password });
    }

    return NextResponse.json({
      created: created.length,
      errors,
      credentials: created,
    });
  } catch (e) {
    if (e instanceof Error && e.message === "SUPABASE_SERVICE_ROLE_KEY_MISSING") {
      return NextResponse.json(
        { error: "Falta SUPABASE_SERVICE_ROLE_KEY en el servidor." },
        { status: 503 }
      );
    }
    throw e;
  }
}
