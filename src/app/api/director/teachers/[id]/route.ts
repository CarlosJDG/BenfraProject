import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

type DirectorAuth =
  | { ok: true; userId: string }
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

  return { ok: true, userId: user.id };
}

/** Dar de baja: desactiva profesor y sus grupos activos (conserva informes históricos) */
export async function PATCH(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireDirector();
  if (!auth.ok) return auth.response;

  const { id } = await params;
  if (id === auth.userId) {
    return NextResponse.json({ error: "No puedes desactivarte a ti mismo." }, { status: 400 });
  }

  const supabase = await createClient();

  const { data: target } = await supabase
    .from("profiles")
    .select("id, role, full_name")
    .eq("id", id)
    .single();

  if (!target || target.role !== "teacher") {
    return NextResponse.json({ error: "Profesor no encontrado." }, { status: 404 });
  }

  const { error: profileError } = await supabase
    .from("profiles")
    .update({ is_active: false })
    .eq("id", id);

  if (profileError) {
    return NextResponse.json({ error: profileError.message }, { status: 500 });
  }

  await supabase.from("courses").update({ is_active: false }).eq("teacher_id", id);

  try {
    const admin = createAdminClient();
    await admin.auth.admin.updateUserById(id, { ban_duration: "876600h" });
  } catch {
    // Si no hay service_role, la baja en perfil igual impide el login
  }

  return NextResponse.json({ ok: true, message: `${target.full_name} dado de baja.` });
}

/** Reactivar profesor */
export async function PUT(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireDirector();
  if (!auth.ok) return auth.response;

  const { id } = await params;
  const supabase = await createClient();

  const { error } = await supabase
    .from("profiles")
    .update({ is_active: true })
    .eq("id", id)
    .eq("role", "teacher");

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  try {
    const admin = createAdminClient();
    await admin.auth.admin.updateUserById(id, { ban_duration: "none" });
  } catch {
    /* ignore */
  }

  return NextResponse.json({ ok: true });
}

/** Eliminar permanentemente (solo si no tiene informes) */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireDirector();
  if (!auth.ok) return auth.response;

  const { id } = await params;
  if (id === auth.userId) {
    return NextResponse.json({ error: "No puedes eliminarte a ti mismo." }, { status: 400 });
  }

  const supabase = await createClient();

  const { count } = await supabase
    .from("reports")
    .select("*", { count: "exact", head: true })
    .eq("teacher_id", id);

  if (count && count > 0) {
    return NextResponse.json(
      {
        error:
          "Este profesor tiene informes guardados. Usa «Dar de baja» para conservar el historial.",
      },
      { status: 409 }
    );
  }

  await supabase.from("courses").delete().eq("teacher_id", id);

  try {
    const admin = createAdminClient();
    const { error: delError } = await admin.auth.admin.deleteUser(id);
    if (delError) {
      return NextResponse.json({ error: delError.message }, { status: 500 });
    }
  } catch (e) {
    if (e instanceof Error && e.message === "SUPABASE_SERVICE_ROLE_KEY_MISSING") {
      return NextResponse.json(
        { error: "Falta SUPABASE_SERVICE_ROLE_KEY en .env.local para eliminar cuentas." },
        { status: 503 }
      );
    }
    throw e;
  }

  return NextResponse.json({ ok: true });
}
