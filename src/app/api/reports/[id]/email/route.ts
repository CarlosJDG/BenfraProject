import { NextResponse } from "next/server";
import { sendReportEmail, type ReportEmailKind } from "@/lib/report-email-send";
import { createClient } from "@/lib/supabase/server";

const ALLOWED_KINDS: ReportEmailKind[] = [
  "teacher_feedback",
  "teacher_informe_pdf",
  "student_result",
  "director_report_submitted",
];

export async function POST(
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

  if (!profile?.role || (profile.role !== "director" && profile.role !== "teacher")) {
    return NextResponse.json({ error: "Sin permiso" }, { status: 403 });
  }

  let body: { kind?: string; studentId?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const kind = body.kind as ReportEmailKind | undefined;
  if (!kind || !ALLOWED_KINDS.includes(kind)) {
    return NextResponse.json({ error: "Tipo de envío no válido." }, { status: 400 });
  }

  const result = await sendReportEmail({
    supabase,
    reportId: id,
    kind,
    studentId: body.studentId,
    actorRole: profile.role,
    actorUserId: user.id,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
