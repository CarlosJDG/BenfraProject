import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "director") {
    return NextResponse.json({ error: "Solo el director" }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const phone =
    typeof body.phone_whatsapp === "string" ? body.phone_whatsapp.trim() : null;

  const { data: target } = await supabase
    .from("profiles")
    .select("id, role")
    .eq("id", id)
    .single();

  if (!target || target.role !== "teacher") {
    return NextResponse.json({ error: "Profesor no encontrado." }, { status: 404 });
  }

  const { error } = await supabase
    .from("profiles")
    .update({ phone_whatsapp: phone || null })
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, phone_whatsapp: phone });
}
