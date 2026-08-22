import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStudentSession, normalizeCi } from "@/lib/student-session";
import { getStudentPortal } from "@/lib/student-portal";

export async function GET() {
  const session = await getStudentSession();
  if (!session) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  try {
    const supabase = createAdminClient();
    const portal = await getStudentPortal(supabase, session.ci);
    if (!portal) {
      return NextResponse.json({ error: "Portal no encontrado" }, { status: 404 });
    }

    return NextResponse.json({
      ci: session.ci,
      fullName: portal.full_name,
      phoneWhatsapp: portal.phone_whatsapp,
      email: portal.email,
      hasPin: !!portal.pin_hash,
    });
  } catch {
    return NextResponse.json({ error: "Servicio no disponible" }, { status: 503 });
  }
}

export async function PATCH(request: Request) {
  const session = await getStudentSession();
  if (!session) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      phoneWhatsapp?: string;
      email?: string;
    };

    const supabase = createAdminClient();
    const normalized = normalizeCi(session.ci);

    const updates: { phone_whatsapp?: string | null; email?: string | null } = {};
    if (body.phoneWhatsapp !== undefined) {
      updates.phone_whatsapp = body.phoneWhatsapp.trim() || null;
    }
    if (body.email !== undefined) {
      updates.email = body.email.trim() || null;
    }

    if (!Object.keys(updates).length) {
      return NextResponse.json({ error: "Sin cambios" }, { status: 400 });
    }

    await supabase.from("student_portal").update(updates).eq("ci_normalized", normalized);

    if (updates.phone_whatsapp !== undefined) {
      const { data: students } = await supabase
        .from("students")
        .select("id, ci")
        .not("ci", "is", null);

      const ids = (students ?? [])
        .filter((s) => normalizeCi(s.ci ?? "") === normalized)
        .map((s) => s.id);

      if (ids.length) {
        await supabase
          .from("students")
          .update({ phone_whatsapp: updates.phone_whatsapp })
          .in("id", ids);
      }
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Servicio no disponible" }, { status: 503 });
  }
}
