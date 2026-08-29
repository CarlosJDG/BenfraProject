import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isAcademicTrackId } from "@/lib/academic-tracks";
import { getStudentSession } from "@/lib/student-session";
import {
  assertStudentPortalAccess,
  getStudentPortal,
  getStudentSubmittedReports,
} from "@/lib/student-portal";
import { buildAcademicRecord, getHistoricalLevelScores } from "@/lib/student-academic";
import {
  academicRecordPdfFilename,
  generateAcademicRecordPdf,
  pdfResponse,
} from "@/lib/generate-academic-record-pdf";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ track: string }> }
) {
  const session = await getStudentSession();
  if (!session) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const { track } = await params;
  if (!isAcademicTrackId(track) || track === "conversacional") {
    return NextResponse.json({ error: "Trayectoria no válida" }, { status: 400 });
  }

  try {
    const supabase = createAdminClient();
    const access = await assertStudentPortalAccess(supabase, session.ci);
    if (!access.allowed) {
      return NextResponse.json({ error: access.message }, { status: 403 });
    }
    const portal = await getStudentPortal(supabase, session.ci);
    if (!portal) {
      return NextResponse.json({ error: "Portal no encontrado" }, { status: 404 });
    }
    if (track === "avanzado" && !portal.enrolled_avanzado) {
      return NextResponse.json({ error: "No inscrito en Avanzado" }, { status: 403 });
    }

    const reports = await getStudentSubmittedReports(supabase, session.ci);
    const historical = await getHistoricalLevelScores(supabase, session.ci, track);
    const record = buildAcademicRecord(track, reports, historical);
    const buffer = generateAcademicRecordPdf(record, portal.full_name, session.ci);
    const filename = academicRecordPdfFilename(track, session.ci);
    return pdfResponse(buffer, filename);
  } catch {
    return NextResponse.json({ error: "Servicio no disponible" }, { status: 503 });
  }
}
