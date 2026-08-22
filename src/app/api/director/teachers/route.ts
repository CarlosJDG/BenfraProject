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
    .select("role, id")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "director") {
    return { ok: false, response: NextResponse.json({ error: "Solo el director" }, { status: 403 }) };
  }

  return { ok: true };
}

export async function GET() {
  const auth = await requireDirector();
  if (!auth.ok) return auth.response;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, role, is_active, created_at")
    .eq("role", "teacher")
    .order("full_name");

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ teachers: data ?? [] });
}

export async function POST(request: Request) {
  const auth = await requireDirector();
  if (!auth.ok) return auth.response;

  let body: { full_name?: string; email?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const { full_name, email, password } = body;
  if (!full_name?.trim() || !email?.trim() || !password || password.length < 8) {
    return NextResponse.json(
      { error: "Nombre, correo y contraseña (mín. 8 caracteres) son obligatorios." },
      { status: 400 }
    );
  }

  try {
    const admin = createAdminClient();

    const { data: existingUsers } = await admin.auth.admin.listUsers({ perPage: 1000 });
    const dup = existingUsers?.users?.find(
      (u) => u.email?.toLowerCase() === email.trim().toLowerCase()
    );
    if (dup) {
      return NextResponse.json({ error: "Ya existe un usuario con ese correo." }, { status: 409 });
    }

    const { data, error: createError } = await admin.auth.admin.createUser({
      email: email.trim(),
      password,
      email_confirm: true,
      user_metadata: { full_name: full_name.trim(), role: "teacher" },
    });

    if (createError || !data.user) {
      return NextResponse.json(
        { error: createError?.message ?? "No se pudo crear el profesor." },
        { status: 500 }
      );
    }

    await admin.from("profiles").upsert({
      id: data.user.id,
      full_name: full_name.trim(),
      role: "teacher",
      is_active: true,
    });

    return NextResponse.json({
      teacher: {
        id: data.user.id,
        full_name: full_name.trim(),
        email: email.trim(),
        is_active: true,
      },
    });
  } catch (e) {
    if (e instanceof Error && e.message === "SUPABASE_SERVICE_ROLE_KEY_MISSING") {
      return NextResponse.json(
        {
          error:
            "Falta SUPABASE_SERVICE_ROLE_KEY en .env.local (solo en tu PC). Supabase → Settings → API → service_role → copiar una vez.",
        },
        { status: 503 }
      );
    }
    throw e;
  }
}
