import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStudentSession } from "@/lib/student-session";
import { getStudentPortal, getStudentSubmittedReports } from "@/lib/student-portal";
import { StudentInformesList } from "@/components/estudiante/StudentInformesList";
import { ModalInfoBox } from "@/components/ModalActionButton";
import { PanelSection } from "@/components/ProfilePanel";

export default async function EstudianteInformesPage() {
  const session = await getStudentSession();
  if (!session) redirect("/estudiante/login");

  const supabase = createAdminClient();
  const portal = await getStudentPortal(supabase, session.ci);
  if (!portal) redirect("/estudiante/login");

  if (portal.portal_access_enabled === false) {
    return (
      <div className="space-y-5">
        <header>
          <h1 className="text-xl font-bold text-[var(--primary-dark)]">Historial de informes</h1>
        </header>
        <ModalInfoBox tone="warning">Tu acceso al portal está suspendido.</ModalInfoBox>
      </div>
    );
  }

  const reports = await getStudentSubmittedReports(supabase, session.ci);
  const firstName = portal.full_name.split(/\s+/)[0] ?? portal.full_name;

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl font-bold text-[var(--primary-dark)]">Historial de informes</h1>
        <p className="mt-1 text-sm text-slate-600">Hola, {firstName}</p>
      </header>

      <PanelSection id="informes" title="Informes publicados" accent="navy">
        <StudentInformesList reports={reports} />
      </PanelSection>
    </div>
  );
}
