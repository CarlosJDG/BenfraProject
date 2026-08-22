import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStudentSession } from "@/lib/student-session";
import { getStudentPortal, getStudentSubmittedReports } from "@/lib/student-portal";
import { getLatestReportEntry } from "@/lib/student-academic";
import { StudentPortalHero } from "@/components/estudiante/StudentPortalHero";
import { LevelReportPreview } from "@/components/estudiante/LevelReportPreview";
import { Card } from "@/components/ui";

export default async function ReporteActualPage() {
  const session = await getStudentSession();
  if (!session) redirect("/estudiante/login");

  const supabase = createAdminClient();
  const portal = await getStudentPortal(supabase, session.ci);
  if (!portal) redirect("/estudiante/login");

  const reports = await getStudentSubmittedReports(supabase, session.ci);
  const latest = await getLatestReportEntry(supabase, session.ci, reports);
  const firstName = portal.full_name.split(/\s+/)[0] ?? portal.full_name;

  return (
    <div className="space-y-6">
      <StudentPortalHero firstName={firstName} />

      {latest ? (
        <LevelReportPreview
          report={latest.report}
          studentName={portal.full_name}
          documentId={session.ci}
          classPerformanceScore={latest.classPerformanceScore}
          finalOralGrade={latest.finalOralGrade}
          finalWrittenGrade={latest.finalWrittenGrade}
        />
      ) : (
        <Card>
          <p className="text-sm text-slate-600">
            Aún no tienes un informe de nivel enviado. Cuando tu profesor lo publique, aparecerá aquí
            con la opción de descargar el PDF.
          </p>
        </Card>
      )}
    </div>
  );
}
