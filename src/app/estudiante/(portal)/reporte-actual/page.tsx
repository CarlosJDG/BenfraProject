import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStudentSession } from "@/lib/student-session";
import { getStudentPortal, getStudentSubmittedReports } from "@/lib/student-portal";
import { getLatestReportEntry } from "@/lib/student-academic";
import { LevelReportPreview } from "@/components/estudiante/LevelReportPreview";
import { StudentPdfDownloadButton } from "@/components/estudiante/StudentPdfDownloadButton";
import { ModalInfoBox } from "@/components/ModalActionButton";
import { PanelSection } from "@/components/ProfilePanel";

export default async function EstudianteReporteActualPage() {
  const session = await getStudentSession();
  if (!session) redirect("/estudiante/login");

  const supabase = createAdminClient();
  const portal = await getStudentPortal(supabase, session.ci);
  if (!portal) redirect("/estudiante/login");

  if (portal.portal_access_enabled === false) {
    return (
      <div className="space-y-5">
        <header>
          <h1 className="text-xl font-bold text-[var(--primary-dark)]">Informe actual</h1>
        </header>
        <ModalInfoBox tone="warning">Tu acceso al portal está suspendido.</ModalInfoBox>
      </div>
    );
  }

  const reports = await getStudentSubmittedReports(supabase, session.ci);
  const latest = await getLatestReportEntry(supabase, session.ci, reports);
  const firstName = portal.full_name.split(/\s+/)[0] ?? portal.full_name;

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl font-bold text-[var(--primary-dark)]">Informe actual</h1>
        <p className="mt-1 text-sm text-slate-600">Hola, {firstName}</p>
      </header>

      <PanelSection id="reporte" title="Reporte de nivel" accent="accent">
        {latest ? (
          <>
            <LevelReportPreview
              report={latest.report}
              studentName={portal.full_name}
              documentId={session.ci}
              classPerformanceScore={latest.classPerformanceScore}
              finalOralGrade={latest.finalOralGrade}
              finalWrittenGrade={latest.finalWrittenGrade}
              showDownload={false}
            />
            <div className="mt-4 flex justify-end border-t border-slate-100 pt-4">
              <StudentPdfDownloadButton reportId={latest.report.reportId} label="Descargar PDF del informe" />
            </div>
          </>
        ) : (
          <ModalInfoBox>
            Aún no tienes un informe publicado. Te avisaremos por WhatsApp cuando esté listo.
          </ModalInfoBox>
        )}
      </PanelSection>
    </div>
  );
}
