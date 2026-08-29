import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStudentSession } from "@/lib/student-session";
import { assertStudentPortalAccess, getStudentPortal } from "@/lib/student-portal";
import { getStudentCourseInfo } from "@/lib/student-academic";
import {
  constanciaPdfFilename,
  generateConstanciaPdf,
  pdfResponse,
} from "@/lib/generate-constancia-pdf";

export async function GET() {
  const session = await getStudentSession();
  if (!session) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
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

    const course = await getStudentCourseInfo(supabase, session.ci);
    const buffer = generateConstanciaPdf({
      studentName: portal.full_name,
      documentId: session.ci,
      programGroup: course?.programGroup ?? "english_for_teens_and_adults",
      scheduleTime: course?.scheduleTime ?? "—",
      bookName: course?.bookName ?? "—",
      levelNumber: course?.levelNumber ?? 1,
    });

    return pdfResponse(buffer, constanciaPdfFilename(session.ci));
  } catch {
    return NextResponse.json({ error: "Servicio no disponible" }, { status: 503 });
  }
}
