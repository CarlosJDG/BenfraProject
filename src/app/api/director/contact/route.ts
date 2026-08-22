import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, phone_whatsapp, full_name")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "director") {
    return NextResponse.json({ error: "Solo el director" }, { status: 403 });
  }

  return NextResponse.json({
    phone_whatsapp: profile.phone_whatsapp,
    full_name: profile.full_name,
  });
}

export async function PATCH(request: Request) {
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

  const body = (await request.json()) as { phone_whatsapp?: string };
  const phone =
    typeof body.phone_whatsapp === "string" ? body.phone_whatsapp.trim() : null;

  const { error } = await supabase
    .from("profiles")
    .update({ phone_whatsapp: phone || null })
    .eq("id", user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, phone_whatsapp: phone });
}
