import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { canManageSessionConversational } from "@/lib/conversational";

async function getAuthContext() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  return { supabase, user, role: profile?.role as "director" | "teacher" | undefined };
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { sessionId } = await params;

  try {
    const admin = createAdminClient();
    const access = await canManageSessionConversational(
      admin,
      sessionId,
      ctx.user.id,
      ctx.role
    );
    if (!access.ok) return NextResponse.json({ error: "Sin acceso" }, { status: 403 });

    const { error } = await admin.from("conversational_sessions").delete().eq("id", sessionId);
    if (error) {
      return NextResponse.json({ error: "No se pudo eliminar." }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Servicio no disponible" }, { status: 503 });
  }
}
