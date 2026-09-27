import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { syncSubmittedReportToAcademicRecords } from "@/lib/sync-report-scores";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const { id: reportId } = await params;
  const { data: report } = await supabase
    .from("reports")
    .select("id, teacher_id, status")
    .eq("id", reportId)
    .maybeSingle();

  if (!report) {
    return NextResponse.json({ error: "Informe no encontrado" }, { status: 404 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const isDirector = profile?.role === "director";
  const isOwner = report.teacher_id === user.id;
  if (!isDirector && !isOwner) {
    return NextResponse.json({ error: "Sin permiso" }, { status: 403 });
  }

  try {
    const admin = createAdminClient();
    const result = await syncSubmittedReportToAcademicRecords(admin, reportId);
    return NextResponse.json({ ok: true, ...result });
  } catch {
    return NextResponse.json({ error: "No se pudo sincronizar el récord" }, { status: 500 });
  }
}
