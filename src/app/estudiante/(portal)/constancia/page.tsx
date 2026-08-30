import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStudentSession } from "@/lib/student-session";
import { getStudentPortal } from "@/lib/student-portal";
import { getStudentCourseInfo } from "@/lib/student-academic";
import { ConstanciaPreview } from "@/components/estudiante/ConstanciaPreview";
import { StudentConstanciaPdfButton } from "@/components/estudiante/StudentRecordPdfButton";
import { ModalInfoBox } from "@/components/ModalActionButton";
import { PanelSection } from "@/components/ProfilePanel";

export default async function EstudianteConstanciaPage() {
  const session = await getStudentSession();
  if (!session) redirect("/estudiante/login");

  const supabase = createAdminClient();
  const portal = await getStudentPortal(supabase, session.ci);
  if (!portal) redirect("/estudiante/login");

  if (portal.portal_access_enabled === false) {
    return (
      <div className="space-y-5">
        <header>
          <h1 className="text-xl font-bold text-[var(--primary-dark)]">Constancia de estudio</h1>
        </header>
        <ModalInfoBox tone="warning">Tu acceso al portal está suspendido.</ModalInfoBox>
      </div>
    );
  }

  const firstName = portal.full_name.split(/\s+/)[0] ?? portal.full_name;
  const course = await getStudentCourseInfo(supabase, session.ci);

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl font-bold text-[var(--primary-dark)]">Constancia de estudio</h1>
        <p className="mt-1 text-sm text-slate-600">Hola, {firstName}</p>
      </header>

      <PanelSection id="constancia" title="Vista previa" accent="gold">
        <ConstanciaPreview
          studentName={portal.full_name}
          documentId={session.ci}
          programGroup={course?.programGroup ?? "english_for_teens_and_adults"}
          levelNumber={course?.levelNumber ?? 1}
          scheduleTime={course?.scheduleTime ?? "—"}
        />
        <div className="mt-4 flex justify-end border-t border-slate-100 pt-4">
          <StudentConstanciaPdfButton label="Descargar constancia PDF" />
        </div>
      </PanelSection>
    </div>
  );
}
