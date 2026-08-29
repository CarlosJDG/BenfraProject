import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStudentSession } from "@/lib/student-session";
import { getStudentPortal } from "@/lib/student-portal";
import { ModalInfoBox } from "@/components/ModalActionButton";
import { PanelSection } from "@/components/ProfilePanel";
import { StudentConstanciaPdfButton } from "@/components/estudiante/StudentRecordPdfButton";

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

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl font-bold text-[var(--primary-dark)]">Constancia de estudio</h1>
        <p className="mt-1 text-sm text-slate-600">Hola, {firstName}</p>
      </header>

      <PanelSection id="constancia" title="Constancia oficial" accent="gold">
        <ModalInfoBox>
          Certificado de inscripción a nombre de <strong>{portal.full_name}</strong> (Doc. {session.ci}).
        </ModalInfoBox>
        <div className="mt-4 flex justify-end border-t border-slate-100 pt-4">
          <StudentConstanciaPdfButton label="Descargar constancia PDF" />
        </div>
      </PanelSection>
    </div>
  );
}
